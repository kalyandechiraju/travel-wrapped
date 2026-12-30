import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cityIndex, parse, canonical, limit, selectPlace } from '../public/trips.js'
import { demo, position, shot, pullback } from '../public/story.js'
import { arc, xyz, dot } from '../public/geo.js'
import { effects, perFrame } from '../public/sound.js'
import { i420 } from '../public/color.js'

const lookup = cityIndex(JSON.parse(readFileSync('public/assets/cities.json')))
function route(text) {
  const result = parse(text, lookup)
  assert.deepEqual(result.errors, [])
  return result.plan
}
test('demo file is the same itinerary as the example', () => {
  assert.equal(readFileSync('sample.txt', 'utf8').trim(), demo)
  const p = route(demo)
  assert.deepEqual(
    p.legs.map((l) => Math.round(l.km)),
    [1153, 5318, 5835, 2430, 3209, 344],
  )
  assert.deepEqual(
    [p.cities.length, p.countries, p.legs.length, Math.round(p.km), p.frames],
    [7, 7, 6, 18290, 789],
  )
  assert.equal(p.longest.to.city, 'Dubai')
  assert.deepEqual(
    p.legs.map((l) => l.arrival),
    [53, 180, 310, 420, 535, 623],
  )
})
test('the Pacific crossing takes the short arc across the date line', () => {
  const leg = route('Suva → Apia | boat').legs[0]
  assert.ok(leg.km > 1100 && leg.km < 1200)
  assert.ok(leg.point(0.5)[2] < -0.95)
})
test('a repeated city and a round trip do not inflate totals', () => {
  const p = route('Paris > Rome > Paris > Rome')
  assert.equal(p.cities.length, 2)
  assert.equal(p.countries, 2)
  assert.equal(p.legs.length, 3)
  assert.equal(p.legs[1].back, true)
  assert.ok(p.legs[2].travel < p.legs[0].travel)
})
test('explicit countries and regions resolve same-name places', () => {
  const p = route('Paris, FR > Paris, US-TX')
  assert.equal(p.countries, 2)
  const q = route('Springfield, US-MA > Springfield, US-IL')
  assert.equal(q.cities.length, 2)
  assert.equal(q.countries, 1)
  assert.deepEqual(
    q.cities.map((c) => c.admin),
    ['MA', 'IL'],
  )
  assert.ok(lookup('Springfield').length > 2)
  assert.equal(lookup('Paris [4717560]')[0].cc, 'US')
})
test('a single short hop has finite coordinates and a positive distance', () => {
  const p = route('Delhi > New Delhi | car')
  assert.equal(p.legs.length, 1)
  assert.ok(p.km > 3.7 && p.km < 3.8)
  assert.equal(p.longest, null)
})
test('polar, antipodal, very long and short routes stay on or above the sphere', () => {
  const antipodes = arc({ lat: 90, lon: 0 }, { lat: -90, lon: 0 })
  const legs = [
    antipodes,
    ...route('Longyearbyen → Tromso\nLondon > Sydney\nDelhi > New Delhi').legs,
  ]
  for (const leg of legs) {
    for (let i = 0; i <= 100; i++) {
      const v = leg.point(i / 100)
      assert.ok(Math.abs(1 - Math.hypot(...v)) < 1e-8)
      if (leg.height) assert.ok(Math.hypot(...position(leg, i / 100)) >= 1 - 1e-8)
    }
    assert.ok(dot(leg.point(1), xyz(leg.to)) > 0.99999999)
  }
})
test('vehicle stays on screen in every sample frame and on difficult first legs', () => {
  for (const text of [
    demo,
    'Longyearbyen → Tromso',
    'London > Sydney',
    'Suva > Apia | boat',
    'Paris > Paris, US-TX',
    'Tokyo > Osaka | train',
  ]) {
    const p = route(text)
    for (const l of p.legs)
      for (let f = l.start; f < l.arrival; f++) {
        const { cam, t } = shot(l, f)
        const { x, y, visible } = cam.project(position(l, t))
        assert.ok(
          visible && x > 110 && x < 970 && y > 250 && y < 1420,
          text + ' frame ' + f + ' at ' + x + ', ' + y,
        )
      }
    const cam = pullback(p, shot(p.legs.at(-1), p.recap).cam, 1)
    for (const city of p.cities) assert.ok(cam.project(xyz(city)).visible, city.city)
  }
})
test('bullets, dates, mode synonyms, CSV, tabs and arrows parse', () => {
  const text =
    '1. 2026-08-25: Seoul → Tokyo ✈️\n* Train: Tokyo to Kyoto\nFrom,To,Mode\nParis,London,train\nSF\tLos Angeles\tcar\nSuva - Apia (ferry)'
  const r = parse(text, lookup)
  assert.deepEqual(r.errors, [])
  assert.deepEqual(
    r.plan.legs.map((l) => l.mode),
    ['plane', 'train', 'train', 'car', 'boat'],
  )
  assert.equal(route(canonical(r.pairs)).km, r.plan.km)
  assert.equal(route('Bangalore to Dubai').cities[0].city, 'Bengaluru')
})
test('60 legs work and a 1,000-leg paste is rejected with guidance', () => {
  assert.equal(route('Rome > Paris\n'.repeat(limit)).legs.length, limit)
  assert.match(parse('Rome > Paris\n'.repeat(1000), lookup).errors[0], /Split/)
})
test('bad input cannot silently turn into a partial film', () => {
  for (const s of [
    '',
    '   ',
    '# nothing',
    'Tokyo > AtlantisXYZ',
    'Paris',
    'Tokyo >',
    'Paris > Paris',
    'Rome > Paris | rocket',
    'London>Paris\nParis>',
    'Rome > > Paris',
    'train: Rome > Paris | car',
    'Rome > Paris, ZZ',
  ]) {
    const r = parse(s, lookup)
    assert.ok(r.errors.length > 0 && !r.plan, s)
  }
})
test('studio swing I420 has the correct black, white and chroma planes', () => {
  assert.deepEqual([...i420(new Uint8Array(16), 2, 2)], [16, 16, 16, 16, 128, 128])
  assert.deepEqual([...i420(new Uint8Array(16).fill(255), 2, 2)], [235, 235, 235, 235, 128, 128])
})
test('every arrival has an impact and the audio stays in range', () => {
  const p = route(demo)
  const s = effects(p)
  assert.equal(s.length, p.frames * perFrame)
  assert.ok(s.every((v) => Math.abs(v) < 1))
  for (const l of p.legs)
    assert.ok(
      s.subarray(l.arrival * perFrame, (l.arrival + 1) * perFrame).some((v) => Math.abs(v) > 0.3),
    )
})

test('each connected takeoff inherits sunlight, camera pose and framing', () => {
  for (const text of [demo, 'Paris > Rome > Paris > Rome', 'Suva > Apia > Longyearbyen > Tromso']) {
    const legs = route(text).legs
    for (const [i, l] of legs.entries()) {
      const end = shot(l, l.end).cam
      const arrived = shot(l, l.arrival).cam
      assert.ok(dot(arrived.right, end.right) < 0.999)
      assert.ok(1 - shot(l, l.arrival - 1).t < 0.003)
      if (i + 1 === legs.length) continue
      const start = shot(legs[i + 1], l.end).cam
      for (const key of ['eye', 'up', 'forward', 'right', 'sun']) {
        for (const [j, value] of end[key].entries())
          assert.ok(Math.abs(value - start[key][j]) < 1e-8, key)
      }
      assert.equal(start.cy, end.cy)
    }
  }
})

test('human qualifiers, flags and CSV match real places', () => {
  for (const text of [
    'Paris, France > Rome',
    '12/03/2025 Paris > Rome',
    'from Paris to Rome',
    '2025-03-04,Paris,Rome',
    '🇫🇷 Paris → Rome 🇮🇹',
    'Date,From,To,Mode\n"2025-03-04","Paris, France","Rome, Italy","train"',
    'City\nParis, France\nRome, Italy',
  ]) {
    const p = route(text)
    assert.deepEqual(
      p.cities.map((c) => c.cc),
      ['FR', 'IT'],
      text,
    )
    if (text.includes('train')) assert.equal(p.legs[0].mode, 'train')
  }
  assert.deepEqual(
    route('Paris ↔ Rome').legs.map((l) => l.to.cc),
    ['IT', 'FR'],
  )
  assert.deepEqual(
    route('London, UK\nSan Francisco, CA\nWashington DC').cities.map((c) => c.id),
    [2643743, 5391959, 4140963],
  )
  assert.equal(route('London 🇨🇦 > Paris, France').cities[0].cc, 'CA')
  for (const bad of [
    '"Paris, Rome',
    'Rome > London 🇫🇷, UK',
    'Paris ↔ Rome > Madrid',
    'Paris > San Francisco, ZZ',
    'Rome\nRome > London',
    'Paris,,Rome',
  ]) {
    const result = parse(bad, lookup)
    assert.equal(result.plan, undefined, bad)
    assert.doesNotMatch(result.errors[0], /Try San Francisco\./)
  }
})
test('offline traveler names prefer expected cities and preserve explicit overrides', () => {
  const defaults = {
    Frankfurt: 2925533,
    Cologne: 2886242,
    Seville: 2510911,
    Marrakech: 2542997,
    Bruges: 2800931,
    Lucerne: 2659811,
    Mecca: 104515,
    Mysore: 1262321,
    Cochin: 1273874,
    Santorini: 252920,
    Zermatt: 2657928,
    'Quebec City': 6325494,
    Goa: 1260607,
    Queenstown: 6204696,
    'St. Petersburg': 498817,
    Bali: 1645528,
    Medina: 109223,
    Valencia: 2509954,
  }
  for (const [name, id] of Object.entries(defaults))
    assert.equal(route('Mumbai > ' + name).legs[0].to.id, id, name)
  assert.equal(lookup('Goa, PH')[0].id, 1712808)
  assert.equal(lookup('Valencia, VE')[0].id, 3625549)
  assert.equal(lookup('St. Petersburg, US-FL')[0].id, 4171563)
  assert.equal(lookup('Queenstown, ZA')[0].id, 963516)
})

test('city-state names and abbreviations still work in unquoted CSV', () => {
  assert.deepEqual(
    route('Tokyo,Singapore').cities.map((c) => c.cc),
    ['JP', 'SG'],
  )
  assert.deepEqual(
    route('from,to,mode\nSF,LA,car').cities.map((c) => c.city),
    ['San Francisco', 'Los Angeles'],
  )
  assert.deepEqual(
    route('Paris, 🇫🇷\nRome, 🇮🇹').cities.map((c) => c.cc),
    ['FR', 'IT'],
  )
})

test('resolving a namesake updates both sides of a connected stop', () => {
  for (const text of ['Rome > Paris > London', 'Rome\nParis\nLondon']) {
    const { pairs } = parse(text, lookup)
    const plan = route(selectPlace(pairs, 0, 1, lookup('Paris, US-TX')[0]))
    assert.equal(plan.legs[0].to.id, 4717560)
    assert.equal(plan.legs[0].to.id, plan.legs[1].from.id)
  }
})

test('the camera keeps north near vertical throughout the sample and frames all stops at the end', () => {
  const plan = route(demo)
  for (const leg of plan.legs) {
    for (let f = leg.start; f < leg.end; f++) {
      const { cam } = shot(leg, f)
      const bearing = Math.atan2(cam.right[1], cam.up[1])
      assert.ok(Math.abs(bearing) < (10 * Math.PI) / 180, 'north at frame ' + f)
    }
  }
  const globe = pullback(plan, shot(plan.legs.at(-1), plan.recap).cam, 1)
  for (const city of plan.cities) {
    const p = globe.project(xyz(city))
    assert.ok(p.visible && p.x > 0 && p.x < 1080 && p.y > 0 && p.y < 1920, city.city)
  }
})

test('the closing globe fills the width without losing the sample arcs or putting the endpoints on the rim', () => {
  const plan = route(demo)
  const cam = pullback(plan, shot(plan.legs.at(-1), plan.recap).cam, 1)
  const radius = cam.focal / Math.sqrt(dot(cam.eye, cam.eye) - 1)
  assert.ok(radius > 540 && radius < 580)
  for (const city of [plan.cities[0], plan.cities.at(-1)]) {
    const q = cam.project(xyz(city))
    assert.ok(Math.hypot(q.x - 540, q.y - cam.cy) < radius * 0.8)
  }
  for (const leg of plan.legs) {
    for (let i = 0; i <= 100; i++) {
      const p = cam.project(position(leg, i / 100))
      assert.ok(p.visible && p.x > 18 && p.x < 1062 && p.y > 270 && p.y < 1350)
    }
  }
})

test('regional recaps spread the actual stops across the frame and label them without overlaps', async () => {
  const { labels } = await import('../public/film.js')
  for (const text of [
    'Amsterdam > The Hague | train',
    'London > Paris > Brussels > Amsterdam > Berlin > Prague > Vienna > Budapest > Munich > Zurich | train',
    'Seattle > San Francisco > Los Angeles > Las Vegas > Denver > Chicago > New York > Miami',
    'Mumbai > Goa > Kochi > Chennai > Hyderabad > Jaipur > Delhi > Mumbai',
  ]) {
    const p = route(text)
    const cam = pullback(p, shot(p.legs.at(-1), p.recap).cam, 1)
    const points = p.cities.map((c) => cam.project(xyz(c)))
    assert.ok(points.every((q) => q.visible && q.x > 100 && q.x < 980 && q.y > 375 && q.y < 1280))
    assert.ok(Math.max(...points.map((q) => Math.hypot(q.x - 540, q.y - 827))) > 380)
    const ctx = new Proxy(
      { measureText: (s) => ({ width: s.length * 16 }) },
      { get: (o, k) => o[k] || (() => {}) },
    )
    const boxes = labels(ctx, p, cam, new Map())
    assert.equal(boxes.length, p.cities.length, text)
    for (const a of boxes)
      for (const b of boxes)
        if (a !== b)
          assert.ok(a.left + a.w < b.left || b.left + b.w < a.left || Math.abs(a.top - b.top) > 61)
  }
  assert.equal(route(demo).regionalDistance, undefined)
})
test('the opening explains the demo for 2.3 seconds, then clears without a second title', async () => {
  const { header } = await import('../public/film.js')
  const p = route(demo)
  p.credit = true
  const drawn = []
  const ctx = {
    canvas: { width: 1080 },
    save() {},
    restore() {},
    fillText(s) {
      if (this.globalAlpha) drawn.push([s, this.globalAlpha])
    },
  }
  for (const f of [0, 32, 69, 77, 80]) {
    ctx.globalAlpha = 1
    header(ctx, p.legs[0], p, f)
  }
  assert.deepEqual(drawn, Array(3).fill(['Type your trips. Get this video.', 1]))
  p.credit = false
  ctx.globalAlpha = 1
  header(ctx, p.legs[0], p, 1)
  assert.equal(drawn.at(-1)[0], 'SEOUL   →   TOKYO')
})
test('the lower arcs lift off the surface without changing flight times', () => {
  const p = route(demo)
  for (const leg of p.legs.slice(0, 5)) {
    const height = Math.hypot(...position(leg, 0.5)) - 1
    assert.ok(Math.abs(height / Math.min(0.195, leg.angle * 0.239) - 2 / 3) < 0.004)
  }
})
test('the short route fills the screen with an opaque schematic and never projects false map points', async () => {
  const { tracks } = await import('../public/routes.js')
  const p = route('Amsterdam > The Hague | train')
  const marks = []
  const c = new Proxy(
    {
      canvas: { width: 1080 },
      roundRect(...args) {
        marks.push([this.fillStyle, ...args])
      },
      fillText(s) {
        marks.push(s)
      },
    },
    { get: (o, k) => o[k] || (() => {}) },
  )
  tracks(c, p, {}, p.legs[0], 1, 50, 0)
  assert.deepEqual(marks[0], ['#164869', 0, 0, 1080, 1920, 0])
  assert.ok(marks.includes('NOT TO SCALE'))
  assert.ok(p.km > 51 && p.km < 53)
})

test('the route header excludes older paths before the recap', async () => {
  const { tracks } = await import('../public/routes.js')
  const p = route(demo),
    leg = p.legs[1]
  const { cam } = shot(leg, leg.arrival)
  const calls = []
  const c = new Proxy(
    {
      canvas: { width: 1080 },
      rect(...args) {
        calls.push(args)
      },
      clip() {
        calls.push('clip')
      },
      stroke() {
        calls.push('stroke')
      },
    },
    { get: (o, k) => o[k] || (() => {}) },
  )
  const original = globalThis.Path2D
  try {
    globalThis.Path2D = class {
      moveTo() {}
      lineTo() {}
    }
    tracks(c, p, cam, leg, 1, leg.arrival, 0)
    assert.deepEqual(calls.slice(0, 3), [[0, 254, 1080, 1666], 'clip', 'stroke'])
  } finally {
    if (original) globalThis.Path2D = original
    else delete globalThis.Path2D
  }
})
