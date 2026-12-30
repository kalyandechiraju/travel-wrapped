import { chromium } from 'playwright-core'
import { writeFile } from 'node:fs/promises'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage', '--num-raster-threads=2'],
})
try {
  const page = await browser.newPage()
  page.on('pageerror', console.error)
  page.on('response', (r) => {
    if (!r.ok()) console.log(r.status(), r.url())
  })
  await page.goto('http://127.0.0.1:' + (process.env.PORT || 4173))
  await page.waitForSelector('#export:enabled')
  const frames = await page.evaluate(async () => {
    const { plan, draw } = await (await import('/main.js')).getFilm()
    const canvas = document.createElement('canvas')
    canvas.width = 540
    canvas.height = 960
    const c = canvas.getContext('2d')
    window.proof = async (i) => {
      await draw(c, i)
      return canvas.toDataURL('image/jpeg', 0.93).split(',')[1]
    }
    return [
      0,
      ...plan.legs.flatMap((l) => [l.start + Math.floor(l.travel * 0.46), l.arrival + 3]),
      plan.recap + 32,
      plan.frames - 1,
    ]
  })
  console.log(frames)
  for (const n of frames) {
    await writeFile(
      process.env.TMPDIR + '/p' + n + '.jpg',
      Buffer.from(await page.evaluate((n) => window.proof(n), n), 'base64'),
    )
  }
} finally {
  await browser.close()
}
