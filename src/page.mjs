import { company } from './company.mjs'
import { model } from './model.mjs'

const escape = (text) =>
  String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const number = (index) => String(index).padStart(2, '0')
const icon = (direction) =>
  `<svg class="icon icon-${direction}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2 12H21M13 4l8 8-8 8"/></svg>`
const steps = (copy) => [copy.intro, ...copy.services, copy.contact]

function structuredData(copy) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    '@id': company.origin + '/#company',
    name: company.name,
    url: company.origin + copy.path,
    description: copy.description,
    image: company.origin + '/og.png',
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
<meta property="og:locale" content="${copy.lang === 'pl' ? 'pl_PL' : 'en_GB'}">
<meta property="og:image" content="${company.origin}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${escape(copy.intro.title.join(' '))}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
${assets.preload.map((font) => `<link rel="preload" href="${font}" as="font" type="font/woff2" crossorigin>`).join('\n')}
<link rel="stylesheet" href="${assets.css}">
<script type="module" src="${assets.js}"></script>
<script type="application/ld+json">${structuredData(copy)}</script>`
}

const heading = (level, id, html) => `<h${level} id="${id}-title">${html}</h${level}>`

function intro(copy, next) {
  const { id, stage, eyebrow, title, body, action } = copy.intro
  return `<section class="step" id="${id}" data-stage="${escape(stage)}" aria-labelledby="${id}-title">
<p class="eyebrow">${escape(eyebrow)}</p>
${heading(1, id, `${escape(title[0])} <em>${escape(title[1])}</em>`)}
<p class="lead">${escape(body)}</p>
<p class="actions"><a class="button" href="#${next.id}">${escape(action)}${icon('down')}</a></p>
</section>`
}

function service(entry, index, next) {
  return `<section class="step" id="${entry.id}" data-stage="${escape(entry.stage)}" aria-labelledby="${entry.id}-title">
<p class="eyebrow">${escape(entry.stage)}</p>
${heading(2, entry.id, `<span class="count" aria-hidden="true">${number(index + 1)}</span> ${escape(entry.title)}`)}
<p class="lead">${escape(entry.body)}</p>
<p class="actions next"><a class="button" href="#${next.id}">${escape(next.stage)}${icon('down')}</a></p>
</section>`
}

function contact(copy) {
  const { id, stage, title, body } = copy.contact
  const { ui } = copy
  return `<section class="step" id="${id}" data-stage="${escape(stage)}" aria-labelledby="${id}-title">
${heading(2, id, `${escape(title[0])} <em>${escape(title[1])}</em>`)}
<p class="lead">${escape(body)}</p>
<p class="actions"><a class="button" href="mailto:${company.email}" data-track="email">${company.email}${icon('out')}</a>
<a class="more" href="${ui.cvUrl}" data-track="cv">${escape(ui.cv)}${icon('out')}</a></p>
<address>${company.name} ${company.founder}<br>${ui.address.map(escape).join(', ')}<br>${escape(ui.taxId)} ${company.taxId} · <a href="${company.github}">GitHub</a></address>
</section>`
}

export function page(copy, other, assets) {
  const { ui } = copy
  const all = steps(copy)
  const counterparts = steps(other)
  const sections = [
    intro(copy, all[1]),
    ...copy.services.map((entry, index) => service(entry, index, all[index + 2])),
    contact(copy),
  ].map((html, index) => html.replace('<section ', `<section data-alternate="${counterparts[index].id}" `))
  const layers = copy.services
    .map((entry) => `<li><a href="#${entry.id}">${escape(entry.label ?? entry.title)}</a></li>`)
    .join('')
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
<a class="pill" href="#${copy.contact.id}">${escape(ui.contact)}${icon('out')}</a>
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
<footer class="bar" hidden>
<p class="readout" aria-hidden="true"><span data-readout="index"></span><span class="beat">${'<span></span>'.repeat(all.length)}</span><span data-readout="stage"></span></p>
<nav class="pager" aria-label="${escape(ui.steps)}">
<button type="button" data-pager="previous" data-label="${escape(ui.previous)}">${icon('up')}</button>
<span data-readout="count" aria-hidden="true"></span>
<button type="button" data-pager="next" data-label="${escape(ui.next)}">${icon('down')}</button>
</nav>
</footer>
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
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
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
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${versions.map(({ path }) => `<url><loc>${company.origin}${path}</loc>${alternates}</url>`).join('\n')}
</urlset>
`
}
