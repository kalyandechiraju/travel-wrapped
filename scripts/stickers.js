import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdir, readFile, writeFile, rename, unlink } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { destinations, request } from '../public/art.js'
import { cityIndex, parse, key } from '../public/trips.js'

import { cache, cachedPng } from './art-cache.js'
const execute = promisify(execFile)

export async function generate(jobs, command, normalize, folder = cache) {
  let count = 0
  for (const { id, prompt, place } of jobs) {
    const temp = new URL(randomUUID() + '.tmp', folder)
    try {
      const { stdout } = await execute(command, [prompt], {
        encoding: 'buffer',
        timeout: 120000,
        maxBuffer: 15 * 1024 * 1024,
      })
      const png = await normalize(stdout)
      await mkdir(folder, { recursive: true })
      await writeFile(temp, png, { mode: 0o600 })
      await rename(temp, new URL(id + '.png', folder))
      count++
    } catch {
      await unlink(temp).catch(() => {})
      console.warn('Using Canvas for ' + place + ' because sticker generation failed.')
    }
  }
  return count
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const atlas = JSON.parse(await readFile(new URL('../public/assets/cities.json', import.meta.url)))
  const result = parse(await readFile(process.argv[2], 'utf8'), cityIndex(atlas))
  if (result.errors.length) throw Error(result.errors.join('\n'))
  const route = result.pairs.map(({ from, to, mode }) => ({
    from: key(from),
    to: key(to),
    mode,
    uncertain: [from, to].filter((city) => city.tie).map((city) => city.city),
  }))
  const unresolved = route.some((leg) => leg.uncertain.length)
  const jobs = []
  for (const city of unresolved ? [] : destinations(result.pairs)) {
    const file = new URL(city.id + '.png', cache)
    if (!(await cachedPng(file))) jobs.push({ ...request(city), file: fileURLToPath(file) })
  }
  console.log(JSON.stringify({ route, stickers: jobs }, null, 2))
  if (unresolved) process.exitCode = 1
}
