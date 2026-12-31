import test from 'node:test'
import assert from 'node:assert/strict'
import { artwork, destinations, request } from '../public/art.js'

const india = { id: 1269843, city: 'Hyderabad', cc: 'IN', admin: '40' }
const pakistan = { id: 1176734, city: 'Hyderabad', cc: 'PK', admin: '05' }
const tokyo = { id: 1850147 }
const legs = [india, tokyo, pakistan, india].map((to) => ({ from: { id: 42 }, to }))

test('request art once per destination ID, skipping built-in landmarks and origins', () => {
  assert.deepEqual(destinations(legs), [india, pakistan])
  assert.match(request(india).prompt, /Hyderabad, .*India/)
  assert.match(request(pakistan).prompt, /Hyderabad, .*Pakistan/)
})

test('personal photos take priority and failed local artwork leaves Canvas in charge', async (t) => {
  const photo = {}
  const photos = new Map([
    [india.id, photo],
    [tokyo.id, photo],
  ])
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    throw Error('offline')
  })
  const result = await artwork(legs, photos)
  assert.equal(fetch.mock.callCount(), 1)
  assert.equal(fetch.mock.calls[0].arguments[0], '/stickers/1176734.png')
  assert.deepEqual(result.missing, [request(pakistan)])
  assert.deepEqual(result.images, photos)
  assert.notEqual(result.images, photos)
})

test('unreadable cached images never block export', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('bad image'))
  const { images, missing } = await artwork(legs, new Map())
  assert.equal(images.size, 0)
  assert.deepEqual(
    missing.map((x) => x.id),
    [india.id, pakistan.id],
  )
})
