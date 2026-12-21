import { company } from './company.mjs'
import { model } from './model.mjs'

const escape = (text) =>
  String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
/** Keeps a one-letter word with the word that follows, as Polish typesetting requires; harmless in English. */
const prose = (text) => escape(text).replace(/(?<=^|\s)([aiouwzAIOUWZ]) /g, '$1\u00a0')
const number = (index) => String(index).padStart(2, '0')
const icon = (direction) =>
  `<svg class="icon icon-${direction}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2 12H21M13 4l8 8-8 8"/></svg>`
const steps = (copy) => [copy.intro, ...copy.services, copy.contact]
/** The short name of a step, as the service links, the bar and the pager show it. */
const label = (entry) => (Array.isArray(entry.title) ? entry.stage : entry.title)

const socialImage = (copy) => `/og-${copy.lang}.png`

function structuredData(copy) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': company.origin + '/#company',
    name: company.name,
    url: company.origin + '/',
    description: copy.description,
    image: company.origin + socialImage(copy),
    logo: company.origin + '/logo.svg',
    email: company.email,
    foundingDate: company.founded,
    taxID: company.taxId.replaceAll('-', ''),
    founder: { '@type': 'Person', name: company.founder, url: copy.ui.cvUrl },
    address: {
      '@type': 'PostalAddress',
      streetAddress: company.street,
      postalCode: company.postalCode,
      addressLocality: company.city,
      addressCountry: company.country,
    },
    areaServed: ['PL', 'Europe'],
    knowsAbout: copy.services.map((service) => service.stage),
    sameAs: [company.github],
  }).replaceAll('<', '\\u003c')
}

function head(copy, other, assets) {
  const url = company.origin + copy.path
  const alternates = [copy, other]
    .map((version) => `<link rel="alternate" hreflang="${version.lang}" href="${company.origin}${version.path}">`)
    .join('\n')
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escape(copy.title)}</title>
<meta name="description" content="${escape(copy.description)}">
<meta name="theme-color" content="#f1f6f3">
<link rel="canonical" href="${url}">
${alternates}
<link rel="alternate" hreflang="x-default" href="${company.origin}/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${company.name}">
<meta property="og:title" content="${escape(copy.title)}">
<meta property="og:description" content="${escape(copy.description)}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="${copy.ui.locale}">
<meta property="og:locale:alternate" content="${other.ui.locale}">
<meta property="og:image" content="${company.origin}${socialImage(copy)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${escape(copy.intro.title.join(' '))}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
${assets.preload.map((font) => `<link rel="preload" href="${font}" as="font" type="font/woff2" crossorigin>`).join('\n')}
<link rel="stylesheet" href="${assets.css}">
<noscript><link rel="stylesheet" href="${assets.noscript}"></noscript>
<script type="module" src="${assets.js}"></script>
<script type="application/ld+json">${structuredData(copy)}</script>`
}

/** A step of the page. The other language's id for the same step lets the language switch keep its place. */
const step = (entry, alternate, html) =>
  `<section class="step" id="${entry.id}" data-name="${escape(label(entry))}" data-alternate="${alternate}" aria-labelledby="${entry.id}-title">
${html}
</section>`
// The eyebrow is part of the heading, so each heading names its subject in full; read aloud, a colon sets it apart.
const heading = (level, id, eyebrow, html) =>
  `<h${level} id="${id}-title">${eyebrow ? `<span class="eyebrow"><span>${escape(eyebrow)}<span class="colon">: </span></span></span>` : ''}${html}</h${level}>`
const onward = (target, label, extra = '') =>
  `<p class="actions${extra}"><a class="button" href="#${target.id}">${escape(label)}${icon('down')}</a></p>`

function intro(copy, next) {
  const { id, eyebrow, title, body, action } = copy.intro
  return `${heading(1, id, eyebrow, `${escape(title[0])} <em>${escape(title[1])}</em>`)}
<p class="lead">${prose(body)}</p>
${onward(next, action)}`
}

function service(entry, index, next) {
  return `${heading(2, entry.id, entry.stage, `<span class="count" aria-hidden="true">${number(index + 1)}</span> ${escape(entry.title)}`)}
<p class="lead">${prose(entry.body)}</p>
${onward(next, label(next), ' next')}`
}

function contact(copy) {
  const { id, title, body } = copy.contact
  const { ui } = copy
  return `${heading(2, id, '', `${escape(title[0])} <em>${escape(title[1])}</em>`)}
<p class="lead">${prose(body)}</p>
<p class="actions"><a class="button" href="mailto:${company.email}" data-track="email">${company.email}${icon('out')}</a>
<a class="more" href="${ui.cvUrl}" data-track="cv">${escape(ui.cv)}${icon('out')}</a></p>
<address>${company.name} ${company.founder}<br>${ui.address.map(escape).join(', ')}<br>${escape(ui.taxId)} ${company.taxId} · <a href="${company.github}">GitHub</a> · <a href="${ui.privacyUrl}">${escape(ui.privacy)}</a></address>`
}

export function page(copy, other, assets) {
  const { ui } = copy
  const all = steps(copy)
  const counterparts = steps(other)
  const sections = [
    intro(copy, all[1]),
    ...copy.services.map((entry, index) => service(entry, index, all[index + 2])),
    contact(copy),
  ].map((html, index) => step(all[index], counterparts[index].id, html))
  const layers = copy.services.map((entry) => `<li><a href="#${entry.id}">${escape(entry.title)}</a></li>`).join('')
  return `<!DOCTYPE html>
<html lang="${copy.lang}">
<head>
${head(copy, other, assets)}
</head>
<body>
<a class="skip" href="#content">${escape(ui.skip)}</a>
<header class="top">
<a class="brand" href="#${copy.intro.id}" aria-label="${escape(ui.home)}">${assets.logo}</a>
<nav aria-label="${escape(ui.menu)}">
<a href="#${copy.services[0].id}">${escape(ui.services)}</a>
<a class="wide" href="${ui.cvUrl}" data-track="cv">${escape(ui.founder)}${icon('out')}</a>
<a class="language" href="${other.path}" lang="${other.lang}" hreflang="${other.lang}" aria-label="${other.lang.toUpperCase()}: ${escape(ui.language)}" data-track="language">${other.lang.toUpperCase()}</a>
<a class="pill" href="#${copy.contact.id}">${escape(ui.contact)}${icon('down')}</a>
</nav>
</header>
<div class="stage">
<div class="drawing">
${model}
<nav class="layers" aria-label="${escape(ui.services)}"><ol>${layers}</ol></nav>
</div>
</div>
<main id="content" tabindex="-1">
${sections.join('\n')}
</main>
<footer class="bar">
<p class="readout" aria-hidden="true"><span class="beat"><span class="on"></span><span class="near"></span>${'<span></span>'.repeat(all.length - 2)}</span><span data-readout="name">${escape(label(all[0]))}</span></p>
<nav class="pager" aria-label="${escape(ui.steps)}">
<button type="button" data-pager="previous" data-label="${escape(ui.previous)}" aria-label="${escape(ui.previous)}" disabled>${icon('up')}</button>
<span data-readout="count" aria-hidden="true">01 / ${number(all.length)}</span>
<button type="button" data-pager="next" data-label="${escape(ui.next)}" aria-label="${escape(ui.next)}: ${escape(label(all[1]))}" value="${all[1].id}">${icon('down')}</button>
</nav>
<p class="unseen" role="status" data-readout="announce"></p>
</footer>
</body>
</html>
`
}

/** The privacy notice: a plain document with the analytics choice. */
export function privacy(notice, other, assets) {
  const url = company.origin + notice.path
  const paragraph = (item) => {
    if (Array.isArray(item)) return `<ul>${item.map((entry) => `<li>${prose(entry)}</li>`).join('')}</ul>`
    if (item !== 'choice') return `<p>${item.replace(/(?<=^|\s)([aiouwzAIOUWZ]) /g, '$1\u00a0')}</p>`
    const { choice } = notice
    const data = ['on', 'off', 'signalled', 'failed', 'enable', 'disable']
      .map((key) => `data-${key}="${escape(choice[key])}"`)
      .join(' ')
    return `<div class="choice" data-choice ${data}>
<p data-choice-state role="status"></p>
<button type="button" class="button" hidden></button>
<noscript><p>${escape(choice.noscript)}</p></noscript>
</div>`
  }
  const sections = notice.sections
    .map(([title, ...items], index) => {
      const id = 'section-' + (index + 1)
      return `<section aria-labelledby="${id}">
<h2 id="${id}">${escape(title)}</h2>
${items.map(paragraph).join('\n')}
</section>`
    })
    .join('\n')
  return `<!DOCTYPE html>
<html lang="${notice.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(notice.title)}</title>
<meta name="description" content="${escape(notice.description)}">
<meta name="theme-color" content="#f1f6f3">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="${notice.lang}" href="${url}">
<link rel="alternate" hreflang="${other.lang}" href="${company.origin}${other.path}">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="${assets.css}">
<script type="module" src="${assets.privacy}"></script>
</head>
<body class="plain notice">
<header>
<a class="brand" href="${notice.home}" aria-label="${escape(notice.homeLabel)}">${assets.logo}</a>
<a class="language" href="${other.path}" lang="${other.lang}" hreflang="${other.lang}">${escape(other.heading)}</a>
</header>
<main>
<h1>${escape(notice.heading)}</h1>
<p class="updated">${escape(notice.updated)}</p>
${sections}
<p class="home"><a href="${notice.home}">${escape(notice.back)}</a></p>
</main>
</body>
</html>
`
}

export function notFound(assets, versions) {
  const links = versions
    .map(
      ({ lang, path, ui }) =>
        `<p lang="${lang}"><strong>${escape(ui.notFound[0])}.</strong> <a href="${path}">${escape(ui.notFound[1])}</a></p>`,
    )
    .join('\n')
  return `<!DOCTYPE html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>404 — ${company.name}</title>
<meta name="robots" content="noindex">
<meta name="theme-color" content="#f1f6f3">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="${assets.css}">
</head>
<body class="plain">
<main>
<a class="brand" href="/" aria-label="${company.name}">${assets.logo}</a>
<h1>404</h1>
${links}
</main>
</body>
</html>
`
}

export function sitemap(versions) {
  const alternates = versions
    .map(({ lang, path }) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${company.origin}${path}"/>`)
    .join('')
  const fallback = `<xhtml:link rel="alternate" hreflang="x-default" href="${company.origin}/"/>`
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${versions.map(({ path }) => `<url><loc>${company.origin}${path}</loc>${alternates}${fallback}</url>`).join('\n')}
</urlset>
`
}
