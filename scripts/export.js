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
    await page.waitForSelector('#export:enabled')
    console.log('Matched places:', await page.locator('#matched').textContent())
    const choices = await page.locator('#choices select').evaluateAll((selects) =>
      selects.map((s) => ({
        typed: s.dataset.typed,
        tie: s.dataset.tie === 'true',
        chosen: s.selectedOptions[0].text,
        alternatives: Array.from(s.options)
          .filter((o) => !o.selected)
          .map((o) => o.text),
      })),
    )
    checkChoices(choices, acceptDefaults)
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
