// Contact sheet and README strip for the 30 fps example. Decode the actual
// H.264 frames so the gallery includes exactly the same colour and typography.
import { execFileSync } from 'node:child_process'
import { readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { chromium } from 'playwright-core'
import { productName } from '../public/brand.js'

const [input = 'output/sample.mp4', output = 'output', preview = 'docs/preview.jpg'] =
  process.argv.slice(2)
const shots = [0, 14, 44, 135, 183, 251, 312, 421, 499, 537, 626, 758]
const banner = [24, 251, 537, 758]
const keys = [0, 24, 251, 312, 537, 758]
const selected = [...new Set([...shots, ...banner, ...keys])].sort((a, b) => a - b)
const folder = await mkdtemp(join(tmpdir(), 'travel-wrapped-gallery-'))
const data = async (path) => (await readFile(path)).toString('base64')
let browser
try {
  await mkdir(output, { recursive: true })
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-threads',
    '2',
    '-i',
    input,
    '-filter_threads',
    '1',
    '-vf',
    'select=' + selected.map((n) => 'eq(n\\,' + n + ')').join('+'),
    '-fps_mode',
    'vfr',
    '-threads',
    '1',
    '-q:v',
    '2',
    join(folder, '%d.jpg'),
  ])
  const images = {}
  for (const [i, n] of selected.entries()) {
    const path = join(folder, i + 1 + '.jpg')
    images[n] = await data(path)
    if (keys.includes(n))
      await writeFile(join(output, 'key-0' + (keys.indexOf(n) + 1) + '.jpg'), await readFile(path))
  }
  browser = await chromium.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    args: ['--disable-background-networking', '--disable-dev-shm-usage', '--num-raster-threads=2'],
  })
  const page = await browser.newPage()
  const font = await data('node_modules/@fontsource/barlow/files/barlow-latin-700-normal.woff2')
  const result = await page.evaluate(
    async ({ font, productName, images, shots, banner }) => {
      const face = new FontFace('Barlow', 'url(data:font/woff2;base64,' + font + ')')
      document.fonts.add(await face.load())
      const img = {}
      for (const [n, src] of Object.entries(images)) {
        const i = new Image()
        i.src = 'data:image/jpeg;base64,' + src
        await i.decode()
        img[n] = i
      }
      function create(w, h) {
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const c = canvas.getContext('2d', { alpha: false })
        c.imageSmoothingQuality = 'high'
        c.fillStyle = '#0f121c'
        c.fillRect(0, 0, w, h)
        return c
      }
      const jpg = (c, q) => c.canvas.toDataURL('image/jpeg', q).split(',')[1]
      const strip = create(1449, 640)
      banner.forEach((n, i) => strip.drawImage(img[n], i * 363, 0, 360, 640))
      const sheet = create(1500, 3706)
      function text(value, x, y, size, color, align = 'left') {
        sheet.fillStyle = color
        sheet.font = size + 'px Barlow'
        sheet.textAlign = align
        sheet.fillText(value, x, y)
      }
      text(productName, 28, 72, 53, '#fff6dd')
      text('26.3 s   /   30 fps', 1472, 69, 34, '#ffbe49', 'right')
      for (const [i, n] of shots.entries()) {
        const x = 30 + 486 * (i % 3),
          y = 109 + 896 * Math.floor(i / 3)
        sheet.drawImage(img[n], x, y, 468, 832)
        text(String(i + 1).padStart(2, '0'), x + 4, y + 871, 30, '#ffbe49')
        text((n / 30).toFixed(2) + ' s', x + 464, y + 871, 32, '#fff6dd', 'right')
      }
      return [jpg(sheet, 0.929), jpg(strip, 0.93)]
    },
    { font, productName, images, shots, banner },
  )
  await writeFile(join(output, 'contact-sheet.jpg'), Buffer.from(result[0], 'base64'))
  await writeFile(preview, Buffer.from(result[1], 'base64'))
} finally {
  await browser?.close()
  await rm(folder, { recursive: true, force: true })
}
