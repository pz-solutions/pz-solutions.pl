// Renders the raster images in public/ from the brand files: the social preview and the legacy icons.
// Run it after changing the logo, the palette or the headline; the results are committed.
import { chromium } from 'playwright'
import { readFileSync, writeFileSync } from 'node:fs'
import pl from '../src/content/pl.mjs'
import en from '../src/content/en.mjs'
import { model } from '../src/model.mjs'

const read = (file) => readFileSync(file, 'utf8')
const font = (pkg, file) =>
  'data:font/woff2;base64,' + readFileSync(`node_modules/${pkg}/files/${file}`).toString('base64')
const outfit = ['latin', 'latin-ext']
  .map(
    (subset) =>
      `@font-face{font-family:Outfit;font-weight:100 900;src:url(${font('@fontsource-variable/outfit', `outfit-${subset}-wght-normal.woff2`)})${subset === 'latin' ? '' : ';unicode-range:U+0100-02BA'}}`,
  )
  .join('')
const mark = read('src/brand/mark.svg')
const logo = read('src/brand/logo.svg')

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
async function render(file, width, height, html, omitBackground = false) {
  const page = await browser.newPage({ viewport: { width, height } })
  await page.setContent(`<style>${outfit}*{margin:0;box-sizing:border-box}body{width:${width}px;height:${height}px;overflow:hidden}</style>${html}`)
  await page.evaluate(() => document.fonts.ready)
  const png = await page.screenshot({ omitBackground })
  await page.close()
  if (file) writeFileSync(file, png)
  return png
}

for (const copy of [pl, en])
  await render(
  `public/og-${copy.lang}.png`,
  1200,
  630,
  `<style>
body{display:grid;grid-template-columns:1fr 480px;align-items:center;padding:0 0 0 76px;color:#10332e;background:linear-gradient(90deg,#f1f6f3 50%,#d9ebe3);font-family:Outfit}
.logo svg{display:block;width:310px;height:auto}
h1{margin-top:58px;font-size:92px;font-weight:590;line-height:1.01;letter-spacing:-.05em}
h1 em{display:block;color:#007c70;font-style:normal}
p{margin-top:34px;font-size:27px;font-weight:450;color:#3d554e;letter-spacing:-.01em}
.model{width:520px;margin-left:-60px;overflow:visible}
</style>
<div><div class="logo">${logo}</div><h1>${copy.intro.title[0]} <em>${copy.intro.title[1]}</em></h1><p>${copy.services.map((service) => service.title).join(' · ')}</p></div>
${model}`,
)

const tile = (size) =>
  `<style>body{display:grid;place-items:center;background:#f1f6f3}svg{width:${size * 0.72}px;height:auto}</style>${mark}`
await render('public/apple-touch-icon.png', 180, 180, tile(180))

// A single 32 px PNG inside an ICO container, for browsers that still ask for /favicon.ico.
const small = await render(null, 32, 32, `<style>svg{width:32px;height:32px}</style>${mark}`, true)
const header = Buffer.alloc(22)
header.writeUInt16LE(1, 2) // type: icon
header.writeUInt16LE(1, 4) // one image
header.writeUInt8(32, 6) // width
header.writeUInt8(32, 7) // height
header.writeUInt16LE(1, 10) // colour planes
header.writeUInt16LE(32, 12) // bits per pixel
header.writeUInt32LE(small.length, 14)
header.writeUInt32LE(22, 18) // image data offset
writeFileSync('public/favicon.ico', Buffer.concat([header, small]))

await browser.close()
console.log('Wrote the social previews and icons to public/')
