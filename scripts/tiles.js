import { writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
const folder = process.argv[2]
const width = 16128,
  height = 8064
// Overlap adjacent plates so even the lower mip levels interpolate cleanly.
// Wrap at the antimeridian, duplicate the end rows at the poles.
function split(name, source) {
  if (source.length !== width * height) throw Error('Unexpected layer size')
  const tile = Buffer.alloc(8192 * 4096)
  for (let n = 0; n < 4; n++) {
    const left = ((n % 2) * width) / 2 - 64
    const top = (Math.floor(n / 2) * height) / 2 - 32
    for (let y = 0; y < 4096; y++) {
      const row = Math.min(height - 1, Math.max(0, top + y)) * width
      const start = (left + width) % width
      const count = Math.min(width - start, 8192)
      source.copy(tile, y * 8192, row + start, row + start + count)
      source.copy(tile, y * 8192 + count, row, row + 8192 - count)
    }
    writeFileSync(join(folder, name + n + '.raw'), tile)
  }
}
for (const name of process.argv.slice(3)) {
  split(name, readFileSync(join(folder, name + '.raw')))
}
