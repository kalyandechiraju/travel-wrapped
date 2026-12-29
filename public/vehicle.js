import { ink, scarlet, cream, box, path, dot } from './paint.js'

// The local nose points up. The heading comes from the projected route tangent.
export function vehicle(c, kind, x, y, heading, size, bank = 0) {
  c.save()
  c.translate(x, y)
  c.rotate(heading)
  c.scale(size / 200, size / 200)
  c.lineJoin = 'round'
  c.shadowBlur = (12 * c.canvas.width) / 1080
  c.shadowColor = '#021231db'
  c.shadowOffsetY = (10 * c.canvas.width) / 1080
  if (kind === 'plane') {
    const wing = 'M-14 -29 L-102 28 L-103 42 L0 14 L103 42 L102 28 L14 -29Z'
    path(c, wing, '#ccd6df', ink, 2)
    c.shadowColor = 'transparent'
    for (const k of [1, -1]) {
      c.save()
      c.scale(k, 1)
      box(c, 38, -20, 16, 36, 7, '#a9bdc9')
      box(c, 38, -21, 16, 7, 2, ink)
      box(c, 39, -17, 14, 17, 3, '#ffffff')
      path(c, 'M9 -30 L99 28 L100 34 L12 6Z', k === 1 ? '#edf4fc' : '#fff9f1')
      path(c, 'M88 20 L103 28 L104 42 L90 38Z', scarlet)
      path(c, 'M6 55 L45 85 L45 93 L3 84Z', '#fff', ink, 1.3)
      path(c, 'M9 64 L44 88 L44 92 L6 84Z', scarlet)
      c.restore()
    }
    const body = c.createLinearGradient(-17, 0, 17, 0)
    body.addColorStop(0, '#aebfcf')
    body.addColorStop(0.42, '#ffffff')
    body.addColorStop(0.7, '#fffef1')
    body.addColorStop(1, '#d1dce1')
    path(
      c,
      'M0 -103 Q15 -99 16 -66 L16 14 Q15 53 5 94 Q0 105 -5 94 Q-15 53 -16 14 L-16 -66 Q-15 -99 0 -103',
      body,
      '#8294a7',
      1.8,
    )
    path(c, 'M-12 -76 Q0 -87 12 -76 L12 -69 Q0 -76 -12 -69Z', ink)
    path(c, 'M-13 39 Q0 34 13 39 L11 54 Q0 51 -11 54Z', scarlet)
    path(c, 'M0 38 L' + (7 + bank * 5) + ' 99 L-4 99Z', scarlet)
  } else if (kind === 'train') {
    box(c, -31, -113, 62, 226, 24, ink)
    c.shadowColor = 'transparent'
    for (let i = 0; i < 3; i++) {
      const y = -112 + i * 76
      box(c, -29, y, 58, 72, i ? 8 : [26, 26, 6, 6], cream)
      box(c, -26, y + 20, 52, 17, 6, ink)
      box(c, -29, y + 41, 58, 9, 1, scarlet)
      box(c, -13, y + 55, 26, 8, 3, '#b4c4cc')
    }
    dot(c, 0, -98, 5, '#ff9911')
  } else if (kind === 'car') {
    box(c, -55, -90, 110, 180, 28, ink)
    c.shadowColor = 'transparent'
    box(c, -51, -87, 102, 174, 27, '#fffdfa')
    box(c, -44, -47, 88, 110, 17, ink)
    box(c, -35, -19, 70, 62, 8, '#fa552d')
    for (let x of [-34, 34]) {
      dot(c, x, -74, 10, '#ffc827')
      dot(c, x, 73, 8, scarlet)
    }
  } else {
    path(c, 'M0 -112 Q79 -49 44 89 H-44 Q-79 -49 0 -112', cream, ink, 4)
    c.shadowColor = 'transparent'
    path(c, 'M0 -91 L34 -29 H-34Z', scarlet)
    box(c, -37, -19, 74, 76, 9, ink)
    box(c, -27, -1, 54, 53, 5, cream)
    box(c, -13, 6, 26, 25, 4, scarlet)
  }
  c.restore()
}
