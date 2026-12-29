import { ink, cream, scarlet, gold, blue, teal, box, dot, path, star } from './paint.js'

// Each illustration fits a 600 × 330 print area centred at (0,0).
export function tokyo(c) {
  dot(c, -53, -14, 134, '#fa4c34')
  for (let i = 0; i < 5; i++) box(c, -270, -76 + i * 19, 130 + i * 12, 7, 4, '#ffcb74')
  path(c, 'M-320 85 Q-180 38 -131 -45 L-96 -48 Q-53 15 97 67 L164 145 H-320Z', blue)
  path(c, 'M-320 85 Q-180 38 -131 -45 L-106 -47 L-144 31 L-117 18 L-203 110Z', '#75d4d1')
  path(c, 'M-191 16 L-131 -45 L-96 -48 L-31 13 L-82 -6 L-80 9 L-113 -20 L-131 -3 L-134 -12Z', cream)
  for (let j = 0; j < 3; j++) {
    const x = j === 1 ? -226 : 82 + j * 20,
      y = -99 + j * 63
    box(c, x - 66, y, 135, 9, 5, cream)
    box(c, x - 12, y - 12, 112, 8, 4, cream)
  }
  for (let j = 0; j < 26; j++) {
    const h = 18 + ((j * 47) % 76)
    box(c, j * 23 - 300, 102 - h, 22, h + 45, 1, j % 3 ? ink : '#246491')
    for (let i = 0; i < h - 15; i += 11) box(c, j * 23 - 295, 110 - h + i, 7, 5, 0, gold)
  }
  c.save()
  c.translate(68, 0)
  const tower = 'M-100 139 Q-19 50 -10 -106 L10 -106 Q19 50 100 139 H62 Q0 47 -62 139Z'
  path(c, tower, scarlet, cream, 10)
  path(c, tower, scarlet)
  path(c, 'M-27 66 L0 -75 L27 66Z', ink)
  for (let i = 0; i < 6; i++) {
    const y = 66 - i * 22,
      w = 29 - i * 4
    path(
      c,
      'M' + -w + ' ' + y + ' l' + (w * 2 - 4) + ' -22 M' + w + ' ' + y + ' l' + (-w * 2 + 4) + ' -22',
      null,
      cream,
      4,
    )
  }
  box(c, -5, -163, 10, 81, 2, scarlet)
  for (let i = 0; i < 3; i++) box(c, -5, -154 + 20 * i, 10, 10, 1, cream)
  for (const [y, w] of [
    [-84, 36],
    [-6, 69],
    [57, 113],
  ]) {
    box(c, -w / 2 - 4, y - 3, w + 8, 17, 3, cream)
    box(c, -w / 2, y, w, 9, 1, ink)
  }
  c.restore()
  for (const [x, y, s] of [
    [-195, 67, 37],
    [-145, 94, 25],
    [188, 88, 39],
    [154, 57, 22],
    [-170, 17, 18],
  ]) {
    c.save()
    c.translate(x, y)
    for (let i = 0; i < 5; i++) {
      c.rotate(1.257)
      dot(c, 0, -s * 0.67, s * 0.51, '#ffacb4')
    }
    dot(c, 0, 0, s * 0.28, scarlet)
    c.restore()
  }
  star(c, -166, -78, 20, cream)
  star(c, 135, -103, 13, cream)
}
export const landmarks = { 1850147: tokyo }

function skyline(c, color, base, seed) {
  for (let j = 0; j < 34; j++) {
    const h = 15 + ((j * seed) % 58)
    box(c, j * 17 - 286, base - h, 16, h + 40, 1, color)
    for (let i = 0; i < h - 15; i += 12) box(c, j * 17 - 282, base - h + 8 + i, 5, 6, 0, gold)
  }
}
function water(c, y) {
  box(c, -290, y, 580, 160, 0, blue)
  for (let i = 0; i < 18; i++)
    box(c, ((i * 73) % 480) - 262, y + 7 + ((i * 19) % 49), 46, 4, 2, i % 3 ? teal : cream)
}
function singapore(c) {
  dot(c, 34, -42, 109, '#ff6641')
  skyline(c, '#197893', 64, 31)
  for (let j = 0; j < 3; j++) {
    c.save()
    c.translate(90 * j - 64, 0)
    path(c, 'M-33 78 Q-13 -8 -33 -58 L22 -58 Q35 -7 36 78Z', ink, cream, 5)
    path(c, 'M-26 77 Q-6 12 -26 -56 H-1 Q21 30 14 77Z', teal)
    for (let i = 0; i < 9; i++) box(c, -21 + i, -41 + i * 12, 44, 3, 1, cream)
    c.restore()
  }
  path(c, 'M-148 -77 Q-105 -97 -61 -91 L217 -71 Q199 -39 148 -46 L-109 -55Z', ink, cream, 6)
  path(c, 'M-116 -82 L194 -66 L123 -60 L-114 -65Z', gold)
  for (const [x, y, s] of [
    [-190, 3, 0.75],
    [-132, 41, 0.45],
    [196, 40, 0.5],
  ]) {
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    path(c, 'M-15 117 Q-1 14 -70 -24 Q0 -49 70 -24 Q1 14 15 117Z', '#be2969', cream, 4)
    for (let j = -2; j <= 2; j++) path(c, 'M0 34 L' + j * 31 + ' -23', null, '#fdb995', 4)
    box(c, -62, -33, 124, 9, 5, ink)
    c.restore()
  }
  water(c, 84)
  star(c, -139, -114, 15, cream)
}
function dubai(c) {
  dot(c, -71, -13, 124, gold)
  dot(c, -71, -13, 93, '#ff8243')
  skyline(c, blue, 93, 29)
  c.save()
  c.translate(24, -5)
  const burj =
    'M-51 110 V39 H-41 V2 H-30 V-40 H-20 V-81 H-11 V-116 H-4 L0 -169 L5 -97 H12 V-69 H21 V-21 H32 V13 H45 V59 H54 V110Z'
  path(c, burj, ink, cream, 7)
  for (let j = -3; j < 4; j++)
    box(c, j * 11 - 4, Math.abs(j) * 41 - 100, 6, 203 - Math.abs(j) * 41, 2, j < 0 ? teal : blue)
  c.restore()
  path(c, 'M-187 109 Q-236 19 -131 -68 L-109 109Z', cream, ink, 7)
  path(c, 'M-157 109 Q-174 23 -130 -61 L-127 109Z', teal)
  for (let i = 0; i < 7; i++) box(c, -191, 10 + i * 13, 60, 4, 2, ink)
  box(c, -176, -22, 70, 10, 3, ink)
  box(c, 123, -50, 47, 154, 2, ink)
  for (let j = 0; j < 10; j++) box(c, 130, -40 + 13 * j, 33, 6, 1, gold)
  path(c, 'M124 -48 L162 -87 L170 -48Z', ink)
  water(c, 99)
  star(c, 100, -90, 18, cream)
}
function cairo(c) {
  dot(c, 27, -31, 111, '#fa4d25')
  for (let i = 0; i < 6; i++) box(c, -222 + i * 13, -75 + i * 20, 122, 5, 2, gold)
  skyline(c, '#bd5328', 92, 39)
  for (const [x, y, w] of [
    [111, -19, 147],
    [-13, -86, 173],
    [-151, 19, 100],
  ]) {
    path(c, `M${x - w} 107 L${x} ${y} L${x + w} 107Z`, gold, ink, 5)
    path(c, `M${x} ${y} L${x + w} 107 H${x + 26}Z`, ink)
    for (let j = 0; j < 5; j++) box(c, x - 18 - j * 10, 38 + j * 13, 21 + j * 8, 3, 0, cream)
  }
  path(c, 'M-270 92 Q-120 66 0 97 T270 62 V143 H-270Z', '#ec6b29')
  for (const [x, y] of [
    [-184, 27],
    [177, 5],
    [216, 38],
  ]) {
    path(c, `M${x} ${y} q-12 29 -6 83`, null, ink, 8)
    for (let i = -2; i <= 2; i++) {
      c.save()
      c.translate(x, y)
      c.rotate(i * 0.74)
      path(c, 'M0 0 Q5 -43 50 -14 Q22 -20 0 0', ink)
      c.restore()
    }
  }
  star(c, 142, -88, 17, cream)
}
function paris(c) {
  dot(c, -25, -26, 125, '#ff8973')
  for (let i = 0; i < 4; i++) box(c, -207 + i * 23, -88 + i * 29, 101, 9, 5, cream)
  skyline(c, '#486991', 97, 21)
  c.save()
  c.translate(3, -5)
  const tower = 'M-120 127 Q-17 72 -8 -125 L8 -125 Q17 72 120 127 H66 C43 49 -43 49 -66 127Z'
  path(c, tower, ink, cream, 8)
  path(c, tower, ink)
  path(c, 'M0 -64 L-14 8 H14Z M-14 27 H14 L36 63 H-36Z', '#ffae88')
  for (let k of [-1, 1]) {
    c.save()
    c.scale(k, 1)
    for (let i = 0; i < 5; i++)
      path(c, `M${15 + i * 8} ${i * 17 - 2} l${11 + 2 * i} -7 l-3 17Z`, null, gold, 3)
    c.restore()
  }
  for (const [y, w] of [
    [-125, 26],
    [9, 85],
    [56, 139],
  ]) {
    box(c, -w / 2, y, w, 12, 2, cream)
    box(c, -w / 2, y, w, 7, 1, ink)
  }
  box(c, -3, -157, 6, 33, 2, ink)
  c.restore()
  for (let x of [-177, 155]) {
    box(c, x - 45, 38, 90, 88, 0, cream)
    path(c, `M${x - 56} 40 h110 l-20 -33 h-72Z`, ink)
    for (let i = -1; i <= 1; i++)
      for (let j = 0; j < 2; j++) box(c, x + 22 * i - 6, 52 + j * 31, 12, 20, 3, scarlet)
  }
  star(c, 106, -93, 17, cream)
  star(c, -124, -20, 12, cream)
}
function london(c) {
  dot(c, 54, -21, 115, '#fd6133')
  c.save()
  c.translate(75, -6)
  c.beginPath()
  c.arc(0, 0, 94, 0, Math.PI * 2)
  c.strokeStyle = cream
  c.lineWidth = 8
  c.stroke()
  for (let i = 0; i < 20; i++) {
    c.rotate(Math.PI / 10)
    box(c, -1, 0, 2, 94, 0, cream)
    dot(c, 0, 94, 6, ink)
  }
  path(c, 'M-42 121 L0 0 L42 121', null, ink, 10)
  c.restore()
  skyline(c, ink, 101, 49)
  c.save()
  c.translate(-78, 0)
  box(c, -38, -52, 76, 180, 0, gold)
  for (let i = -2; i <= 2; i++) box(c, -5 + i * 14, 38, 10, 78, 1, '#b8452d')
  path(c, 'M-51 -60 L-28 -85 L-23 -110 L-11 -110 L0 -157 L11 -110 H23 L28 -85 L51 -60Z', ink, cream, 5)
  box(c, -47, -62, 94, 15, 2, gold)
  box(c, -45, -48, 90, 78, 1, ink)
  dot(c, 0, -9, 35, gold)
  dot(c, 0, -9, 29, cream)
  path(c, 'M-16 -22 L0 -9 L17 -27', null, ink, 6)
  c.restore()
  box(c, 24, 40, 165, 91, 13, scarlet)
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 5; i++) box(c, 35 + i * 30, 51 + j * 36, 23, 23, 3, cream)
  dot(c, 56, 128, 14, ink)
  dot(c, 153, 128, 14, ink)
  star(c, 40, -131, 15, cream)
}
Object.assign(landmarks, {
  1880252: singapore,
  292223: dubai,
  360630: cairo,
  2988507: paris,
  2643743: london,
})
