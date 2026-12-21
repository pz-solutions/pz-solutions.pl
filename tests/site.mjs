// Browser checks against the built site, served from dist/ under the production origin.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import pl from '../src/content/pl.mjs'
import en from '../src/content/en.mjs'
import { company } from '../src/company.mjs'
import privacyNotice from '../src/content/privacy.mjs'

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')
const shots = 'test-results'
mkdirSync(shots, { recursive: true })
const policy = readFileSync('dist/_headers', 'utf8').match(/Content-Security-Policy: (.+)/)[1]
const collector = policy.match(/connect-src 'self' (https:[^;]+)/)[1]
const stepsOf = (copy) => [copy.intro, ...copy.services, copy.contact]
const nameOf = (step) => (Array.isArray(step.title) ? step.stage : step.title)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })

async function open(path, options = {}, beforeLoad) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 790 },
    reducedMotion: 'reduce',
    ...options,
  })
  if (beforeLoad) await context.addInitScript(beforeLoad)
  const page = await context.newPage()
  const errors = []
  const events = []
  page.setDefaultTimeout(15000)
  page.setDefaultNavigationTimeout(20000)
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  // Never reach the network: files come from dist/, analytics stops here.
  await page.route('**/*', (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.origin === company.origin) {
      const file = 'dist' + (url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname)
      return route.fulfill({ path: file, headers: { 'content-security-policy': policy } })
    }
    if (url.href === collector + '/i/v0/e/') {
      events.push(JSON.parse(request.postData()))
      return route.fulfill({ headers: { 'access-control-allow-origin': '*' }, body: '1' })
    }
    errors.push('unexpected request to ' + url.origin)
    return route.abort()
  })
  await page.goto(company.origin + path)
  await page.evaluate(() => document.fonts.ready)
  return { page, errors, events, close: () => context.close() }
}

const goToStep = async (page, id, index) => {
  await page.evaluate((hash) => (location.hash = hash), id)
  await page.waitForFunction(
    (label) => document.querySelector('[data-readout="count"]').textContent.startsWith(label),
    String(index + 1).padStart(2, '0'),
  )
}

async function accessibility(page, label) {
  await page.evaluate(axe)
  const { violations } = await page.evaluate(() =>
    window.axe.run(document, {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
    }),
  )
  assert.deepEqual(
    violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`),
    [],
    'axe ' + label,
  )
}

for (const [copy, other] of [
  [pl, en],
  [en, pl],
]) {
  const steps = stepsOf(copy)

  // Document, metadata and structured data
  {
    const { page, errors, events, close } = await open(copy.path)
    const attribute = (selector, name) => page.locator(selector).getAttribute(name)
    assert.equal(await attribute('html', 'lang'), copy.lang)
    assert.equal(await page.title(), copy.title)
    assert(copy.title.length <= 60, 'title length')
    assert(copy.description.length >= 110 && copy.description.length <= 160, 'description length')
    assert.equal(await attribute('meta[name=description]', 'content'), copy.description)
    assert.equal(await attribute('link[rel=canonical]', 'href'), company.origin + copy.path)
    for (const [lang, path] of [['pl', '/'], ['en', '/en/'], ['x-default', '/']])
      assert.equal(await attribute(`link[hreflang="${lang}"][rel=alternate]`, 'href'), company.origin + path)
    assert.equal(await page.locator('h1').count(), 1)
    assert.equal(await page.locator('h2').count(), steps.length - 1)
    assert.deepEqual(
      await page.locator('.step').evaluateAll((all) => all.map((step) => step.id)),
      steps.map((step) => step.id),
    )
    const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())
    assert.equal(data['@type'], 'LocalBusiness')
    assert.equal(data.address.postalCode, company.postalCode)
    assert.equal(data.email, company.email)
    assert.equal(await attribute('meta[property="og:image"]', 'content'), `${company.origin}/og-${copy.lang}.png`)
    for (const file of [`og-${copy.lang}.png`, 'favicon.ico', 'favicon.svg', 'apple-touch-icon.png', 'logo.svg', 'robots.txt'])
      assert(existsSync('dist/' + file), file + ' is published')
    assert(readFileSync('dist/sitemap.xml', 'utf8').includes(`<loc>${company.origin}${copy.path}</loc>`))
    // Every heading names its subject, and the arrows point where the controls lead
    assert.equal(await page.locator('h1').innerText().then((text) => text.includes(copy.intro.eyebrow.toUpperCase())), true)
    assert.equal(
      await page.locator('h1').evaluate((h1) => h1.textContent.replace(/\s+/g, ' ')),
      `${copy.intro.eyebrow}: ${copy.intro.title.join(' ')}`,
    )
    // ... and as assistive technology hears it
    const heard = (await page.locator('main').ariaSnapshot()).toLowerCase()
    assert(heard.includes(`${copy.intro.eyebrow}: ${copy.intro.title[0]}`.toLowerCase()), 'h1 accessible name: ' + heard.split('\n')[0])
    assert.deepEqual(
      await page.evaluate(() =>
        ['previous', 'next'].map((name) => getComputedStyle(document.querySelector(`[data-pager=${name}] svg`)).rotate),
      ),
      ['-90deg', '90deg'],
    )
    const broken = await page.evaluate(() =>
      [...document.querySelectorAll('a[href^="#"]')]
        .filter((a) => !document.getElementById(a.hash.slice(1)))
        .map((a) => a.hash),
    )
    assert.deepEqual(broken, [], 'in-page links')
    assert.equal(await page.locator('address').innerText().then((text) => text.includes(company.taxId)), true)

    // Keyboard: the skip link is first and visible when focused
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement.className), 'skip')
    assert((await page.locator('.skip').boundingBox()).y >= 0, 'skip link is on screen when focused')

    // Service links, pager and the language switch follow the current step
    assert.equal(await page.locator('[data-pager=previous]').isDisabled(), true)
    await page.locator('.layers a').nth(2).click()
    await page.waitForFunction(() => document.querySelector('.layers [aria-current]'))
    assert.equal(await page.locator('.layers [aria-current]').innerText(), copy.services[2].title)
    assert.equal(new URL(page.url()).hash, '#' + copy.services[2].id)
    assert.equal(await attribute('.language', 'href'), company.origin + other.path + '#' + other.services[2].id)
    await page.locator('[data-pager=next]').click()
    await page.waitForFunction(() => document.querySelector('[data-readout=count]').textContent.startsWith('05'))
    assert.equal(await attribute('[data-pager=previous]', 'aria-label'), `${copy.ui.previous}: ${nameOf(steps[3])}`)
    assert.equal(await page.locator('[data-readout=announce]').innerText(), nameOf(steps[4]))
    await page.locator('[data-pager=next]').focus()
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => document.querySelector('[data-pager=next]').disabled)
    assert.equal(new URL(page.url()).hash, '#' + copy.contact.id)
    assert.equal(await page.evaluate(() => document.activeElement.dataset.pager), 'previous', 'focus survives the last step')

    // Two quick presses move two steps, even while the first scroll is still running
    {
      const smooth = await open(copy.path, { reducedMotion: 'no-preference' })
      await smooth.page.locator('[data-pager=next]').click()
      await smooth.page.locator('[data-pager=next]').click()
      await smooth.page.waitForFunction(() => document.querySelector('[data-readout=count]').textContent.startsWith('03'))
      // ... from the keyboard too
      await smooth.page.keyboard.press('Enter')
      await smooth.page.keyboard.press('Enter')
      await smooth.page.waitForFunction(() => document.querySelector('[data-readout=count]').textContent.startsWith('05'))
      await smooth.close()
    }

    // Three quick Page Down presses during a smooth scroll move three pages; Space on a focused link pages too
    {
      const smooth = await open(copy.path, { reducedMotion: 'no-preference' })
      await smooth.page.evaluate(() => new Promise((painted) => requestAnimationFrame(() => requestAnimationFrame(painted))))
      const reading = await smooth.page.evaluate(
        () => document.querySelector('.bar').getBoundingClientRect().top - document.querySelector('.top').getBoundingClientRect().bottom,
      )
      for (let press = 0; press < 3; press++) await smooth.page.keyboard.press('PageDown')
      await smooth.page.waitForFunction((least) => scrollY >= least, 3 * (reading - 100))
      await smooth.close()
      const still = await open(copy.path)
      await still.page.locator('.brand').focus()
      await still.page.keyboard.press(' ')
      await still.page.waitForFunction(() => scrollY > 0)
      const moved = await still.page.evaluate(() => scrollY)
      assert(moved <= reading - 24, `${copy.lang} Space on a link moves ${moved} px with ${reading} px in view`)
      await still.close()
    }

    // The pager still works after scrolling away by hand from the step named in the address
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForFunction(() => document.querySelector('[data-readout=count]').textContent.startsWith('01'))
    await page.locator('[data-pager=next]').click()
    await page.locator('[data-pager=next]').click()
    await page.waitForFunction(() => document.querySelector('[data-readout=count]').textContent.startsWith('03'))
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForFunction(() => document.querySelector('[data-readout=count]').textContent.startsWith('01'))
    await page.locator('[data-pager=next]').click()
    await page.locator('[data-pager=next]').click()
    await page.waitForFunction(() => document.querySelector('[data-readout=count]').textContent.startsWith('03'))
    await page.locator('[data-pager=next]').click()
    await page.locator('[data-pager=next]').click()
    await page.locator('[data-pager=next]').click()
    await page.waitForFunction(() => document.querySelector('[data-pager=next]').disabled)

    // Analytics: one page view, then named clicks; nothing else leaves the page
    await page.locator('.step a[data-track=email]').evaluate((a) => {
      a.addEventListener('click', (event) => event.preventDefault())
      a.click()
    })
    await page.waitForTimeout(100)
    assert.deepEqual(events.map((event) => event.event), ['$pageview', 'email_click'])
    assert.equal(events[0].properties.$current_url, company.origin + copy.path)
    assert.equal(events[0].properties.language, copy.lang)
    assert.deepEqual(errors, [])
    await close()
  }

  // Layout at every step, from a wide desktop to a small phone and a phone held sideways
  // 640×395 is the desktop at 200% zoom and 320×256 the reflow case at 400%.
  for (const [width, height] of [[1280, 790], [1024, 768], [844, 390], [640, 395], [560, 780], [412, 780], [390, 824], [360, 740], [360, 640], [320, 640], [320, 568], [320, 256]]) {
    const { page, errors, close } = await open(copy.path, { viewport: { width, height } })
    for (const [index, step] of steps.entries()) {
      await goToStep(page, step.id, index)
      const problems = await page.evaluate((id) => {
        const box = (element) => element.getBoundingClientRect()
        const found = []
        if (document.documentElement.scrollWidth > innerWidth) found.push('page is wider than the screen')
        const header = box(document.querySelector('.top'))
        const bar = box(document.querySelector('.bar'))
        const stage = box(document.querySelector('.stage'))
        const panel = stage.height > 0 && stage.height < innerHeight
        const floor = panel ? stage.top : bar.top
        const section = document.getElementById(id)
        for (const element of section.querySelectorAll('.eyebrow, h1, h2, .lead, .actions, address')) {
          const rect = box(element)
          if (!rect.width) continue
          const name = element.className || element.tagName
          if (rect.left < 0 || rect.right > innerWidth + 1 || element.scrollWidth > element.clientWidth + 1) found.push(name + ' is cut off sideways')
          if (rect.top < header.bottom - 1) found.push(name + ' starts under the header')
          // Short screens may need scrolling inside a step; roomy ones must show the whole step at once.
          if (innerHeight >= 640 && rect.bottom > floor + 1) found.push(name + ' runs under the model or the bar')
        }
        // A link that shows can be tapped: nothing transparent lies over it
        for (const link of section.querySelectorAll('a')) {
          const rect = box(link)
          if (!rect.width || rect.bottom > floor + 1 || rect.top < header.bottom - 1) continue
          const hit = document.elementFromPoint((rect.left + rect.right) / 2, (rect.top + rect.bottom) / 2)
          if (!link.contains(hit)) found.push(link.textContent + ' cannot be tapped')
        }
        // A service heading keeps its number and its name on one line
        const count = section.querySelector('.count')
        if (count) {
          const line = document.createRange()
          line.setStartBefore(count)
          line.setEndAfter(count.parentNode.lastChild)
          const bottoms = [...line.getClientRects()].map((rect) => rect.bottom)
          if (Math.max(...bottoms) - Math.min(...bottoms) > 4) found.push('heading number is on a line of its own')
        }
        const name = document.querySelector('[data-readout=name]')
        if (name.scrollWidth > name.clientWidth + 1 || box(name).height > 1.9 * parseFloat(getComputedStyle(name).lineHeight))
          found.push('step name in the bar wraps or is clipped')
        for (const element of document.querySelectorAll('.top a, .layers a, .pager button, .readout')) {
          const rect = box(element)
          if (rect.width && (rect.left < 0 || rect.right > innerWidth + 1)) found.push(element.textContent + ' overflows')
          if (rect.width && element.matches('a, button') && (rect.width < 24 || rect.height < 24)) found.push(element.textContent + ' is a small target')
        }
        if (box(document.querySelector('.brand')).right > box(document.querySelector('.top nav')).left)
          found.push('logo collides with the menu')
        if (box(name).right > box(document.querySelector('.pager')).left - 6) found.push('step name runs into the pager')
        return found
      }, step.id)
      assert.deepEqual(problems, [], `${copy.lang} ${width}×${height} step ${index}`)
      if ([0, 2, 5].includes(index) && [1280, 844, 640, 390, 320].includes(width))
        await page.screenshot({ path: `${shots}/${copy.lang}-${width}x${height}-${index}.png` })
      if ([1280, 390].includes(width) && [0, 3, 5].includes(index))
        await accessibility(page, `${copy.lang} ${width} step ${index}`)
    }

    // Keyboard: nothing that takes focus may sit under the header, the bar or the model panel
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    const stops = await page.locator('a[href], button:enabled').count()
    const hidden = []
    for (let i = 0; i < stops + 2; i++) {
      await page.keyboard.press('Tab')
      const covered = await page.evaluate(() => {
        const element = document.activeElement
        if (element === document.body) return null
        const { left, right, top, bottom } = element.getBoundingClientRect()
        const middle = (left + right) / 2
        // Top, centre and bottom of the control; corners may be rounded away.
        const points = [[middle, top + 2], [middle, (top + bottom) / 2], [middle, bottom - 2]]
        const visible = points.every(([x, y]) => {
          const hit = document.elementFromPoint(x, y)
          return hit && (element.contains(hit) || hit.contains(element))
        })
        return visible ? null : element.textContent.trim() || element.getAttribute('aria-label')
      })
      if (covered) hidden.push(covered)
    }
    assert.deepEqual(hidden, [], `${copy.lang} ${width}×${height} focus is covered`)
    assert.deepEqual(errors, [])
    await close()
  }

  // Page Down: each press moves by less than the room left for copy, so no line is skipped,
  // and every rest shows some copy
  for (const [width, height] of [[1280, 790], [740, 360], [768, 1024], [390, 824]]) {
    const { page, close } = await open(copy.path, { viewport: { width, height } })
    const line = await page.locator('.lead').first().evaluate((lead) => parseFloat(getComputedStyle(lead).lineHeight))
    // The page takes the keys once it has painted
    await page.evaluate(() => new Promise((painted) => requestAnimationFrame(() => requestAnimationFrame(painted))))
    let from = 0
    for (let press = 0; press < 60; press++) {
      if (await page.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 1)) break
      await page.keyboard.press('PageDown')
      const moved = await page.waitForFunction((from) => scrollY > from, from, { timeout: 1000 }).catch(() => null)
      // A press the browser was not ready for is pressed again
      if (!moved) continue
      // Some builds animate keyboard scrolling: wait until the page stands still
      await page.evaluate(async () => {
        for (let last = -1, still = 0; still < 3; still = scrollY === last ? still + 1 : 0, last = scrollY)
          await new Promise((done) => setTimeout(done, 60))
      })
      const { to, room, copyInView } = await page.evaluate(() => {
        const stage = document.querySelector('.stage').getBoundingClientRect()
        const ceiling = Math.max(0, document.querySelector('.top').getBoundingClientRect().bottom)
        const floor = stage.height && stage.height < innerHeight ? stage.top : document.querySelector('.bar').getBoundingClientRect().top
        const copyInView = [...document.querySelectorAll('.step :is(h1, h2, .lead, .actions, address)')].some((element) => {
          const rect = element.getBoundingClientRect()
          return rect.height && rect.bottom > ceiling + 8 && rect.top < floor - 8
        })
        return { to: scrollY, room: floor - ceiling, copyInView }
      })
      assert(to - from <= room - line, `${copy.lang} ${width}×${height} Page Down moves ${to - from} px with ${room} px in view`)
      assert(copyInView, `${copy.lang} ${width}×${height} Page Down rests on an empty screen at ${to}`)
      from = to
    }
    assert(
      await page.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 1),
      `${copy.lang} ${width}×${height} Page Down reaches the end`,
    )
    await close()
  }

  // Wider text spacing set by the reader (WCAG 1.4.12) costs no content
  for (const [width, height] of [[1280, 790], [430, 932], [390, 824], [320, 568]]) {
    const { page, close } = await open(copy.path, { viewport: { width, height } })
    await page.evaluate(() => {
      const sheet = new CSSStyleSheet()
      sheet.replaceSync('* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important } p { margin-bottom: 2em !important }')
      document.adoptedStyleSheets = [sheet]
    })
    for (const [index, step] of steps.entries()) {
      await goToStep(page, step.id, index)
      const problems = await page.evaluate((id) => {
        const found = []
        if (document.documentElement.scrollWidth > innerWidth) found.push('page is wider than the screen')
        // Text may spill past its column, which clips nothing, but not off the screen
        for (const element of document.getElementById(id).querySelectorAll('h1, h2, .lead')) {
          const text = document.createRange()
          text.selectNodeContents(element)
          if (text.getBoundingClientRect().right > innerWidth) found.push(element.tagName + ' leaves the screen')
        }
        for (const element of document.querySelectorAll('.top a'))
          if (element.getBoundingClientRect().right > innerWidth + 1) found.push(element.textContent + ' leaves the screen')
        const name = document.querySelector('[data-readout=name]')
        if (name.getBoundingClientRect().right > document.querySelector('.pager').getBoundingClientRect().left)
          found.push('step name runs into the pager')
        if (name.scrollWidth > name.clientWidth + 1) found.push('step name is cut short')
        return found
      }, step.id)
      assert.deepEqual(problems, [], `${copy.lang} ${width}×${height} step ${index} with wider text spacing`)
    }
    await close()
  }

  // Without JavaScript the whole offer is still readable and linked
  for (const viewport of [{ width: 1280, height: 790 }, { width: 390, height: 824 }]) {
    const { page, errors, close } = await open(copy.path, { javaScriptEnabled: false, viewport })
    assert.equal(await page.locator('.bar').isHidden(), true)
    // The bar is complete in the markup, so it does not shift the page when the script arrives
    assert.equal(await page.locator('[data-readout=count]').textContent(), '01 / 06')
    assert.equal(await page.locator('[data-readout=name]').textContent(), nameOf(steps[0]))
    assert.equal(await page.locator('.step .lead').count(), steps.length)
    const text = await page.locator('main').innerText()
    for (const entry of copy.services) assert(text.replaceAll('\u00a0', ' ').includes(entry.body), entry.id + ' is readable')
    assert.equal(await page.locator('.actions.next a').first().isVisible(), true)
    assert.equal(await page.locator('.layers a').count(), copy.services.length)
    assert.deepEqual(errors, [])
    await close()
  }

  // Do Not Track switches analytics off
  {
    const { page, events, close } = await open(copy.path, {}, () =>
      Object.defineProperty(navigator, 'doNotTrack', { value: '1' }),
    )
    await page.locator('.top a[data-track=language]').evaluate((a) => {
      a.addEventListener('click', (event) => event.preventDefault())
      a.click()
    })
    await page.waitForTimeout(100)
    assert.deepEqual(events, [])
    await close()
  }
}

// Motion: the model follows the scroll position, and holds still when motion is reduced
{
  const pose = (page) => page.locator('[data-layer=lid]').evaluate((layer) => layer.style.translate)
  const moving = await open('/', { reducedMotion: 'no-preference' })
  await moving.page.evaluate(() => scrollTo({ top: innerHeight / 2, behavior: 'instant' }))
  await moving.page.waitForFunction(() => document.querySelector('[data-layer=lid]').style.translate === '0px -5%')
  await moving.close()
  const still = await open('/')
  await still.page.evaluate(() => scrollTo({ top: innerHeight * 0.4, behavior: 'instant' }))
  await still.page.waitForTimeout(100)
  assert.equal(await pose(still.page), '0px -3%')
  await still.close()
}

// The 404 page links back to both languages
{
  const { page, errors, close } = await open('/404.html')
  assert.equal(await page.locator('main a[href="/"], main a[href="/en/"]').count(), 3)
  await accessibility(page, '404')
  assert.deepEqual(errors, [])
  await close()
}

// Privacy policy: linked from the contact details, sends no analytics, and its choice switches analytics off
for (const [copy, notice] of [
  [pl, privacyNotice.pl],
  [en, privacyNotice.en],
]) {
  const home = await open(copy.path)
  assert.equal(await home.page.locator(`address a[href="${notice.path}"]`).count(), 1, copy.lang + ' links the privacy policy')
  await home.close()
  const { page, errors, events, close } = await open(notice.path)
  assert.equal(await page.locator('h1').textContent(), notice.heading)
  const state = page.locator('[data-choice-state]')
  const button = page.locator('[data-choice] button')
  assert.equal(await state.textContent(), notice.choice.on)
  await accessibility(page, notice.lang + ' privacy')
  await button.click()
  assert.equal(await state.textContent(), notice.choice.off)
  assert.equal(await button.textContent(), notice.choice.enable)
  await page.goto(company.origin + copy.path)
  await page.locator('.top a[data-track=language]').evaluate((a) => {
    a.addEventListener('click', (event) => event.preventDefault())
    a.click()
  })
  await page.waitForTimeout(100)
  assert.deepEqual(events, [], 'no analytics after opting out')
  await page.goto(company.origin + notice.path)
  await page.locator('[data-choice] button').click()
  assert.equal(await page.locator('[data-choice-state]').textContent(), notice.choice.on)
  await page.goto(company.origin + copy.path)
  for (let wait = 0; !events.length && wait < 40; wait++) await page.waitForTimeout(50)
  assert.deepEqual(events.map((event) => event.event), ['$pageview'], 'analytics resume after opting back in')
  assert.deepEqual(errors, [])
  await close()

  const signal = await open(notice.path, {}, () => Object.defineProperty(navigator, 'globalPrivacyControl', { value: true }))
  assert.equal(await signal.page.locator('[data-choice-state]').textContent(), notice.choice.signalled)
  assert.equal(await signal.page.locator('[data-choice] button').isHidden(), true)
  await signal.close()
}

await browser.close()
console.log('Site checks passed')
