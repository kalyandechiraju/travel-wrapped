import { readFile, mkdir, access } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { withEditor, edit, save } from './browser.js'

const [input, file, title = 'My travels', mute] = process.argv.slice(2)
if (!input || !file || !file.endsWith('.mp4'))
  throw Error('Usage: npm run export -- trips.txt film.mp4 "Film title" [--silent]')
const path = resolve(file)
if (
  await access(path).then(
    () => true,
    () => false,
  )
)
  throw Error('Choose a new path. File already exists.')
const trips = await readFile(input, 'utf8')
await mkdir(dirname(path), { recursive: true })
await withEditor(async (page) => {
  await edit(page, trips, title)
  if (mute === '--silent') await page.locator('#sound').uncheck()
  for (const match of await page.locator('#choices select').all())
    console.warn('Using default:', await match.locator('option:checked').textContent())
  await save(page, path)
  console.log('Saved', path)
})
