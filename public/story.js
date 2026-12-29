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
export const palette = ['#ffba37', '#ff725c', '#89f8df', '#d9a1ff', '#ffe480', '#72dcff', '#ff9fbb']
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
    const height = mode === 'plane' ? Math.min(0.17, leg.angle * 0.145) : 0.00012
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
  const flights = legs.filter((l) => l.mode === 'plane')
  const longest = flights.length >= 2 ? flights.reduce((a, b) => (b.km > a.km ? b : a)) : null
  const cities = [...visited.values()]
  const center = cities.map(xyz).reduce(add)
  const focus = Math.hypot(...center) > 0.1 ? unit(center) : legs.at(-1).point(1)
  // Increase lens length and standoff together for very wide itineraries.
  const spread = Math.min(...cities.map((c) => dot(xyz(c), focus)))
  const standoff = 1 / Math.max(0.103, Math.min(1 / 3.42, spread - 0.02))
  return {
    standoff,
    legs,
    cities,
    km,
    title,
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
export function shot(leg, frame) {
  const local = frame - leg.start
  const u = clamp(local / leg.travel),
    intro = leg.i === 0
  const t = intro ? 0.43 + 0.57 * (1 - (1 - u) ** 1.6) : mix(u, smooth(u), 0.62)
  const wave = Math.sin(Math.PI * u)
  const base = clamp(leg.angle / 0.18)
  const near = 0.128 + 0.181 * base
  const high = near + Math.min(0.45, leg.angle * 0.36)
  const far = clamp((leg.angle - 0.19) / 0.65)
  const d = intro ? near + 0.027 * u + 0.36 * far * (1 - u) : mix(near, high, wave)
  const tilt = intro ? 0.68 + 0.063 * u : 0.71 - wave * (leg.i % 2 ? 0.197 : 0.122)
  const side = [1, -1, 1, -1, 1, 1][leg.i % 6]
  const yaw = side * (intro ? 0.48 + 0.14 * u : 0.55 + wave * (leg.i % 2 ? 0.48 : 0.24))
  const day = [0.019, 0.38, 0.11, 0.49, 0.23, -0.035][leg.i % 6]
  const lead = intro
    ? (1 - t) * Math.min(1, (leg.mode === 'plane' ? 0.183 : 0.146) / leg.angle)
    : Math.min((1 - t) * 0.55, (0.026 * wave) / leg.angle)
  const view = (cy) => chase(leg, t + lead, d, tilt, yaw, cy, day + 0.25 * wave)
  let cam = view(intro ? 981 + far * 246 * (1 - u) : 1000 + wave * 77)
  const { y } = cam.project(position(leg, t))
  const floor = 985 + 135 * smooth((1 - t) * 10)
  if (intro && y < floor) cam = view(cam.cy + floor - y)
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
  const distance = mix(start, plan.standoff - 1, u)
  const focal = mix(1500, 1500 * Math.sqrt((plan.standoff ** 2 - 1) / (3.42 ** 2 - 1)), u)
  return light(
    camera(add(n, mul(forward, -distance)), forward, right, focal, mix(last.cy, 820, u)),
    mix(last.day, 0.99, u),
  )
}
