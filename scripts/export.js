import { generate } from './stickers.js'
import { readFile, mkdir, access } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { withEditor, edit, save } from './browser.js'
import { options, checkChoices } from './options.js'

async function run() {
  const { input, file, title, silent, credit, acceptDefaults } = options(process.argv.slice(2))
  const path = resolve(file)
  if (
    await access(path).then(
      () => true,
      (e) => {
        if (e.code !== 'ENOENT') throw e
        return false
      },
    )
  )
    throw Error('Choose a new path. File already exists.')
  const trips = await readFile(input, 'utf8')
  await mkdir(dirname(path), { recursive: true })
  await withEditor(async (page) => {
    await edit(page, trips, title)
    await page.locator('#sound').setChecked(!silent)
    await page.locator('#credit').setChecked(credit)
    console.log(
      'Matched places:',
      await page.evaluate(async () => (await import('/main.js')).matchedPlaces()),
    )
    const choices = await page.locator('#choices select').evaluateAll((selects) =>
      selects.map((s) => ({
        typed: s.dataset.typed,
        tie: s.dataset.tie === 'true',
        chosen: s.querySelector('[value="0"]').dataset.description,
        alternatives: Array.from(s.options)
          .filter((o) => Number(o.value) > 0)
          .map((o) => o.dataset.description),
      })),
    )
    checkChoices(choices, acceptDefaults)
    if (acceptDefaults) {
      const unresolved = page.locator('#choices select[data-tie]')
      while (await unresolved.count()) await unresolved.first().selectOption('0')
    }
    await page.waitForSelector('#export:enabled')
    const command = process.env.TRAVEL_STICKER_GENERATOR
    if (command) {
      const jobs = await page.evaluate(
        async () => (await (await import('/main.js')).getFilm()).missing,
      )
      const count = await generate(jobs, command, async (bytes) => {
        const png = await page.evaluate(async (base64) => {
          const { crop } = await import('/photos.js')
          const data = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
          const canvas = await crop(new Blob([data], { type: 'image/png' }))
          return canvas.toDataURL().split(',')[1]
        }, bytes.toString('base64'))
        return Buffer.from(png, 'base64')
      })
      if (count) {
        await page.evaluate(async () => (await import('/main.js')).refresh())
        await page.waitForSelector('#export:enabled')
      }
    }
    await save(page, path)
    console.log('Saved', path)
  })
}
try {
  await run()
} catch (e) {
  console.error('Export failed. ' + e.message.replace(/\s+/g, ' ').trim())
  process.exitCode = 1
}
