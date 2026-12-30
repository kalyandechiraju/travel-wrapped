import assert from 'node:assert/strict'
import { withEditor, edit, save } from './browser.js'

const [output, photo] = process.argv.slice(2)
await withEditor(async (page) => {
  const e = (selector) => page.locator(selector)
  const ready = () => page.waitForSelector('#export:enabled')
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 390, height: 844 })
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= 390))
  await page.setViewportSize({ width: 1440, height: 960 })
  assert.equal(await e('#credit').isChecked(), true)
  assert.match(await e('#matched').textContent(), /Tokyo, Japan/)
  await e('#play').click()
  await page.waitForFunction(() => Number(document.querySelector('#seek').value) > 5)
  await e('#play').click()
  await e('#seek').press('End')
  assert.equal(await e('#seek').inputValue(), '788')
  await e('#export').click()
  await page.waitForFunction(() => document.querySelector('#progress').value > 0)
  await e('#export').click()
  await page.waitForSelector('#export:has-text("Export MP4")')
  assert.match(await e('#status').textContent(), /cancelled/)
  console.log('Phone width, play, pause, seek and cancellation passed')
  for (const text of ['', 'Tokyo > MissingCityXYZ', 'Tokyo >', 'Seoul > Tokyo\n'.repeat(1000)]) {
    await e('#trip').fill(text)
    await page.waitForSelector('#errors:not(:empty)')
    assert.ok(await e('#export').isDisabled())
    console.log('Blocked', await e('#errors').textContent())
  }
  await e('#trip').fill('Mumbai > Goa')
  await ready()
  assert.equal(await e('#title').inputValue(), '')
  assert.equal(await e('#credit').isChecked(), false)
  await e('#review').evaluate((el) => (el.open = false))
  assert.ok(await e('#matched').isVisible())
  assert.match(await e('#matched').textContent(), /Mumbai, India · Panjim, India/)
  assert.equal(
    await page.evaluate(async () => (await (await import('/main.js')).getFilm()).plan.title),
    'My travels',
  )
  assert.match(await e('#choices').textContent(), /Auto-selected for “Goa”/)
  await edit(page, 'Boston > Portland > Bangor', 'New England')
  assert.match(
    await e('#choices select[data-typed="Portland"] option:checked').first().textContent(),
    /US-ME/,
  )
  await page.setViewportSize({ width: 390, height: 844 })
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= 390))
  await page.setViewportSize({ width: 1440, height: 960 })
  await e('#demo').click()
  await ready()
  assert.equal(await e('#credit').isChecked(), true)
  await e('#credit').uncheck()
  await ready()
  assert.equal(
    await page.evaluate(async () => (await (await import('/main.js')).getFilm()).plan.credit),
    false,
  )
  await edit(page, 'Paris > London', 'City choice')
  assert.equal(await e('#title').inputValue(), 'City choice')
  await e('#choices select').first().selectOption({ label: 'Paris, US-TX · 4717560' })
  await ready()
  assert.match(await e('#trip').inputValue(), /4717560/)
  assert.ok((await e('#choices select').count()) >= 1)
  await edit(page, 'Tokyo > Seoul\n'.repeat(60), 'Sixty trips')
  assert.match(await e('#summary').textContent(), /60 legs/)
  await e('#seek').press('End')
  console.log('Ambiguity handling and 60-leg preview passed')
  await edit(page, '1. 2026-09-02: Suva to Apia (ferry)', 'Across the Pacific')
  await e('#style').selectOption('paper')
  await ready()
  if (!(await e('#review').evaluate((el) => el.open))) await e('#summary').click()
  if (photo) {
    const file = e('input[type=file]').first()
    await file.setInputFiles(photo)
    await e('.photo:has-text("Remove")').click()
    await e('.photo:has-text("Add")').waitFor()
    await file.setInputFiles(photo)
    await e('.photo:has-text("Remove")').waitFor()
    await ready()
    console.log('Local sticker photo added, removed and added again')
  }
  await e('#sound').uncheck()
  if (output) await save(page, output)
  assert.deepEqual(errors, [])
  console.log('Browser checks passed')
}, process.env.TEST_PORT)
