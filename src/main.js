import { capture, pageview } from './analytics.js'

const steps = [...document.querySelectorAll('.step')]
const layerLinks = [...document.querySelectorAll('.layers a')]
const bar = document.querySelector('.bar')
const beats = [...bar.querySelectorAll('.beat span')]
const readout = (name) => bar.querySelector(`[data-readout="${name}"]`)
const pager = (name) => bar.querySelector(`[data-pager="${name}"]`)
const language = document.querySelector('.language')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const pad = (value) => String(value).padStart(2, '0')

// Where each plate of the model sits at every step: vertical shift in percent of its own height, and opacity.
const poses = {
  lid: { shift: [-3, -7, -13, -14, -16, 34], opacity: [1, 1, 0.13, 0.13, 0.1, 1] },
  core: { shift: [0, 2, -3, -18, -22, 0], opacity: [1, 1, 1, 0.18, 0.12, 1] },
  flow: { shift: [0, 0, 3, -12, -24, -16], opacity: [1, 1, 1, 1, 0.2, 1] },
  base: { shift: [3, 3, 3, 3, -15, -31], opacity: [1, 1, 1, 0.42, 1, 1] },
}
const layers = Object.entries(poses).map(([name, pose]) => [document.querySelector(`[data-layer="${name}"]`), pose])

const top = (step) => step.getBoundingClientRect().top + scrollY

const header = document.querySelector('.top')
const stage = document.querySelector('.stage')

/** The room left for copy: under the header, above the bar and, on phones, the model panel. */
function room() {
  const panel = stage.getBoundingClientRect()
  const floor = panel.height && panel.height < innerHeight ? panel.top : bar.getBoundingClientRect().top || innerHeight
  return { ceiling: Math.max(0, header.getBoundingClientRect().bottom), floor }
}

function middle() {
  const { ceiling, floor } = room()
  return (ceiling + floor) / 2
}

/** The step under the middle of the reading room, and how far the page has scrolled from it towards the next one. */
function locate() {
  const y = Math.max(0, scrollY)
  const tops = steps.map(top)
  const current = Math.max(0, tops.findLastIndex((start) => start <= y + middle()))
  const from = Math.max(0, tops.findLastIndex((start) => start <= y + 1))
  const next = tops[from + 1]
  const position = next === undefined ? from : from + Math.min(1, (y - tops[from]) / (next - tops[from]))
  return { current, position }
}

function poseModel(position) {
  const index = Math.min(steps.length - 2, Math.floor(position))
  const part = position - index
  const eased = part * part * (3 - 2 * part)
  for (const [element, { shift, opacity }] of layers) {
    const between = (values) => values[index] + (values[index + 1] - values[index]) * eased
    element.style.translate = `0 ${between(shift)}%`
    element.style.opacity = between(opacity)
  }
}

/** Points a pager button at a neighbouring step, or switches it off at either end of the page. */
function aim(button, target) {
  // A button that switches itself off would drop the keyboard focus; hand it to its neighbour.
  if (!target && document.activeElement === button)
    pager(button.dataset.pager === 'next' ? 'previous' : 'next').focus()
  button.disabled = !target
  button.value = target?.id ?? ''
  button.setAttribute('aria-label', target ? `${button.dataset.label}: ${target.dataset.name}` : button.dataset.label)
}

// The step a pager move is on its way to, so a second quick press counts on from there.
let heading = null
let active = -1
function show(index) {
  if (steps[index] === heading) heading = null
  if (index === active) return
  active = index
  const step = steps[index]
  layerLinks.forEach((anchor, i) =>
    i + 1 === index ? anchor.setAttribute('aria-current', 'true') : anchor.removeAttribute('aria-current'),
  )
  beats.forEach((beat, i) => {
    beat.className = i === index ? 'on' : Math.abs(i - index) === 1 ? 'near' : ''
  })
  readout('name').textContent = step.dataset.name
  readout('count').textContent = `${pad(index + 1)} / ${pad(steps.length)}`
  aim(pager('previous'), steps[index - 1])
  aim(pager('next'), steps[index + 1])
  // The other language opens at the same step.
  language.hash = index ? step.dataset.alternate : ''
}

let queued = false
function update() {
  queued = false
  if (paging !== null && Math.abs(scrollY - paging) < 1) paging = null
  const { current, position } = locate()
  show(current)
  poseModel(reducedMotion.matches ? current : position)
}
function schedule() {
  if (queued) return
  queued = true
  requestAnimationFrame(update)
}

addEventListener('scroll', schedule, { passive: true })
addEventListener('resize', schedule)
reducedMotion.addEventListener('change', schedule)
update()

// A scroll the reader takes over ends a move the page started; not every browser reports the end of a scroll.
// Keys that operate the pager are part of its move.
let paging = null
for (const type of ['scrollend', 'wheel', 'touchmove', 'keydown'])
  addEventListener(
    type,
    (event) => {
      if (type !== 'keydown') paging = null
      if (!event.target.closest?.('[data-pager]')) heading = null
    },
    { passive: true },
  )

// Page Down, Page Up and Space move by the room left for copy, less an overlap. Browsers page by the whole
// window, and not all of them take the fixed header, bar and model off it.
addEventListener('keydown', (event) => {
  const down = event.key === 'PageDown' || (event.key === ' ' && !event.shiftKey)
  const up = event.key === 'PageUp' || (event.key === ' ' && event.shiftKey)
  if ((!down && !up) || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
  // Space on a control presses it; on a link it scrolls.
  if (event.key === ' ' && event.target.closest?.('button, input, select, textarea, summary, [contenteditable]')) return
  const { ceiling, floor } = room()
  const height = floor - ceiling
  if (height <= 0) return
  event.preventDefault()
  // Counted on from where a running scroll is going, so quick or held presses each move a full page.
  const step = (down ? 1 : -1) * Math.max(height / 2, height - Math.max(48, height / 8))
  const end = document.documentElement.scrollHeight - innerHeight
  paging = Math.min(end, Math.max(0, (paging ?? scrollY) + step))
  scrollTo({ top: paging })
})

document.addEventListener('click', (event) => {
  const turn = event.target.closest('[data-pager]')
  const target =
    turn &&
    (heading
      ? steps[steps.indexOf(heading) + (turn.dataset.pager === 'next' ? 1 : -1)]
      : document.getElementById(turn.value))
  if (target) {
    heading = target
    paging = null
    // Not location.hash: assigning the hash it already has would not scroll.
    target.scrollIntoView()
    history.replaceState(null, '', '#' + target.id)
    // Focus stays on the pager, so a screen reader hears where the page went.
    // Emptied first, so a move to the step announced last time is heard again.
    const announce = readout('announce')
    announce.textContent = ''
    requestAnimationFrame(() => (announce.textContent = target.dataset.name))
  }
  const tracked = event.target.closest('[data-track]')
  if (tracked) capture(tracked.dataset.track + '_click')
})
pageview()
