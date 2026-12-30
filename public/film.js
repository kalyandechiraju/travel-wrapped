import {
  smooth,
  clamp,
  mix,
  box,
  path,
  star,
  word,
  ink,
  cream,
  gold,
  scarlet,
  fonts,
} from './paint.js'
import { badge, flagFor } from './sticker.js'
import { makePress } from './crumple.js'
import { productName } from './brand.js'
import { createEarth } from './globe.js'
import { shot, pullback, number, kilometres } from './story.js'
import { tracks } from './routes.js'
import { xyz } from './geo.js'

const pad = (n) => String(n).padStart(2, '0')
function curtain(c, y, h, from, to) {
  const shade = c.createLinearGradient(0, y, 0, y + h)
  shade.addColorStop(0, from)
  shade.addColorStop(1, to)
  box(c, 0, y, 1080, h, 0, shade)
}
export const displayName = (city) => city.label || city.city

export function header(c, leg, plan, frame) {
  const { from, to } = leg
  const opening = plan.credit && leg.i === 0
  c.save()
  // Clear the header before the sticker slides up through this space.
  c.globalAlpha *= 1 - smooth((frame - leg.end + 13) / 5)
  c.shadowBlur = (10 * c.canvas.width) / 1080
  c.shadowColor = ink
  if (opening) {
    c.globalAlpha *= 1 - smooth((frame - 69) / 7)
    word(c, 'Type your trips. Get this video.', 540, 127, 82, cream, 940)
    c.restore()
    return
  }
  word(
    c,
    displayName(from).toUpperCase() + '   →   ' + displayName(to).toUpperCase(),
    540,
    144,
    43,
    cream,
    914,
    'center',
    'Barlow',
    5,
  )
  if (leg.i > 0) {
    // Only show the trip counter in flight. The city gets the full space
    // underneath the route once the paper starts opening.
    c.globalAlpha *= 1 - smooth((frame - leg.arrival + 24) / 9)
    const n = plan.legs.length
    word(
      c,
      pad(leg.i + 1) + '   /   ' + pad(n),
      540,
      212,
      36,
      leg.color,
      550,
      'center',
      'Barlow',
      5,
    )
  }
  c.restore()
}
function caption(c, leg, plan, t) {
  const focus =
    leg === plan.longest
      ? 'KILOMETRES'
      : leg.back
        ? 'BACK AGAIN'
        : { plane: 'KILOMETRES', train: 'BY TRAIN', car: 'BY CAR', boat: 'BY BOAT' }[leg.mode]
  c.save()
  c.shadowColor = '#040e22c4'
  c.shadowBlur = (21 * c.canvas.width) / 1080
  const d = leg.km * t
  const km =
    leg.km < 1 ? number(d * 1000) + ' M' : number(d) + (focus === 'KILOMETRES' ? '' : ' KM')
  word(c, '+' + km, 540, 1641, 196, cream, 820)
  word(
    c,
    focus === 'KILOMETRES' && leg.km < 1 ? 'BY AIR' : focus,
    540,
    1716,
    41,
    gold,
    903,
    'center',
    'Barlow',
    8,
  )
  c.restore()
}

export function labels(c, plan, cam, flags) {
  const used = []
  const points = plan.cities.map((city) => cam.project(xyz(city)))
  const cities = [plan.legs[0].from, plan.legs.at(-1).to, ...plan.cities.slice(1)]
  const seen = new Set()
  for (const city of cities) {
    if (seen.has(city.id)) continue
    seen.add(city.id)
    const { x, y, visible } = cam.project(xyz(city))
    if (!visible) continue
    c.font = '700 34px Barlow'
    const name = displayName(city)
    const w = 90 + Math.min(200, c.measureText(name).width)
    const offsets = [
      [0, -94],
      [0, 31],
      [w / 2 + 32, -31],
      [-w / 2 - 32, -31],
      [w * 0.54, -96],
      [-w * 0.54, -96],
      [w * 0.54, 32],
      [-w * 0.54, 32],
      [0, -174],
      [0, 113],
      ...[-174, 113, -250, 189].flatMap((dy) => [0, -w * 0.65, w * 0.65].map((dx) => [dx, dy])),
    ]
    for (const [dx, dy] of offsets) {
      const left = Math.max(37, Math.min(1043 - w, x - w / 2 + dx))
      const top = y + dy
      if (top < 338 || top > 1216) continue
      if (
        points.some(
          (p) =>
            p.visible &&
            p.x >= left - 13 &&
            p.x <= left + w + 13 &&
            p.y >= top - 15 &&
            p.y <= top + 76,
        )
      )
        continue
      if (
        used.some(
          (r) => r.left < left + w + 10 && r.left + r.w + 10 > left && Math.abs(r.top - top) < 77,
        )
      )
        continue
      const flag = flags.get(city.cc)
      const endX = Math.max(left + 16, Math.min(left + w - 16, x))
      const endY = Math.max(top + 8, Math.min(top + 53, y))
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(endX, endY)
      c.lineWidth = 3
      c.strokeStyle = cream
      c.stroke()
      box(c, left, top, w, 61, 17, '#051329ea')
      if (flag) c.drawImage(flag, left + 15, top + 14, 44, 33)
      word(c, name, left + 71, top + 42, 34, cream, 200, 'left', 'Barlow')
      used.push({ left, top, w })
      break
    }
  }
  return used
}

function recap(c, plan, cam, flags, u) {
  c.save()
  c.globalAlpha = smooth((u - 0.48) * 3)
  const title = plan.title.toUpperCase()
  if (title.length > 17) {
    const middle = Math.round(title.length / 2)
    const breaks = [...title.matchAll(/ /g)].map((m) => m.index)
    const split = breaks.sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))[0] || middle
    word(c, title.slice(0, split).trim(), 540, 111, 89, cream, 930)
    word(c, title.slice(split).trim(), 540, 198, 89, cream, 930)
  } else word(c, title, 540, 165, 136, cream, 940)
  if (plan.credit)
    word(c, productName + '  ·  FREE', 540, 248, 61, gold, 907, 'center', 'Barlow', 2)
  else {
    star(c, 347, 231, 16, gold)
    star(c, 733, 231, 16, gold)
    box(c, 384, 228, 312, 6, 2, gold)
  }
  c.restore()
  if (u > 0.94) {
    c.save()
    c.globalAlpha = smooth((u - 0.94) / 0.06)
    labels(c, plan, cam, flags)
    c.restore()
  }
  c.save()
  const reveal = smooth((u - 0.46) / 0.53)
  c.translate(540, 1624 + 660 * (1 - reveal))
  c.rotate(-0.035)
  c.save()
  c.beginPath()
  c.roundRect(-471, -220, 942, 429, 30)
  c.clip()
  for (const x of [-471, 471]) {
    c.moveTo(x + 23, 2)
    c.arc(x, 2, 23, 0, Math.PI * 2)
  }
  c.fillStyle = cream
  c.fill('evenodd')
  c.restore()
  for (let k of [-1, 1]) {
    star(c, k * 366, -108, 40, scarlet)
  }
  word(c, kilometres(plan.km), 0, -53, 162, ink, 632)
  c.setLineDash([13, 13])
  path(c, 'M-441 2 H441', null, '#cbbfa2', 4)
  const stats = [
    [plan.cities.length, 'CITY', 'CITIES'],
    [plan.legs.length, 'TRIP', 'TRIPS'],
    [plan.countries, 'COUNTRY', 'COUNTRIES'],
  ]
  for (let i = 0; i < 3; i++) {
    const [value, singular, plural] = stats[i],
      x = (i - 1) * 296
    word(c, number(value), x, 113, 116, scarlet, 255)
    word(c, value === 1 ? singular : plural, x, 165, 34, ink, 269, 'center', 'Barlow', 4)
  }
  c.restore()
}
export async function renderer() {
  const [earth] = await Promise.all([createEarth(), fonts()])
  const press = makePress()
  const flags = new Map()
  return async function prepare(plan, photos = new Map(), style = 'daylight') {
    if (style === 'night') await earth.loadNight()
    for (const cc of new Set(plan.cities.map((c) => c.cc))) {
      if (!flags.has(cc)) flags.set(cc, await flagFor(cc))
    }
    // Retain only the current full-resolution sticker, even on a long itinerary.
    let last, sticker, held, heldKey
    return async function draw(c, frame) {
      const leg = plan.legs.find((l) => l.end > frame) || plan.legs.at(-1)
      const zoom = clamp((frame - plan.recap) / 63)
      const { cam: close, t } = shot(leg, frame)
      const cam = zoom ? pullback(plan, close, zoom) : close
      cam.day = 0
      cam.paper = style === 'paper'
      cam.daylight = style === 'daylight'
      c.save()
      c.setTransform(c.canvas.width / 1080, 0, 0, c.canvas.width / 1080, 0, 0)
      // Cache only the final overview.
      const key = zoom === 1 ? [leg.i, zoom, c.canvas.width].join('/') : null
      if (key && key === heldKey) c.drawImage(held, 0, 0, 1080, 1920)
      else {
        if (leg.km >= 200 || zoom) await earth(c, cam)
        if (key) {
          held ??= document.createElement('canvas')
          held.width = c.canvas.width
          held.height = c.canvas.height
          held.getContext('2d').drawImage(c.canvas, 0, 0)
          heldKey = key
        }
      }
      tracks(c, plan, cam, leg, t, frame, smooth(zoom))
      curtain(c, 0, 320, cam.daylight ? '#04092461' : '#0209188f', '#02091800')
      curtain(c, 1270, 650, '#020a1900', cam.daylight ? '#061831a8' : '#020919ef')
      const leave = smooth((frame - leg.end + 8) / 8)
      const fade = 1 - leave
      c.save()
      c.globalAlpha = fade
      if (fade > 0) {
        header(c, leg, plan, frame)
        const arrival = frame - leg.arrival
        const age = leg.i === 0 ? frame : arrival + 24
        if (age >= 0) {
          if (last !== leg.to) {
            last = leg.to
            sticker = badge(leg.to, flags.get(leg.to.cc), 'airmail', photos.get(leg.to.id))
          }
          const angle =
            (leg.i % 2 ? 1 : -1) * (0.08 + 0.021 * Math.cos(frame * 0.074) + leave * 0.14)
          const size = leg.i === 0 ? 0.79 : 0.76 * smooth((age + 1) / 4)
          press(c, sticker, 540, 477 - leave * 110, size, angle, Math.min(22, age))
          star(c, 202, 425, 28 + 7 * Math.sin(frame * 0.2))
          star(c, 837, 312, 23)
          star(c, 865, 355, 12, cream)
          c.globalAlpha = fade
        }
        if (leg === plan.longest && leg.i > 0 && arrival < -24) {
          const callout = smooth((frame - leg.start) / 12) * smooth((-arrival - 24) / 13)
          c.save()
          c.globalAlpha *= callout
          c.translate(540, 411)
          c.rotate(-0.076)
          box(c, -357, -73, 714, 146, 5, gold)
          word(c, 'LONGEST FLIGHT', 0, 40, 106, ink, 660)
          c.restore()
        }
        caption(c, leg, plan, t)
      }
      c.restore()
      if (zoom && plan.regionalDistance) {
        c.save()
        c.globalAlpha = smooth(zoom)
        curtain(c, 0, 390, '#04162cc4', '#04162c00')
        c.restore()
      }
      if (zoom) recap(c, plan, cam, flags, zoom)
      c.restore()
    }
  }
}
