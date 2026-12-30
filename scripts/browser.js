import { chromium } from 'playwright-core'
import { once } from 'node:events'

export async function withEditor(run, existingPort, { hasTouch = false, beforeLoad } = {}) {
  process.env.PORT = '0'
  const server = existingPort ? null : (await import('../server.js')).server
  if (server && !server.listening) await once(server, 'listening')
  const origin = 'http://127.0.0.1:' + (existingPort || server.address().port)
  let browser
  try {
    browser = await chromium.launch({
      ...(process.env.CHROME_PATH
        ? { executablePath: process.env.CHROME_PATH }
        : { channel: 'chrome' }),
      args: [
        '--enable-unsafe-swiftshader',
        '--disable-background-networking',
        '--disable-dev-shm-usage',
        '--renderer-process-limit=1',
        '--num-raster-threads=2',
      ],
    })
    const page = await browser.newPage({
      viewport: { width: 1440, height: 960 },
      acceptDownloads: true,
      hasTouch,
    })
    page.on('pageerror', console.error)
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.error(msg.text())
    })
    const unexpected = new Set()
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url())
      if (url.origin === origin) return route.continue()
      unexpected.add(url.origin)
      return route.abort()
    })
    if (beforeLoad) await beforeLoad(page, origin)
    else await page.goto(origin)
    await ready(page)
    await run(page)
    if (unexpected.size) throw Error('Unexpected origins: ' + [...unexpected].join(', '))
  } finally {
    await browser?.close()
    server?.close()
  }
}
async function ready(page) {
  await page.waitForFunction(
    () =>
      document.querySelector('#play:enabled') ||
      document.querySelector('#errors').textContent ||
      document.querySelector('#pasteError').textContent,
  )
  const problem =
    (await page.locator('#errors').textContent()) ||
    (await page.locator('#pasteError').textContent())
  if (problem) throw Error(problem)
}
export async function edit(page, trips, title) {
  await page.locator('#title').fill(title)
  await page.locator('#paste').click()
  await page.locator('#trip').fill(trips)
  await page.locator('#apply').click()
  await ready(page)
}
export async function save(page, path) {
  const button = page.locator('#export')
  const download = page.waitForEvent('download', { timeout: 0 })
  await button.click()
  let last = 0
  const progress = setInterval(async () => {
    const status = await page
      .locator('#status')
      .textContent()
      .catch(() => '')
    if (status && status !== last) console.log((last = status))
  }, 15000)
  try {
    const failure = page
      .locator('#status')
      .filter({ hasText: /failed|cancelled/i })
      .waitFor({ timeout: 0 })
      .then(async () => {
        throw Error(await page.locator('#status').textContent())
      })
    await (await Promise.race([download, failure])).saveAs(path)
  } finally {
    clearInterval(progress)
  }
}
