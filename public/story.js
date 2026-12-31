import { arc, mul, add, unit, cross, dot, xyz } from './geo.js'
import { smooth, mix, clamp } from './paint.js'
import { chase, light } from './camera.js'
import { camera } from './geo.js'

export const demo = `Seoul > Tokyo
Tokyo > Singapore
Singapore > Dubai
Dubai > Cairo
Cairo > Paris, FR
Paris, FR > London, GB | train`
export const sampleTitle = 'East to West'
export const palette = ['#fffdf4', '#ffe277', '#ff947e', '#d2b0ff', '#ffabd0', '#8dffe2']
export const number = (n) => Math.round(n).toLocaleString('en-US')
export const kilometres = (km) => (km < 1 ? number(km * 1000) + ' M' : number(km) + ' KM')

export function story(pairs, title) {
  let time = 0,
    km = 0
  const visited = new Map(),
    routes = new Set(),
    countries = new Set()
  const legs = pairs.map(({ from, to, mode = 'plane' }, i) => {
    const leg = arc(from, to)
    const key = [from.id, to.id, mode].join('/')
    const repeat = routes.has(key)
    routes.add(key)
    const flight = Math.round(43 + Math.sqrt(Math.min(14000, leg.km)) * 0.73)
    const travel = repeat ? 36 : i === 0 ? Math.round(flight * 0.78) : flight
    const hold = repeat ? 19 : 31
    const start = time,
      arrival = time + travel
    time = arrival + hold
    km += leg.km
    const back = visited.has(to.id)
    for (const city of [from, to]) {
      visited.set(city.id, city)
      countries.add(city.cc)
    }
    const height = mode === 'plane' ? Math.min(0.13, leg.angle * 0.16) : 0.00012
    return {
      ...leg,
      mode,
      start,
      travel,
      arrival,
      end: time,
      i,
      back,
      repeat,
      height,
      color: palette[i % palette.length],
    }
  })
  // Store only the exit pose, so adjacent legs share exactly the same view
  // even when their travel directions are opposite.
  for (const [i, leg] of legs.entries()) {
    const prev = legs[i - 1]
    const heading = [0.073, -0.036, 0.039, -0.014, 0.069, -0.025][i % 6]
    const day = [0.02, 0.38, 0.13, 0.49, 0.23, -0.022][i % 6]
    const d = 0.133 + 0.02 * clamp(leg.angle / 0.6)
    leg.arrive = { heading, day, d }
    if (prev && prev.to.id === leg.from.id) {
      const { heading, day, d } = prev.arrive
      leg.depart = { heading: heading - orbit, day, d: d + drift }
    }
  }
  const flights = legs.filter((l) => l.mode === 'plane')
  const longest = flights.length >= 2 ? flights.reduce((a, b) => (b.km > a.km ? b : a)) : null
  const cities = [...visited.values()]
  // Give both ends of the journey equal influence even if there are many
  // intermediate stops. A long lens keeps the endpoints off the limb.
  const endpoints = add(xyz(legs[0].from), xyz(legs.at(-1).to))
  const center = add(cities.map(xyz).reduce(add), mul(endpoints, cities.length * 0.22))
  const focus = Math.hypot(...center) > 0.1 ? unit(center) : legs.at(-1).point(1)
  // Increase lens length and standoff together for very wide itineraries.
  const spread = Math.min(...cities.map((c) => dot(xyz(c), focus)))
  const standoff = 1 / Math.max(0.07, Math.min(1 / 10, spread - 0.02))
  // Frame regional trips in the same north-up projection as the final camera.
  // For each point, solve the perspective projection for the distance needed
  // to keep it inside the space between the heading and ticket.
  let regionalDistance
  if (spread > Math.cos(0.65) && Math.abs(focus[1]) < 0.999) {
    const right = unit(cross([0, 1, 0], focus))
    const up = cross(focus, right)
    regionalDistance = 0.004
    for (const leg of legs) {
      for (let j = 0; j <= 32; j++) {
        const p = position(leg, j / 32)
        const extent = Math.max(Math.abs(dot(p, right)), Math.abs(dot(p, up)))
        regionalDistance = Math.max(regionalDistance, dot(p, focus) - 1 + (extent * 1500) / 405)
      }
    }
  }
  return {
    standoff,
    regionalDistance,
    legs,
    cities,
    km,
    title,
    year: new Date().getFullYear(),
    countries: countries.size,
    longest,
    focus,
    recap: time,
    frames: time + 135,
  }
}
export function position(leg, t) {
  return mul(leg.point(t), 1 + leg.height * Math.sin(t * Math.PI))
}
const orbit = 0.068,
  drift = 0.012
export function shot(leg, frame) {
  const u = clamp((frame - leg.start) / leg.travel)
  const intro = leg.i === 0
  const t = intro ? 0.43 + 0.57 * (u + u * u * (1 - u)) : smooth(u)
  const wave = Math.sin(Math.PI * smooth(u))
  const { arrive, depart } = leg
  const span = leg.end - leg.arrival
  // A slow orbit overlaps braking and continues until the next takeoff.
  const hold = 1 - (1 - clamp((frame - leg.arrival) / span)) ** 1.35
  const tail = ((1.35 * Math.min(0, frame - leg.arrival)) / span) * smooth((u - 0.68) / 0.32)
  const slide = hold + tail
  const far = clamp((leg.angle - 0.19) / 0.65)
  const initial = depart || {
    heading: -0.047,
    day: arrive.day,
    d: arrive.d + 0.078 + 0.34 * far,
  }
  const heading = mix(initial.heading, arrive.heading, smooth(u)) - orbit * slide
  const d =
    mix(initial.d, arrive.d, smooth(u)) +
    drift * slide +
    (intro ? 0 : Math.min(0.57, leg.angle * 0.49) * wave)
  // At altitude look further down, keeping the aircraft clear of the
  // horizon and enough ground in frame to recognise a passing coastline.
  const climb = intro ? 1 - smooth(u) : wave * smooth(leg.height / 0.18)
  const tilt =
    0.827 -
    wave * (intro ? 0.04 : 0.166) -
    0.029 * (slide + (depart ? 1 - smooth(u) : 0)) -
    climb * (intro ? 0.044 : 0.135)
  const day = mix(initial.day, arrive.day, smooth(u)) + (intro ? 0.08 : 0.245) * wave
  const lead = intro
    ? Math.min((1 - t) * 0.6, ((1 - t) * 0.255 * d) / leg.angle)
    : Math.min((1 - t) * 0.55, (0.031 * wave) / leg.angle)
  const q = t + lead
  const bearing = Math.atan2(leg.axis[1], cross(leg.axis, leg.point(q))[1])
  const view = (cy) => chase(leg, q, d, tilt, bearing - heading, cy, day)
  let cam = view(1040 + wave * (intro ? 0 : 101))
  const { y } = cam.project(position(leg, t))
  const floor = 1020 + 88 * smooth((1 - t) * 10) * smooth(t * 9) - climb * (intro ? 104 : 262)
  if (y < floor) cam = view(cam.cy + floor - y)
  if (y > 1370) cam = view(cam.cy + 1370 - y)
  return { cam, t, wave }
}

// Move the optical axis off the last stop onto the route's vector mean, then
// remove roll using a north vector parallel-transported to the final viewpoint.
export function pullback(plan, last, progress) {
  if (progress <= 0) return last
  const from = plan.legs.at(-1).point(1),
    to = plan.focus
  const axis = cross(from, to),
    len = Math.hypot(...axis)
  const normal = len > 1e-8 ? mul(axis, 1 / len) : last.right
  const angle = Math.atan2(len, dot(from, to))
  function rotate(p, ax, a) {
    return add(
      add(mul(p, Math.cos(a)), mul(cross(ax, p), Math.sin(a))),
      mul(ax, dot(ax, p) * (1 - Math.cos(a))),
    )
  }
  const u = smooth(progress)
  const n = rotate(from, normal, angle * smooth((progress - 0.16) / 0.84))
  const transported = rotate(last.right, normal, angle)
  const east = Math.abs(to[1]) < 0.999 ? unit(cross([0, 1, 0], to)) : transported
  const roll = Math.atan2(dot(cross(transported, east), to), dot(transported, east))
  const right = rotate(
    rotate(last.right, normal, angle * smooth((progress - 0.16) / 0.84)),
    n,
    roll * u,
  )
  const tilt = Math.acos(clamp(-dot(last.forward, from))) * (1 - u)
  const ahead = cross(n, right)
  const forward = add(mul(n, -Math.cos(tilt)), mul(ahead, Math.sin(tilt)))
  const start = Math.hypot(...last.eye.map((x, i) => x - from[i]))
  if (plan.regionalDistance) {
    const distance = start * (plan.regionalDistance / start) ** u
    return light(
      camera(add(n, mul(forward, -distance)), forward, right, 1500, mix(last.cy, 827, u)),
      mix(last.day, 0.99, u),
    )
  }
  // Couple the focal length and distance. Move out gently from city scale
  // and lengthen the lens towards the end without changing the apparent size.
  const scale = mix(1, (plan.standoff - 1) / 1.85, smooth((u - 0.27) / 0.73))
  const distance = mix(start, 1.85, u) * scale
  const focal =
    mix(1500, (556 * Math.sqrt(plan.standoff ** 2 - 1)) / ((plan.standoff - 1) / 1.85), u) * scale
  return light(
    camera(add(n, mul(forward, -distance)), forward, right, focal, mix(last.cy, 827, u)),
    mix(last.day, 0.99, u),
  )
}
