import { aircraft } from './aircraft.js'
import { position } from './story.js'
import { dot, ink, cream, word, box, smooth, clamp, tau } from './paint.js'
import { vehicle } from './vehicle.js'

function line(c, cam, leg, end, remaining, overview) {
  const route = new Path2D(),
    shadow = new Path2D()
  let lastShadow = false
  const steps = Math.ceil(Math.max(24, leg.angle * 110))
  let down = false
  const start = remaining ? end : 0,
    stop = remaining ? 1 : end
  for (let j = 0; j <= steps; j++) {
    const t = start + ((stop - start) * j) / steps
    const { x, y, visible } = cam.project(position(leg, t))
    if (!remaining && leg.mode === 'plane') {
      const surface = cam.project(leg.point(t))
      if (surface.visible) {
        if (lastShadow) shadow.lineTo(surface.x, surface.y)
        else shadow.moveTo(surface.x, surface.y)
      }
      lastShadow = surface.visible
    }
    if (visible) {
      if (down) route.lineTo(x, y)
      else route.moveTo(x, y)
    }
    down = visible
  }
  c.save()
  c.lineJoin = c.lineCap = 'round'
  function stroke(width, color) {
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke(route)
  }
  const size = 1 - overview * 0.32
  if (remaining) {
    c.setLineDash([4 * size, 16 * size])
    stroke(4 * size, '#fff7d8bd')
  } else {
    const road = leg.mode !== 'plane'
    if (!road) {
      c.save()
      c.lineWidth = 8 * size
      c.strokeStyle = '#0c203d35'
      c.shadowColor = '#11203366'
      c.shadowBlur = (12 * size * c.canvas.width) / 1080
      c.stroke(shadow)
      c.restore()
    }
    stroke((road ? 14 : 15) * size, '#0d2344bb')
    stroke((road ? 8 : 10) * size, leg.color)
    if (leg.mode === 'train') {
      c.setLineDash([10 * size, 16 * size])
      stroke(3 * size, ink)
    } else stroke(2 * size, '#fffade73')
  }
  c.restore()
}
export function marker(c, p, r, color) {
  if (!p.visible) return
  dot(c, p.x, p.y, r + 4, '#05162f83')
  dot(c, p.x, p.y, r, cream)
  dot(c, p.x, p.y, r * 0.7, color)
  dot(c, p.x, p.y, r * 0.32, cream)
}
// Tiny city pairs would occupy only a few pixels at globe scale.
function inset(c, leg, t) {
  c.save()
  // The diagram is fully opaque. Never paint invented endpoints on geography.
  box(c, 0, 0, 1080, 1920, 0, '#164869')
  box(c, 55, 841, 970, 600, 48, ink)
  for (const [city, x, y] of [
    [leg.from, 252, 1370],
    [leg.to, 818, 975],
  ]) {
    word(c, city.label || city.city, x, y, 56, cream, 358, 'center', 'Barlow')
  }
  const point = (u) => ({ x: 217 + 646 * u, y: 1268 - 205 * u, visible: true })
  const p = point(t)
  c.lineCap = 'round'
  for (const [end, width, color] of [
    [1, 24, ink],
    [1, 9, cream],
    [t, 15, leg.color],
  ]) {
    c.beginPath()
    c.moveTo(point(0).x, point(0).y)
    c.lineTo(point(end).x, point(end).y)
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  }
  marker(c, point(0), 31, ink)
  marker(c, point(1), 41, '#e74723')
  box(c, 324, 866, 432, 64, 30, '#061931db')
  word(c, 'NOT TO SCALE', 540, 912, 38, cream, 630, 'center', 'Barlow', 5)

  vehicle(c, leg.mode, p.x, p.y, Math.atan2(646, 205), 146 * smooth((1 - t) / 0.07))
  c.restore()
}
export function tracks(c, plan, cam, leg, t, frame, zoom) {
  if (leg.km < 200 && zoom === 0) return inset(c, leg, t)
  // Keep old tracks, their shadows and their markers below the header.
  c.save()
  if (zoom === 0) {
    c.beginPath()
    c.rect(0, 254, 1080, 1666)
    c.clip()
  }
  for (const prev of plan.legs) {
    if (prev === leg) break
    line(c, cam, prev, 1, false, zoom)
  }
  c.restore()
  if (t < 1) line(c, cam, leg, t, true, zoom)
  if (t > 0) line(c, cam, leg, t, false, zoom)
  for (const prev of plan.legs) {
    if (prev === leg) break
    for (const end of [0, 1]) {
      const p = cam.project(prev.point(end))
      if (zoom || p.y > 267) marker(c, p, 9 - zoom * 2, prev.color)
    }
  }
  const dest = cam.project(leg.point(1)),
    origin = cam.project(leg.point(0))
  if (zoom > 0 || leg.angle > 0.026) marker(c, origin, 14 - zoom * 7, ink)
  if (dest.visible) {
    const r = 10 + 14 * smooth((t - 0.48) / 0.43) - zoom * 16
    const pulse = clamp((frame - leg.arrival + 2) / 22)
    if (pulse > 0 && pulse < 1) {
      c.save()
      c.globalAlpha = 1 - pulse
      c.lineWidth = 7
      c.strokeStyle = cream
      c.beginPath()
      c.arc(dest.x, dest.y, r + pulse * 120, 0, tau)
      c.stroke()
      c.restore()
    }
    const aircraftDistance = cam.project(position(leg, t))
    const clearance = Math.hypot(dest.x - aircraftDistance.x, dest.y - aircraftDistance.y)
    const landing = smooth((frame - leg.arrival + 7) / 7)
    const radius = r * Math.max(landing, 0.32 + 0.68 * smooth((clearance - 40) / 94))
    marker(c, dest, radius, '#f04a2b')
  }
  if (t < 1) {
    const p = cam.project(position(leg, t))
    const a = cam.project(position(leg, t - 0.00003)),
      b = cam.project(position(leg, t + 0.00003))
    const heading = Math.atan2(b.x - a.x, a.y - b.y)
    const landing = smooth((leg.arrival - frame) / 8)
    const takeoff = leg.i === 0 ? 1 : smooth((frame - leg.start) / 7)
    const size = (leg.mode === 'plane' ? 83 : 97) * landing * takeoff
    if (size < 3) return
    if (leg.mode === 'plane') return aircraft(c, cam, leg, t, size)
    c.save()

    vehicle(c, leg.mode, p.x, p.y, heading, size, Math.sin(t * tau))
    c.restore()
  }
}
