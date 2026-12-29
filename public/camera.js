import { mul, add, cross, unit, camera } from './geo.js'

export function light(cam, day = 0) {
  cam.day = day
  cam.sun = unit(add(mul(cam.right, -0.85), add(mul(cam.up, 0.53), mul(cam.forward, 0.55 - day))))
  return cam
}
export function chase(leg, t, distance = 0.31, tilt = 0.79, yaw = 0.56, cy = 960, day = 0) {
  const normal = leg.point(t),
    tangent = cross(leg.axis, normal)
  const ahead = add(mul(tangent, Math.cos(yaw)), mul(leg.axis, Math.sin(yaw)))
  const right = cross(ahead, normal)
  const forward = add(mul(normal, -Math.cos(tilt)), mul(ahead, Math.sin(tilt)))
  return light(camera(add(normal, mul(forward, -distance)), forward, right, 1500, cy), day)
}
