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

/** Scroll progress through the page as a fractional step index. */
function progress() {
  const index = Math.max(0, steps.findLastIndex((step) => step.offsetTop <= scrollY + 1))
  const next = steps[index + 1]
  if (!next) return index
  const from = steps[index].offsetTop
  return index + Math.min(1, (scrollY - from) / (next.offsetTop - from))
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
  button.disabled = !target
  button.value = target?.id ?? ''
  button.setAttribute('aria-label', target ? `${button.dataset.label}: ${target.dataset.stage}` : button.dataset.label)
}

let active = -1
function show(index) {
  if (index === active) return
  active = index
  const step = steps[index]
  layerLinks.forEach((anchor, i) =>
    i + 1 === index ? anchor.setAttribute('aria-current', 'true') : anchor.removeAttribute('aria-current'),
  )
  beats.forEach((beat, i) => {
    beat.className = i === index ? 'on' : Math.abs(i - index) === 1 ? 'near' : ''
  })
  readout('index').textContent = 'PZ — ' + pad(index)
  readout('stage').textContent = step.dataset.stage
  readout('count').textContent = `${pad(index + 1)} / ${pad(steps.length)}`
  aim(pager('previous'), steps[index - 1])
  aim(pager('next'), steps[index + 1])
  // The other language opens at the same step.
  language.hash = index ? step.dataset.alternate : ''
}

let queued = false
function update() {
  queued = false
  const position = progress()
  show(Math.round(position))
  poseModel(reducedMotion.matches ? Math.round(position) : position)
}
function schedule() {
  if (queued) return
  queued = true
  requestAnimationFrame(update)
}

bar.hidden = false
addEventListener('scroll', schedule, { passive: true })
addEventListener('resize', schedule)
reducedMotion.addEventListener('change', schedule)
update()

document.addEventListener('click', (event) => {
  const turn = event.target.closest('[data-pager]')
  if (turn) location.hash = turn.value
  const tracked = event.target.closest('[data-track]')
  if (tracked) capture(tracked.dataset.track + '_click')
})
pageview()
