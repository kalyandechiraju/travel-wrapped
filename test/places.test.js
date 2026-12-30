import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cityIndex, parse, selectPlace } from '../public/trips.js'
import { subdivisions } from '../public/regions.js'
import { displayName } from '../public/film.js'
import { choiceMessage } from '../scripts/options.js'
const find = cityIndex(JSON.parse(readFileSync('public/assets/cities.json')))
function plan(text) {
  const result = parse(text, find)
  assert.deepEqual(result.errors, [], text)
  return result.plan
}
test('traveller spellings match the expected countries and Indian states', () => {
  const expected = readFileSync('test/destinations.txt', 'utf8').trim().split('\n')
  const names = new Set()
  for (const row of expected) {
    const [region, ...rest] = row.split(' ')
    const [cc, admin] = region.split('-')
    const state = subdivisions.find((s) => s.key === region)?.name
    if (cc === 'IN') assert.ok(state, region)
    for (const name of rest.join(' ').split('|')) {
      assert.ok(!names.has(name), name)
      names.add(name)
      const origin = name === 'Seoul' ? 'Tokyo' : 'Seoul'
      const place = find(name)[0]
      assert.equal(place.cc, cc, name)
      if (admin) assert.equal(place.admin, admin, name)
      if (state) assert.equal(find(name + ', ' + state + ', ' + cc)[0].id, place.id, name)
      assert.equal(find(name + ', ' + cc)[0].id, place.id, name)
      const matched = plan(origin + ' > ' + name).legs[0].to
      assert.equal(matched.cc, cc, name)
      if (admin) assert.equal(matched.admin, admin, name)
    }
  }
  assert.ok(names.size >= 1106)
})

test('reported names use the intended town or landmark, even with local namesakes', () => {
  for (const [name, id] of Object.entries({
    Baroda: 1253573,
    Bijapur: 1275701,
    Bharatpur: 1276128,
    Bir: 1275536,
    Kufri: 1265784,
    Odessa: 698740,
    'Santa Fe': 5490263,
    Hanover: 2910831,
    'Park City': 5779451,
    Rameshwaram: 1258698,
    'McLeod Ganj': 1264627,
    'Navi Mumbai': 6619347,
    'Nubra Valley': 1261148,
    Ranthambore: 10171600,
    Nantucket: 4944903,
    'Lake Louise': 6048483,
  }))
    assert.equal(find(name)[0].id, id, name)
})
test('the film keeps entered names and the review keeps the matched places', () => {
  const p = plan('goa, India > COLOGNE > Bruges > Bali > Santorini > Mecca > new york, ny, usa')
  assert.deepEqual(p.cities.map(displayName), [
    'Goa',
    'Cologne',
    'Bruges',
    'Bali',
    'Santorini',
    'Mecca',
    'New York',
  ])
  assert.deepEqual(
    p.cities.map((c) => c.city),
    ['Panjim', 'Köln', 'Brugge', 'Denpasar', 'Firá', 'Makkah', 'New York City'],
  )
  const { pairs } = parse('Mumbai > Goa > Cebu', find)
  const chosen = pairs[0].options[1].find((c) => c.cc === 'PH')
  const corrected = plan(selectPlace(pairs, 0, 1, chosen))
  assert.equal(corrected.legs[0].to.cc, 'PH')
  assert.equal(displayName(corrected.legs[1].from), 'Goa')
})
test('states, territories, provinces and optional countries narrow matches', () => {
  for (const [text, code] of Object.entries({
    'Austin, Texas': 'US-TX',
    'Los Angeles, California': 'US-CA',
    'Portland, Maine': 'US-ME',
    'Toronto, Ontario': 'CA-08',
    'Toronto, ON': 'CA-08',
    'San Francisco, CA, USA': 'US-CA',
    'Vancouver, BC, Canada': 'CA-02',
    'Montreal, Québec': 'CA-10',
    'Ottawa, CA-ON': 'CA-08',
    'Perth, WA, Australia': 'AU-08',
    'Sydney, NSW': 'AU-02',
    'Melbourne, Victoria': 'AU-07',
    'Adelaide, South Australia, AU': 'AU-05',
    'Delhi, Delhi': 'IN-07',
    'Manali, Tamil Nadu': 'IN-25',
    'Bangalore, Karnataka, India': 'IN-19',
    'Manali, Himachal Pradesh': 'IN-11',
    'Hyderabad, Telangana': 'IN-40',
    'Paris (France)': 'FR-11',
  })) {
    const c = find(text)[0]
    assert.equal(c.cc + '-' + c.admin, code, text)
  }
  assert.equal(plan('San Francisco, CA, USA\nToronto, ON, Canada').countries, 2)
  for (const text of ['Toronto, Ontario, USA', 'Austin, Maine', 'Sydney, Queensland, Australia'])
    assert.throws(() => find(text))
})
test('regional context can beat a default, but never overrides qualifiers', () => {
  for (const [text, code] of [
    ['Osaka > Nara', 'JP-28'],
    ['Madrid > Toledo', 'ES-54'],
    ['Detroit > Toledo', 'US-OH'],
    ['Boston > Portland', 'US-ME'],
    ['Seattle > Portland', 'US-OR'],
    ['Boston > Portland, Oregon', 'US-OR'],
    ['Vancouver > Victoria', 'CA-02'],
    ['Delhi > Manali', 'IN-11'],
    ['Kolkata > Digha', 'IN-28'],
    ['Bali > Kuta', 'ID-02'],
    ['Lisbon > Fatima', 'PT-18'],
    ['Amman > Bethlehem', 'PS-WE'],
  ]) {
    const c = plan(text).legs[0].to
    assert.equal(c.cc + '-' + c.admin, code, text)
  }
  for (const text of [
    'Boston > Portland > Bangor',
    'Boston\nPortland\nBangor',
    'Boston > Portland\nPortland > Bangor',
  ]) {
    const p = plan(text)
    assert.equal(p.legs[0].to.admin, 'ME')
    assert.equal(p.legs[1].from.id, p.legs[0].to.id)
  }
})
test('dates can precede a route or follow the CSV fields', () => {
  for (const text of [
    '4 March 2025 Paris (France) > Rome',
    '04.03.2025: Paris > Rome',
    'From,To,Date\nParis,Rome,04.03.2025',
    'From,To,Mode,Date\n"Paris, France",Rome,train,"4 March 2025"',
    'Paris,Rome,2025-03-04',
  ]) {
    const p = plan(text)
    assert.deepEqual(
      p.cities.map((c) => c.cc),
      ['FR', 'IT'],
    )
    if (text.includes('train')) assert.equal(p.legs[0].mode, 'train')
  }
})
test('CLI choices include the input, selection and all alternatives', () => {
  assert.equal(
    choiceMessage({
      typed: 'Toledo',
      chosen: 'Toledo, US-OH',
      alternatives: ['Toledo, ES-54', 'Toledo, PH-07'],
    }),
    '“Toledo” → Toledo, US-OH. Alternatives: Toledo, ES-54 / Toledo, PH-07',
  )
})

test('each curated name still maps to the selected GeoNames record after an index rebuild', () => {
  const rows = readFileSync('scripts/destinations.tsv', 'utf8').trim().split('\n').slice(1)
  for (const row of rows) {
    const [cc, id, name] = row.split('\t')
    const city = find(name)[0]
    assert.equal(city.cc, cc, name)
    assert.equal(city.id, Number(id), name)
  }
})

test('major names survive both directions, longer routes and round trips', () => {
  for (const [left, right, a, b] of [
    ['London', 'Boston', 'GB-ENG', 'US-MA'],
    ['London', 'Toronto', 'GB-ENG', 'CA-08'],
    ['New York', 'Rome', 'US-NY', 'IT-07'],
    ['Paris', 'Dallas', 'FR-11', 'US-TX'],
    ['San Francisco', 'Dublin', 'US-CA', 'IE-L'],
    ['Delhi', 'Srinagar', 'IN-07', 'IN-12'],
    ['Kolkata', 'Bali', 'IN-28', 'ID-02'],
    ['Boston', 'Manchester', 'US-MA', 'GB-ENG'],
  ]) {
    for (const [text, expected] of [
      [left + ' > ' + right, [a, b]],
      [right + ' > ' + left, [b, a]],
      [left + ' ↔ ' + right, [a, b, a]],
      ['Seoul > ' + left + ' > ' + right + ' > Tokyo', ['KR-11', a, b, 'JP-40']],
    ]) {
      const legs = plan(text).legs
      const stops = [legs[0].from, ...legs.map((leg) => leg.to)]
      assert.deepEqual(
        stops.map((c) => c.cc + '-' + c.admin),
        expected,
        text,
      )
      assert.ok(!stops.some((c) => c.tie), text)
    }
  }
})

test('every ordered pair of major destinations preserves both IDs except four local journeys', () => {
  const cities = new Map()
  for (const row of readFileSync('test/major-cities.txt', 'utf8').trim().split('\n')) {
    for (const name of row.slice(3).split('|')) {
      const city = find(name)[0]
      assert.equal(city.cc, row.slice(0, 2), name)
      cities.set(name, city)
    }
  }
  const changes = []
  let count = 0
  for (const [a, origin] of cities)
    for (const [b, destination] of cities) {
      if (a === b) continue
      const text = a + ' > ' + b
      const { from, to } = plan(text).legs[0]
      assert.ok(!from.tie && !to.tie, text)
      assert.ok(from.id === origin.id || to.id === destination.id, text)
      if (from.id !== origin.id || to.id !== destination.id) changes.push([text, from.id, to.id])
      count++
    }
  assert.ok(count >= 33306)
  assert.deepEqual(changes.sort(), [
    ['Boston > Portland', 4930956, 4975802],
    ['Detroit > Toledo', 4990729, 5174035],
    ['Portland > Boston', 4975802, 4930956],
    ['Toledo > Detroit', 5174035, 4990729],
  ])
})

test('only comparable names with unambiguous nearby evidence switch', () => {
  assert.equal(plan('Boston > Springfield').legs[0].to.admin, 'MA')
  assert.equal(plan('Boston > Springfield, Missouri').legs[0].to.admin, 'MO')
  assert.equal(plan('Boston, England > Portland').legs[0].to.admin, 'OR')
  assert.equal(plan('Boston > Portland [5746545]').legs[0].to.admin, 'OR')
  assert.equal(plan('Detroit > Toledo 🇪🇸').legs[0].to.cc, 'ES')
  for (const text of [
    'London > Springfield',
    'London > Springfield, USA',
    'Boston > Portland > Seattle',
    'Detroit > Toledo > Madrid',
  ]) {
    assert.equal(plan(text).legs[0].to.tie, true, text)
  }
  assert.ok(!plan('London > Springfield, Illinois').legs[0].to.tie)
  const { pairs } = parse('Boston > Portland > Bangor', find)
  assert.equal(pairs[0].to.admin, 'ME')
  assert.equal(pairs[1].to.tie, true)
  assert.equal(plan(selectPlace(pairs, 1, 1, find('Bangor, Maine')[0])).legs[1].to.admin, 'ME')
})

test('mutual guesses cannot switch both ends, even inside a longer chain', () => {
  const lookup = cityIndex([
    ['West', 'US', 'CA', 33, -117, 1, '', { peers: [2] }],
    ['West', 'US', 'MA', 42, -71, 2, ''],
    ['East', 'US', 'MA', 42, -72, 3, '', { peers: [4] }],
    ['East', 'US', 'CA', 33, -118, 4, ''],
    ['Far', 'US', 'TX', 30, -98, 5, ''],
  ])
  for (const text of ['West > East', 'East > West', 'Far > West > East > Far']) {
    const { pairs } = parse(text, lookup)
    const leg = pairs.find((p) => !p.raw.includes('Far'))
    assert.deepEqual([leg.from.id, leg.to.id].sort(), [1, 3])
    assert.ok(leg.from.tie && leg.to.tie)
  }
})

test('the demo retains the same seven GeoNames records and timing', () => {
  const p = plan(readFileSync('sample.txt', 'utf8'))
  assert.deepEqual(
    p.cities.map((c) => c.id),
    [1835848, 1850147, 1880252, 292223, 360630, 2988507, 2643743],
  )
  assert.ok(!p.cities.some((c) => c.tie))
  assert.equal(p.frames, 789)
})
