import {
  ink,
  cream,
  scarlet,
  gold,
  blue,
  teal,
  box,
  dot,
  path,
  word,
  star,
  random,
  surface,
  tau,
} from './paint.js'
import { country } from './places.js'
import { landmarks } from './landmarks.js'

let paper
function stock() {
  if (paper) return paper
  const c = surface(810, 700),
    rand = random(14)
  const img = c.createImageData(810, 700)
  for (let p = 0; p < img.data.length; p += 4) {
    const v = 130 + rand() * 60
    img.data.set([v, v - 3, v - 8, 255], p)
  }
  c.putImageData(img, 0, 0)
  for (let j = 0; j < 65; j++) {
    c.save()
    c.translate(rand() * 810, rand() * 700)
    c.rotate(rand() * tau)
    const w = 4 + rand() * 45,
      h = 50 + rand() * 520
    const fold = c.createLinearGradient(-w, 0, w, 0)
    fold.addColorStop(0, '#3330')
    fold.addColorStop(0.485, '#211a14a1')
    fold.addColorStop(0.51, '#ffffffe0')
    fold.addColorStop(1, '#fff0')
    c.globalAlpha = 0.15 + rand() * 0.55
    path(c, 'M0 0 L' + w + ' ' + h + ' L-' + w + ' ' + h + 'Z', fold)
    c.restore()
  }
  paper = c.canvas
  return paper
}
function texture(c) {
  c.save()
  c.globalCompositeOperation = 'source-atop'
  c.globalAlpha = 0.19
  c.drawImage(stock(), -405, -350)
  c.globalCompositeOperation = 'overlay'
  c.globalAlpha = 0.58
  c.drawImage(stock(), -405, -350)
  c.restore()
}
export async function flagFor(cc) {
  const im = new Image()
  im.src = '/flags/' + cc.toLowerCase() + '.svg'
  try {
    await im.decode()
    return im
  } catch {
    return null
  }
}
// Original travel poster motifs. The palette, clouds and motif are keyed to
// the place. They don't imply that a particular building exists there.
function souvenir(c, city) {
  const rand = random(city.id)
  const [sky, haze, sun, accent] = [
    ['#24789a', '#ffc967', '#fb6342', '#185073'],
    ['#254474', '#ff926e', '#ffe3a6', '#bd4143'],
    ['#16a499', '#ffdf95', '#ff6735', '#3674a3'],
    ['#66528c', '#f7b970', '#ffe997', '#166975'],
  ][city.id % 4]
  const gradient = c.createLinearGradient(0, -160, 0, 121)
  gradient.addColorStop(0, sky)
  gradient.addColorStop(1, haze)
  box(c, -290, -171, 580, 330, 0, gradient)
  const x = rand() * 108 - 54
  dot(c, x, 9, 128, sun)
  for (const side of [-1, 1]) {
    c.save()
    c.translate(178 * side, rand() * 69 - 15)
    c.scale(side, 1)
    for (const [dx, dy, w] of [
      [-95, 0, 152],
      [-142, 14, 82],
      [-45, 28, 113],
    ])
      box(c, dx, dy, w, 6, 3, cream)
    star(c, rand() * 54 - 67, -rand() * 25 - 33, 18, cream)
    c.restore()
  }
  for (let i = 0; i < 2; i++) {
    const y = 52 + i * 28
    c.beginPath()
    c.moveTo(-300, 140)
    for (let px = -300; px <= 330; px += 42) c.lineTo(px, y + rand() * 38)
    c.lineTo(330, 180)
    c.closePath()
    c.fillStyle = i ? ink : accent
    c.fill()
  }
  c.save()
  c.translate(-x * 0.66, -19)
  if (city.id % 3 === 0) {
    // Striped balloon, envelope gores, ropes and wicker basket.
    path(c, 'M-37 42L-16 95H16L37 42', null, ink, 6)
    path(c, 'M-26 88H26L20 117H-20Z', gold, ink, 6)
    for (const [r, color] of [
      [122, scarlet],
      [86, cream],
      [46, accent],
    ]) {
      c.beginPath()
      c.moveTo(0, -111)
      for (const sign of [1, -1]) {
        if (sign === 1) c.bezierCurveTo(r, -110, r, 5, 22, 62)
        else c.bezierCurveTo(-r, 5, -r, -110, 0, -111)
        if (sign === 1) c.lineTo(-22, 62)
      }
      c.fillStyle = color
      c.fill()
      c.lineWidth = r === 122 ? 8 : 3
      c.strokeStyle = r === 122 ? cream : ink
      c.stroke()
    }
    box(c, -28, 54, 56, 15, 4, ink)
  } else if (city.id % 3 === 1) {
    // Folded glider with a looping trail.
    c.setLineDash([12, 9])
    path(c, 'M-260 84C-180 -5 -99 101 -175 100Q-224 95 -65 0', null, cream, 6)
    c.setLineDash([])
    path(c, 'M-158 -36L166 -103L-31 108L-60 45L-87 11Z', cream, ink, 7)
    path(c, 'M-87 11L166 -103L-60 45L-31 108Z', scarlet, ink, 6)
    path(c, 'M-60 45L166 -103L31 102Z', gold, ink, 6)
  } else {
    // A wind rose over a brass compass.
    dot(c, 0, -4, 116, ink)
    dot(c, 0, -4, 108, gold)
    dot(c, 0, -4, 96, cream)
    c.translate(0, -4)
    for (let i = 0; i < 24; i++) {
      box(c, -2, -91, 4, i % 3 ? 8 : 19, 1, ink)
      c.rotate(tau / 24)
    }
    c.rotate(0.55 + rand() * 0.58)
    for (const color of [scarlet, ink]) {
      path(c, 'M0 -99L35 0H-35Z', color, ink, 3)
      path(c, 'M0 -99L35 0H0Z', '#ffffff51')
      c.rotate(Math.PI)
    }
    dot(c, 0, 0, 13, gold)
    dot(c, 0, 0, 6, ink)
  }
  c.restore()
}
function emblem(c, city) {
  if (landmarks[city.id]) landmarks[city.id](c)
  else souvenir(c, city)
}
export function badge(city, flag, style = 'airmail', photo) {
  const c = surface(810, 700)
  c.translate(405, 350)
  c.lineJoin = 'round'
  const title = (city.label || city.city).toUpperCase()
  if (style === 'airmail') {
    const edge =
      'M-286 6 C-264 -164 -189 -283 0 -283 C174 -283 265 -153 286 6 L339 26 L319 198 L235 191 L210 265 Q0 302 -210 265 L-235 191 L-318 199 L-345 26Z'
    path(c, edge, cream, cream, 42)
    path(c, edge, null, ink, 9)
    c.save()
    c.clip(
      new Path2D('M-270 35 C-258 -140 -163 -265 0 -265 C162 -265 258 -140 270 35 L271 69 H-270Z'),
    )
    const sky = c.createLinearGradient(0, -251, 0, 15)
    sky.addColorStop(0, '#29b7dc')
    sky.addColorStop(1, '#ffdc87')
    box(c, -290, -270, 580, 322, 0, sky)
    c.translate(0, -96)
    if (photo) c.drawImage(photo, -275, -169, 550, 330)
    else emblem(c, city)
    c.restore()
    path(c, 'M-340 26 Q0 -21 336 26 L316 195 Q0 159 -316 195Z', cream, ink, 8)
    path(c, 'M-319 199 Q0 163 319 199', null, ink, 10)
    path(c, 'M-270 35 Q0 0 270 35', null, scarlet, 6)
    const size = title.length < 8 ? 162 : 144
    word(c, title, 5, 164, size, scarlet, 610)
    word(c, title, 0, 159, size, ink, 610)
    const name = country(city.cc).toUpperCase()
    c.font = '700 36px Barlow'
    c.letterSpacing = '4px'
    const w = Math.min(302, c.measureText(name).width)
    if (flag) {
      box(c, -w / 2 - 34, 202, 56, 43, 2, '#d9ceaf')
      c.drawImage(flag, -w / 2 - 32, 204, 52, 39)
    }
    word(c, name, 32, 236, 36, ink, 302, 'center', 'Barlow', 4)
    if (w < 236) {
      star(c, -171, 226, 15, scarlet)
      star(c, 171, 226, 15, scarlet)
    }
  } else if (style === 'midnight') {
    dot(c, 0, 0, 264, cream)
    dot(c, 0, 0, 240, '#7ddedc')
    c.save()
    c.beginPath()
    c.arc(0, 0, 231, 0, tau)
    c.clip()
    c.scale(1.32, 1.32)
    emblem(c, city)
    c.restore()
    path(c, 'M-234 143 L235 111 L209 199 L-207 218Z', scarlet, cream, 10)
    c.rotate(-0.063)
    word(c, country(city.cc).toUpperCase(), 0, 185, 51, cream, 390, 'center', 'Barlow', 4)
  } else {
    c.save()
    c.scale(0.95, 1)
    box(c, -380, -235, 760, 470, 10, cream)
    for (let y = -217; y < 245; y += 42) for (const x of [-381, 381]) dot(c, x, y, 11, ink)
    box(c, -348, -202, 696, 273, 3, scarlet)
    if (flag) c.drawImage(flag, -203, -200, 406, 270)
    word(c, title, 0, 196, 143, ink, 692)
    c.restore()
  }
  c.resetTransform()
  const mask = surface(810, 700)
  mask.drawImage(c.canvas, 0, 0)
  c.translate(405, 350)
  texture(c)
  c.globalCompositeOperation = 'destination-in'
  c.drawImage(mask.canvas, -405, -350)
  return c.canvas
}
export function pin(c, sticker, x, y, scale = 1, angle = -0.08) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(scale, scale)
  c.shadowOffsetY = (18 * scale * c.canvas.width) / 1080
  c.shadowBlur = (28 * scale * c.canvas.width) / 1080
  c.shadowColor = '#01091bae'
  c.drawImage(sticker, -405, -350)
  c.restore()
}
