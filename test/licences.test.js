import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(path, 'utf8').replaceAll(/\s+/g, ' ').trim()
test('the original work and every locked dependency have their own licence and notices', () => {
  const lock = JSON.parse(readFileSync('package-lock.json')).packages
  assert.equal(JSON.parse(readFileSync('package.json')).license, 'MIT')
  assert.equal(lock[''].license, 'MIT')
  assert.match(read('LICENSE'), /Copyright \(c\) 2026 Kalyan Dechiraju/)
  assert.match(read('README.md'), /\[CREDITS\.md\]\(CREDITS\.md\)/)
  const credits = read('CREDITS.md')
  const notices = {
    '@fontsource/barlow': ['OFL-1.1', 'barlow.txt'],
    '@fontsource/barlow-condensed': ['OFL-1.1', 'barlow.txt'],
    'flag-icons': ['MIT', 'flag-icons.txt'],
    mediabunny: ['MPL-2.0', 'MPL-2.0.txt'],
    '@mediabunny/aac-encoder': ['MPL-2.0', 'MPL-2.0.txt'],
    '@types/dom-mediacapture-transform': ['MIT', 'dom-types.txt'],
    '@types/dom-webcodecs': ['MIT', 'dom-types.txt'],
    'playwright-core': ['Apache-2.0', 'Apache-2.0.txt'],
    prettier: ['MIT', 'prettier.txt'],
  }
  assert.equal(Object.keys(lock).length, Object.keys(notices).length + 1)
  for (const [name, [license, file]] of Object.entries(notices)) {
    const dir = 'node_modules/' + name
    assert.equal(lock[dir].license, license)
    assert.equal(read(dir + '/LICENSE'), read('docs/licenses/' + file), name)
    assert.ok(credits.includes(name) && credits.includes(file), name)
  }
  assert.equal(
    read('node_modules/playwright-core/NOTICE'),
    read('docs/licenses/playwright-NOTICE.txt'),
  )
  for (const [file, target] of [
    ['COPYING.LGPLv2.1', 'COPYING.LGPLv2.1'],
    ['LICENSE.md', 'FFmpeg.md'],
  ]) {
    assert.equal(
      read('node_modules/@mediabunny/aac-encoder/licenses/ffmpeg/' + file),
      read('docs/licenses/' + target),
    )
  }
  for (const source of [
    'Natural Earth',
    'NASA Earth Observatory',
    'GeoNames',
    'CC BY 4.0',
    'CC-BY-4.0.txt',
    'COPYING.LGPLv2.1',
  ])
    assert.ok(credits.includes(source), source)
  assert.doesNotMatch(credits, /WaveSpeed|FlightWrapped|reference video/i)
})
