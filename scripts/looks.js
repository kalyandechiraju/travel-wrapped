import { chromium } from 'playwright-core'
import { writeFile } from 'node:fs/promises'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage', '--num-raster-threads=2'],
})
try {
  const page = await browser.newPage()
  page.on('console', (m) => console.log(m.text()))
  page.on('response', (r) => {
    if (!r.ok()) console.log(r.status(), r.url())
  })
  await page.goto('http://127.0.0.1:' + (process.env.PORT || 4173) + '/fonts.css')
  await page.setContent('<link rel="stylesheet" href="/fonts.css">')
  await page.evaluate(async () => {
    window.paint = await (await import('/looks.js')).looks()
  })
  for (const style of ['airmail', 'midnight', 'daylight']) {
    const url = await page.evaluate((style) => window.paint(style), style)
    await writeFile('output/looks/' + style + '.jpg', Buffer.from(url.split(',')[1], 'base64'))
  }
} finally {
  await browser.close()
}
