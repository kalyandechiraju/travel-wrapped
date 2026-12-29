export const add = (a, b) => a.map((v, i) => v + b[i])
export const sub = (a, b) => a.map((v, i) => v - b[i])
export const mul = (a, k) => a.map((v) => v * k)
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a]
export const unit = (a) => mul(a, 1 / Math.hypot(...a))
export const rad = Math.PI / 180
export function xyz({ lat, lon }) {
  const r = Math.cos(lat * rad)
  return [r * Math.sin(lon * rad), Math.sin(lat * rad), r * Math.cos(lon * rad)]
}
export function arc(from, to) {
  const a = xyz(from),
    b = xyz(to),
    normal = cross(a, b)
  const angle = Math.atan2(Math.hypot(...normal), dot(a, b))
  if (angle < 1e-9) throw Error('Choose two different places.')
  const axis =
    Math.hypot(...normal) > 1e-9
      ? unit(normal)
      : unit(cross(a, Math.abs(a[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]))
  const tangent = cross(axis, a)
  function point(t) {
    return add(mul(a, Math.cos(angle * t)), mul(tangent, Math.sin(angle * t)))
  }
  return { from, to, angle, km: angle * 6371.0088, axis, point }
}

export function camera(eye, forward, right, focal = 1500, cy = 960) {
  const up = cross(right, forward)
  function project(p) {
    const d = sub(p, eye),
      depth = dot(d, forward)
    const t = Math.min(1, Math.max(0, -dot(eye, d) / dot(d, d)))
    const closest = add(eye, mul(d, t))
    return {
      x: 540 + (focal * dot(d, right)) / depth,
      y: cy - (focal * dot(d, up)) / depth,
      visible: depth > 0 && dot(closest, closest) >= 1 - 1e-8,
    }
  }
  return { eye, forward, right, up, focal, cy, project }
}
