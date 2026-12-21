import { build, transform } from 'esbuild'
import { createHash } from 'node:crypto'
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import pl from '../src/content/pl.mjs'
import en from '../src/content/en.mjs'
import { company } from '../src/company.mjs'
import privacyNotice from '../src/content/privacy.mjs'
import { notFound, page, privacy, sitemap } from '../src/page.mjs'

const out = 'dist'
const read = (file) => readFileSync(file, 'utf8')
const write = (name, data) => writeFileSync(out + '/' + name, data)
const fingerprint = (data) => createHash('sha256').update(data).digest('hex').slice(0, 12)

rmSync(out, { recursive: true, force: true })
cpSync('public', out, { recursive: true })
mkdirSync(out + '/static')
mkdirSync(out + '/en')

function asset(path) {
  const data = readFileSync(path)
  const name = '/static/' + fingerprint(data) + '-' + path.split('/').pop()
  write(name, data)
  return name
}

// The same subsets and ranges as Fontsource's own CSS, so Polish letters load from latin-ext only when used.
const ranges = {
  latin:
    'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
  'latin-ext':
    'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
}
const faces = [
  ['Outfit', '@fontsource-variable/outfit', 'wght', '100 900'],
  ['DM Sans', '@fontsource-variable/dm-sans', 'wght', '100 1000'],
  ['IBM Plex Mono', '@fontsource/ibm-plex-mono', '400', '400'],
]
const fontUrls = {}
const fonts = faces
  .flatMap(([family, pkg, axis, weight]) =>
    Object.entries(ranges).map(([subset, range]) => {
      const url = asset(`node_modules/${pkg}/files/${pkg.split('/').pop()}-${subset}-${axis}-normal.woff2`)
      fontUrls[family + ' ' + subset] = url
      return `@font-face{font-family:"${family}";font-weight:${weight};font-style:normal;font-display:swap;src:url("${url}") format("woff2");unicode-range:${range}}`
    }),
  )
  .join('\n')
const licenses = faces.map(([, pkg]) => pkg + '\n' + read(`node_modules/${pkg}/LICENSE`)).join('\n')

const { POSTHOG_KEY, POSTHOG_HOST = 'https://eu.i.posthog.com' } = process.env
let analytics = null
if (POSTHOG_KEY) {
  const host = new URL(POSTHOG_HOST)
  if (host.protocol !== 'https:' || !POSTHOG_KEY.startsWith('phc_'))
    throw Error('Expected a public PostHog project token and an HTTPS endpoint')
  // Cloudflare Pages also serves the site on www.
  const origins = [company.origin, company.origin.replace('//', '//www.')]
  analytics = { key: POSTHOG_KEY, host: host.origin, origins }
}

const css = (await transform(fonts + read('src/style.css'), { loader: 'css', minify: true })).code
const options = {
  bundle: true,
  format: 'esm',
  minify: true,
  write: false,
  target: 'es2023',
  define: { ANALYTICS: JSON.stringify(analytics) },
}
const bundle = await build({ ...options, entryPoints: ['src/main.js'] })
const js = bundle.outputFiles[0].text
const privacyJs = (
  await build({ ...options, entryPoints: ['src/privacy.js'] })
).outputFiles[0].text
// Inline, the logo is decoration inside a labelled link and takes its size from CSS.
const viewBox = read('src/brand/logo.svg').match(/<svg[^>]* viewBox="([^"]+)"/)?.[1]
if (!viewBox) throw Error('src/brand/logo.svg needs a viewBox')
const logo = read('src/brand/logo.svg')
  .trim()
  .replace(/^<svg[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" aria-hidden="true" focusable="false">`)
const noscript = (await transform(read('src/noscript.css'), { loader: 'css', minify: true })).code
const assets = {
  css: '/static/' + fingerprint(css) + '.css',
  noscript: '/static/' + fingerprint(noscript) + '-noscript.css',
  js: '/static/' + fingerprint(js) + '.js',
  privacy: '/static/' + fingerprint(privacyJs) + '-privacy.js',
  logo,
}
write(assets.css, css)
write(assets.noscript, noscript)
write(assets.js, js)
write(assets.privacy, privacyJs)
write('licenses.txt', licenses)
write('logo.svg', read('src/brand/logo.svg'))
write('favicon.svg', read('src/brand/mark.svg'))
write('_headers', read('scripts/headers.txt').replace('{{analytics}}', analytics ? ' ' + analytics.host : ''))
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${company.origin}/sitemap.xml\n`)
write('sitemap.xml', sitemap([pl, en]))
write('404.html', notFound(assets, [pl, en]))

for (const [copy, other] of [
  [pl, en],
  [en, pl],
]) {
  // Polish needs the extended subsets for the first paint; English only meets them in the founder's name.
  const preload = [fontUrls['Outfit latin'], fontUrls['DM Sans latin'], fontUrls['IBM Plex Mono latin']]
  if (copy.lang === 'pl') preload.push(fontUrls['Outfit latin-ext'], fontUrls['DM Sans latin-ext'], fontUrls['IBM Plex Mono latin-ext'])
  write((copy.path + 'index.html').slice(1), page(copy, other, { ...assets, preload }))
}
for (const [notice, other, copy] of [
  [privacyNotice.pl, privacyNotice.en, pl],
  [privacyNotice.en, privacyNotice.pl, en],
]) {
  mkdirSync(out + notice.path, { recursive: true })
  write(notice.path.slice(1) + 'index.html', privacy({ ...notice, home: copy.path, homeLabel: copy.ui.home }, other, assets))
}
console.log('Built', out, 'with analytics', analytics ? 'sent to ' + analytics.host : 'disabled')
