import test from 'node:test'
import assert from 'node:assert/strict'
import { options, checkChoices } from '../scripts/options.js'
import { createServer } from 'node:net'
import { once } from 'node:events'
import { spawn } from 'node:child_process'

test('CLI separates flags from the optional title', () => {
  assert.deepEqual(options(['trips', 'film.mp4', '--silent']), {
    input: 'trips',
    file: 'film.mp4',
    title: 'My travels',
    silent: true,
    credit: false,
    acceptDefaults: false,
  })
  assert.deepEqual(options(['--credit', 'a', 'out.mp4', '--silent', 'A tour']), {
    input: 'a',
    file: 'out.mp4',
    title: 'A tour',
    silent: true,
    credit: true,
    acceptDefaults: false,
  })
  for (const flag of ['--silen', 'x'.repeat(33)])
    assert.throws(() => options(['a', 'b.mp4', flag]), /flag|32/)
})
test('busy port produces a concise diagnostic', async () => {
  const blocker = createServer().listen(0, '127.0.0.1')
  await once(blocker, 'listening')
  try {
    const child = spawn(process.execPath, ['server.js'], {
      env: { ...process.env, PORT: String(blocker.address().port) },
    })
    let message = ''
    child.stderr.on('data', (bytes) => (message += bytes))
    const [exit] = await once(child, 'close')
    assert.equal(exit, 1)
    assert.match(message.trim(), /^Port \d+ is busy\..+$/)
  } finally {
    blocker.close()
  }
})

test('the CLI reports ties before stopping unless explicitly accepted', () => {
  const tie = {
    typed: 'Springfield',
    chosen: 'Springfield, US-MO',
    alternatives: ['Springfield, US-MA'],
    tie: true,
  }
  const log = []
  const warn = (line) => log.push(line)
  assert.throws(() => checkChoices([tie, tie], false, warn), /country, state.*--accept-defaults/)
  assert.deepEqual(log, [
    'Close match. “Springfield” → Springfield, US-MO. Alternatives: Springfield, US-MA',
  ])
  const { acceptDefaults } = options(['a', 'b.mp4', '--accept-defaults'])
  checkChoices([tie], acceptDefaults, warn)
  assert.equal(log[0], log[1])
  checkChoices([{ ...tie, tie: false }], false, warn)
  assert.doesNotMatch(log[2], /Close match/)
})
