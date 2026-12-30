import test from 'node:test'
import assert from 'node:assert/strict'
import rows from '../public/assets/cities.json' with { type: 'json' }
import { cityIndex, locationName } from '../public/places.js'
import { parse } from '../public/trips.js'
import { stopsFrom, legsFrom, pick, move, remove, problem } from '../public/stops.js'

const find = cityIndex(rows)
const names = (text) => find.suggest(text).map((city) => city.city)
const locations = (text) => find.suggest(text).map(locationName)
const paste = (text) => stopsFrom(parse(text, find).pairs)

test('city prefixes beat obscure aliases, ignore case and accents, and deduplicate results', () => {
  assert.equal(names('BoSt')[0], 'Boston')
  assert.equal(names(' SAO PAU ')[0], 'São Paulo')
  assert.equal(names('bangalore')[0], 'Bengaluru')
  assert.deepEqual(names('  '), [])
  assert.deepEqual(names('unknowncityxyz'), [])
  const ids = find.suggest('par').map((c) => c.id)
  assert.equal(ids.length, new Set(ids).size)
  assert.equal(ids[0], 2988507)
})
test('namesakes show plain regions and can be narrowed before picking', () => {
  assert.deepEqual(locations('kochi'), ['Kerala, India', 'Kōchi, Japan'])
  assert.deepEqual(locations('Kochi, Jap'), ['Kōchi, Japan'])
  assert.deepEqual(locations('Boston').slice(0, 2), [
    'Massachusetts, United States',
    'England, United Kingdom',
  ])
  assert.ok(locations('Springfield').includes('Illinois, United States'))
  assert.equal(new Set(locations('Springfield')).size, locations('Springfield').length)
})
test('complete qualifiers match paste and same-country namesakes have distinct labels', () => {
  for (const text of [
    'Sydney, NSW',
    'Vancouver, BC',
    'Paris, US-TX',
    'London, UK',
    'San Francisco, CA, USA',
  ]) {
    assert.equal(find.suggest(text)[0].id, find(text)[0].id, text)
  }
  for (const text of ['Springfield', 'San José', 'San Francisco', 'Santa Cruz, Philippines']) {
    const labels = find.suggest(text).map((c) => c.city + ', ' + locationName(c))
    assert.equal(new Set(labels).size, labels.length, text)
  }
})
test('pasted namesakes have distinct local context without admin codes', () => {
  const city = paste('London > Santa Cruz, Philippines')[1]
  const choices = city.options.filter((c) => c.city === 'Santa Cruz').map(locationName)
  assert.equal(choices.length, 3)
  assert.equal(new Set(choices).size, 3)
  assert.ok(choices.every((choice) => choice.includes('km from')))
})
test('picks keep their IDs when moved, replaced and removed', () => {
  const [india, japan] = find.suggest('Kochi')
  const route = pick(pick([], india), japan)
  assert.deepEqual(
    legsFrom(route).map((l) => [l.from.cc, l.to.cc]),
    [['IN', 'JP']],
  )
  const changed = move(route, 0, 1)
  assert.deepEqual(
    legsFrom(changed).map((l) => [l.from.cc, l.to.cc]),
    [['JP', 'IN']],
  )
  assert.ok(problem(pick(changed, india, 0)))
  const one = remove(changed, 0)
  assert.equal(one[0].mode, null)
  assert.equal(one[0].options[0].id, india.id)
  assert.deepEqual(remove(one, 0), [])
})
test('paste keeps modes, returns, separate trips and unresolved choices', () => {
  const list = paste('Boston\nPortland\nBoston')
  assert.equal(list.length, 3)
  assert.equal(list[1].options[0].admin, 'ME')
  const csv = paste(
    'Date,From,To,Mode\n2025-01-01,Tokyo,Kyoto,train\n2025-02-02,London,Springfield,plane',
  )
  assert.equal(csv[3].options[0].tie, true)
  assert.deepEqual(
    legsFrom(csv).map((l) => [l.from.city, l.to.city, l.mode]),
    [
      ['Tokyo', 'Kyoto', 'train'],
      ['London', 'Springfield', 'plane'],
    ],
  )
  assert.ok(problem(remove(csv, 0)))
  assert.equal(legsFrom(move(csv, 0, 1))[0].mode, 'train')
})
