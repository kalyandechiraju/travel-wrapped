// Build an antialiased land mask from Natural Earth's polygon shapefiles.
// Sample four horizontal scanlines per pixel with analytic coverage in X.
// The renderer reconstructs subpixel coastlines from the 50% contour.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const folder = process.argv[2]
const width = 16128,
  height = 8064,
  samples = 4
const map = Buffer.alloc(width * height)
function paint(layer, water) {
  const rows = Array.from({ length: height * samples }, () => [])
  const bytes = readFileSync(join(folder, 'ne_10m_' + layer + '.shp'))
  function edge(x, y, u, v) {
    if (y === v) return
    const slope = (u - x) / (v - y)
    for (
      let j = Math.max(0, Math.ceil(Math.min(y, v) - 0.5));
      j < Math.min(height * samples, Math.max(y, v) - 0.5);
      j++
    ) {
      rows[j].push(Math.max(0, Math.min(width, x + (j + 0.5 - y) * slope)))
    }
  }
  for (let pos = 100; pos < bytes.length;) {
    const start = pos + 8
    pos = start + bytes.readInt32BE(pos + 4) * 2
    if (bytes.readInt32LE(start) !== 5) throw Error('Expected a polygon layer')
    const parts = bytes.readInt32LE(start + 36),
      total = bytes.readInt32LE(start + 40)
    for (let r = 0; r < parts; r++) {
      const first = bytes.readInt32LE(start + 44 + 4 * r)
      const last = r + 1 < parts ? bytes.readInt32LE(start + 48 + 4 * r) : total
      let x, y
      for (let i = first; i < last; i++) {
        const n = start + 44 + parts * 4 + i * 16
        const u = ((bytes.readDoubleLE(n) + 180) * width) / 360
        const v = ((90 - bytes.readDoubleLE(n + 8)) * height * samples) / 180
        if (i > first) edge(x, y, u, v)
        x = u
        y = v
      }
    }
  }
  const accum = new Float32Array(width + 2)
  for (let j = 0; j < height; j++) {
    accum.fill(0)
    for (let sub = 0; sub < samples; sub++) {
      const xs = rows[j * samples + sub].sort((a, b) => a - b)
      if (xs.length % 2) throw Error('Unclosed polygon')
      for (let i = 0; i < xs.length; i++) {
        const x = xs[i],
          k = Math.floor(x),
          sign = i % 2 ? -1 : 1
        accum[k] += sign * (1 - x + k)
        accum[k + 1] += sign * (x - k)
      }
    }
    let v = 0
    for (let i = 0; i < width; i++) {
      v += accum[i]
      const c = Math.min(255, Math.max(0, Math.round((255 * v) / samples)))
      const k = j * width + i
      map[k] = water ? Math.min(map[k], 255 - c) : Math.max(map[k], c)
    }
  }
}
paint('land', false)
paint('minor_islands', false)
paint('lakes', true)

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
split('shore', map)
split('relief', readFileSync(join(folder, 'relief.raw')))
