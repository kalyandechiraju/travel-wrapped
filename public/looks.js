import { arc } from './geo.js'
import { chase } from './camera.js'
import { createEarth } from './globe.js'
import { word, cream, ink, gold, scarlet, box, dot, star, fonts } from './paint.js'
import { badge, pin, flagFor } from './sticker.js'
import { vehicle } from './vehicle.js'

export async function looks() {
  const [earth, flag] = await Promise.all([createEarth(), flagFor('JP'), fonts()])
  await earth.loadNight()
  const city = { city: 'Tokyo', cc: 'JP', lat: 35.6895, lon: 139.69171, id: 1850147 }
  const leg = arc({ lat: 37.566, lon: 126.9784 }, city)
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1920
  const c = canvas.getContext('2d')
  return async (style) => {
    const stamp = badge(city, flag, style)
    const night = style === 'midnight',
      sky = style === 'daylight'
    const cam = chase(
      leg,
      1,
      night ? 0.44 : 0.31,
      night ? 0.6 : 0.68,
      0.48,
      night ? 1080 : 981,
      sky ? 1 : night ? -0.7 : 0.019,
    )
    await earth(c, cam)
    const shade = c.createLinearGradient(0, 1120, 0, 1910)
    shade.addColorStop(0, '#08142900')
    shade.addColorStop(1, '#020919ed')
    box(c, 0, 1120, 1080, 800, 0, shade)
    c.save()
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.beginPath()
    const route = (t) => cam.project(leg.point(t))
    for (let i = -60; i <= 100; i++) {
      const { x, y } = route(i / 100)
      c.lineTo(x, y)
    }
    c.lineWidth = 35
    c.strokeStyle = '#07122c98'
    c.stroke()
    c.lineWidth = 18
    c.strokeStyle = night ? '#76fff2' : gold
    c.stroke()
    const p = route(0.47),
      q = route(0.48),
      end = route(1)
    dot(c, end.x, end.y, 42, cream)
    dot(c, end.x, end.y, 29, scarlet)
    dot(c, end.x, end.y, 12, cream)
    vehicle(c, 'plane', p.x, p.y, Math.atan2(q.x - p.x, p.y - q.y), 245)
    c.restore()
    if (night) {
      word(c, '01     /     06          ARRIVAL', 72, 154, 39, gold, 935, 'left', 'Barlow', 6)
      word(c, 'TOKYO', 63, 415, 333, '#fff', 928, 'left')
      pin(c, stamp, 541, 753, 0.93, 0.1)
      word(c, '+1,153 KM', 1000, 1640, 154, cream, 940, 'right')
      word(
        c,
        'SEOUL    ·    35° 41′ N    139° 41′ E',
        1000,
        1717,
        35,
        'white',
        910,
        'right',
        'Barlow',
        4,
      )
    } else if (sky) {
      pin(c, stamp, 546, 530, 1.1, 0.096)
      c.save()
      c.translate(542, 262)
      c.rotate(-0.08)
      box(c, -151, -42, 302, 84, 0, '#faf4c0c9')
      c.restore()
      word(c, '01   /   JAPAN', 540, 900, 52, cream, 900, 'center', 'Barlow', 6)
      c.save()
      c.translate(640, 1550)
      c.rotate(-0.1)
      box(c, -370, -112, 740, 210, 0, cream)
      word(c, '+1,153 KM', 0, 55, 170, scarlet, 690)
      c.restore()
    } else {
      word(c, 'S E O U L     →     T O K Y O', 540, 136, 36, cream, 940, 'center', 'Barlow', 2)
      pin(c, stamp, 540, 525, 1.15, -0.09)
      star(c, 124, 412, 43)
      star(c, 914, 241, 39)
      star(c, 958, 331, 19, cream)
      word(c, '+1,153', 540, 1668, 203, cream, 750)
      word(c, 'KILOMETRES', 540, 1739, 39, gold, 770, 'center', 'Barlow', 9)
    }
    return canvas.toDataURL('image/jpeg', 0.96)
  }
}
