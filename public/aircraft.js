import { add, sub, mul, dot, cross, unit } from './geo.js'
import { position } from './story.js'
import { tau, ink, scarlet } from './paint.js'

// Local coordinates: starboard, nose, up. Distances are exaggerated for
// readability but perspective, pitch and bank follow the route in world space.
export function aircraft(c, cam, leg, t, size) {
  const center = position(leg, t)
  const vertical = leg.point(t)
  const slope = (leg.height * Math.PI * Math.cos(t * Math.PI)) / (leg.angle * Math.hypot(...center))
  const nose = unit(add(cross(leg.axis, vertical), mul(vertical, slope)))
  const bank = 0.16 * Math.sin(t * tau)
  const right = add(mul(leg.axis, -Math.cos(bank)), mul(cross(leg.axis, nose), -Math.sin(bank)))
  const top = cross(right, nose)
  const scale = ((dot(sub(center, cam.eye), cam.forward) / cam.focal) * size) / 202
  const project = ([x, y, z]) => {
    const pos = add(center, mul(add(add(mul(right, x), mul(nose, y)), mul(top, z)), scale))
    return { ...cam.project(pos), depth: dot(sub(pos, center), cam.forward) }
  }
  const faces = []
  function face(color, ...points) {
    const vertices = points.map(project)
    const depth = vertices.reduce((sum, p) => sum + p.depth, 0) / vertices.length
    faces.push({ color, depth, vertices })
  }
  function tube(x, z, rings, engine = false) {
    const ring = (j, i) => {
      const [y, r] = rings[j],
        a = (i * tau) / 12
      return [x + r * Math.cos(a), y, z + r * Math.sin(a)]
    }
    for (let j = 1; j < rings.length; j++)
      for (let i = 0; i < 12; i++) {
        const normal = add(
          mul(right, Math.cos(((i + 0.5) * tau) / 12)),
          mul(top, Math.sin(((i + 0.5) * tau) / 12)),
        )
        const brightness = Math.round(206 + 34 * dot(normal, vertical) + 30 * dot(normal, cam.sun))
        let color = 'rgb(' + (brightness - 7) + ' ' + brightness + ' ' + (brightness + 9) + ')'
        if ((engine && j === 1) || (!engine && j === 3 && i >= 1 && i <= 4)) color = ink
        if (!engine && j === 6) color = scarlet
        face(color, ring(j - 1, i), ring(j - 1, i + 1), ring(j, i + 1), ring(j, i))
      }
  }
  for (const side of [-1, 1]) {
    const a = side * 10,
      b = side * 89,
      d = side * 105
    tube(
      side * 43,
      -8,
      [
        [22, 0],
        [21, 9],
        [16, 10],
        [-9, 9],
        [-16, 5],
        [-16, 0],
      ],
      true,
    )
    face(side === 1 ? '#fffefa' : '#e3eef9', [a, 32, 1], [b, -17, 5], [b, -36, 5], [a, -10, 1])
    face('#a3b7cc', [a, -10, 1], [b, -36, 5], [b, -41, 4], [a, -19, 0])
    face(scarlet, [b, -17, 5], [d, -27, 13], [d, -43, 13], [b, -41, 4])
    face('#fff', [a, -56, 5], [side * 46, -84, 8], [side * 46, -95, 8], [a, -83, 5])
    face(scarlet, [a, -68, 6], [side * 46, -90, 9], [side * 46, -95, 9], [a, -84, 6])
  }
  tube(0, 0, [
    [103, 0],
    [97, 9],
    [87, 13],
    [78, 15],
    [61, 16],
    [-35, 16],
    [-50, 14],
    [-83, 8],
    [-100, 1],
  ])
  face(scarlet, [0, -41, 13], [0, -84, 46], [0, -99, 45], [0, -88, 3])
  faces.sort((a, b) => b.depth - a.depth)
  const outline = new Path2D()
  for (const face of faces) {
    const path = new Path2D()
    for (const { x, y } of face.vertices) path.lineTo(x, y)
    path.closePath()
    outline.addPath(path)
    face.path = path
  }
  c.save()
  c.lineJoin = 'round'
  c.strokeStyle = '#001630aa'
  c.lineWidth = 3
  c.shadowBlur = (10 * c.canvas.width) / 1080
  c.shadowOffsetY = (10 * c.canvas.width) / 1080
  c.shadowColor = '#001429e6'
  c.stroke(outline)
  c.shadowColor = 'transparent'
  c.lineWidth = 1.2
  for (const { color, path } of faces) {
    c.fillStyle = c.strokeStyle = color
    c.fill(path)
    c.stroke(path)
  }
  c.restore()
}
