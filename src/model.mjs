// The exploded isometric model: four plates that the page moves apart while scrolling.
// Drawn in a flat plane and projected with one matrix, so every plate shares the same geometry.
const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('')
const gradient = (id, colors) =>
  `<linearGradient id="${id}">${colors
    .split(' ')
    .map((color, i, all) => `<stop offset="${i / (all.length - 1)}" stop-color="#${color}"/>`)
    .join('')}</linearGradient>`
const isometric = 'matrix(.866 .46 -.866 .46 0 0)'
const square = (size, radius, fill, stroke = '#fff', width = 1) =>
  `<rect x="${-size / 2}" y="${-size / 2}" width="${size}" height="${size}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`

/** A plate with `depth` stacked slices for its side and `artwork` drawn on its top face. */
const plate = ({ size, radius, depth, side, top, artwork = '', opacity = 1 }) =>
  `<g opacity="${opacity}">${repeat(
    depth,
    (i) =>
      `<g transform="translate(0 ${depth - i}) ${isometric}">${square(size, radius, `url(#${side})`, i === 0 ? '#bcddd7' : `url(#${side})`, 2)}</g>`,
  )}<g transform="${isometric}">${square(size, radius, `url(#${top})`, '#fff', 1.8)}${artwork}</g></g>`

const screws = repeat(
  4,
  (i) =>
    `<g transform="rotate(${i * 90}) translate(111 111)"><circle r="9" fill="#ecfdf7" stroke="#fff"/><circle r="6.3" fill="url(#pin)"/><circle r="3" fill="#568278"/></g>`,
)
const traces = repeat(
  4,
  (side) =>
    `<g transform="rotate(${side * 90})" stroke="#00a381" fill="none">${repeat(
      11,
      (i) =>
        `<path d="M${i * 9 - 47} -42v-15l${i * 5 - 22} -20v-${13 + (i % 4) * 8}"/><circle cx="${i * 14 - 69}" cy="-${90 + (i % 4) * 8}" r="2" fill="#53b9af"/>`,
    )}</g>`,
)
const grid = repeat(
  21,
  (i) =>
    `<path d="M${i * 10 - 100} -100v200M-100 ${i * 10 - 100}h200" fill="none" stroke="#90e9d9" stroke-width=".58"/>`,
)
const pins = repeat(
  4,
  (side) =>
    `<g transform="rotate(${90 * side})">${repeat(16, (i) => `<rect x="${i * 5 - 38}" y="-57" width="2.5" height="9" rx="1" fill="#7dceba"/>`)}</g>`,
)
const processor = `<g transform="translate(0 -14)">${plate({
  size: 107,
  radius: 9,
  depth: 13,
  side: 'dark',
  top: 'chip',
  artwork:
    square(98, 7, 'none', '#9df4e0') +
    pins +
    '<path d="M-39 -33h39v13h-39zM-39 -10h56v13h-56zM-39 13h78v13h-78z" fill="#e8fcf6"/>',
})}</g>`
const pipeline =
  square(250, 14, 'none', '#defbf1', 1.8) +
  '<path d="M-89 66V-48Q-89 -65 -72 -65H32Q48 -65 48 -49V52Q48 68 64 68H97" fill="none" stroke="#00917c" stroke-width="8"/>' +
  [
    [-89, 66],
    [-89, -13],
    [-22, -65],
    [48, 0],
    [97, 68],
  ]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="14" fill="#009a8a" stroke="#fff" stroke-width="5"/>`)
    .join('')
const servers = repeat(4, (column) =>
  repeat(
    4,
    (row) =>
      `<g transform="translate(${(column - 1.5) * 43} ${(row - 1.5) * 43})">${square(38, 4, '#195e54', '#81f0e9')}</g>`,
  ),
)
// The three bars of the logo, turned so that they lean on the projected lid as they do in the mark.
const emblem =
  '<g transform="rotate(-52) scale(1.5) translate(-48 -50)" fill="none" stroke="#fff" stroke-width="20.5" stroke-linecap="round"><path d="M24.65 35l-9.3 30M58.23 17l-20.46 66M82.51 29l-13.02 42"/></g>'
const guides = repeat(
  4,
  (i) =>
    `<g transform="translate(${[192, -192, 0, 0][i]} ${[0, 0, 102, -102][i]})"><path d="M0 -234V187" stroke="#00a690" stroke-width="1.3" stroke-dasharray="4 5"/><circle cy="-234" r="3" fill="#00af9c"/></g>`,
)

export const model = `<svg viewBox="-305 -330 610 660" class="model" aria-hidden="true" focusable="false">
<defs>
${gradient('shell', '76a69d eafdfa bce3db 97c7bf 508d81 bee3d8 e9fcf7')}
${gradient('surface', 'fcfffd e0f7f0 bcebe1 ffffff')}
${gradient('glass', 'c7f9e8 ffffff d6faef b0f6e8')}
${gradient('brand', '008a7a 12b092 009f83 007c70')}
${gradient('edge', '00574f 009c85 006b60 003c37 005b52 00917c')}
${gradient('pin', '538b82 ffffff bfe1d8 649389')}
${gradient('dark', '0b3a34 14645a 08302b 05221f')}
${gradient('chip', '0a5a50 128a76 3fc7a3')}
<filter id="soft" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="18"/></filter>
</defs>
<path d="M-305 0H305M0 -325V323M-300 -160L300 160M-300 160L300 -160" stroke="#7cbcad" opacity=".65" stroke-width=".75" stroke-dasharray="3 5"/>
<g transform="translate(0 185)" filter="url(#soft)" opacity=".34"><g transform="${isometric}">${square(264, 24, '#409380')}</g></g>
${guides}
<g class="layer" data-layer="base"><g transform="translate(0 141)">
${plate({ size: 274, radius: 22, depth: 22, side: 'shell', top: 'surface', artwork: grid + screws + square(195, 16, 'none', '#fff', 3) })}
${repeat(13, (i) => `<path d="M${-178 + i * 5} ${40 + i * 2.65}v9" stroke="#5b9386" stroke-width="2.4"/>`)}
<g transform="translate(0 -6)">${plate({ size: 190, radius: 12, depth: 6, side: 'dark', top: 'chip', artwork: servers })}</g>
</g></g>
<g class="layer" data-layer="flow"><g transform="translate(0 43)">
${plate({ size: 270, radius: 21, depth: 8, side: 'shell', top: 'glass', artwork: pipeline + screws, opacity: 0.92 })}
</g></g>
<g class="layer" data-layer="core"><g transform="translate(0 -56)">
${plate({ size: 270, radius: 21, depth: 9, side: 'shell', top: 'glass', artwork: traces + screws + square(250, 14, 'none', '#fff', 1.4), opacity: 0.9 })}${processor}
</g></g>
<g class="layer" data-layer="lid"><g transform="translate(0 -161)">
${plate({ size: 270, radius: 21, depth: 20, side: 'edge', top: 'brand', artwork: square(259, 17, 'none', '#8ff3db', 1.1) + emblem })}
${repeat(4, (i) => `<circle cx="${-130 + i * 9}" cy="${76 + i * 4.8}" r="1.9" fill="#c7f9dd"/>`)}
</g></g>
</svg>`
