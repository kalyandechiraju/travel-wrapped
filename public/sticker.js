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
  c.globalAlpha = 0.105
  c.drawImage(stock(), -405, -350)
  c.globalCompositeOperation = 'overlay'
  c.globalAlpha = 0.42
  c.drawImage(stock(), -405, -350)
  c.restore()
}
const countries = new Intl.DisplayNames('en', { type: 'region' })
export const country = (cc) =>
  ({ AE: 'United Arab Emirates', GB: 'United Kingdom', US: 'United States' })[cc] || countries.of(cc)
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
function emblem(c, city, flag) {
  const art = landmarks[city.id]
  if (art) art(c)
  else {
    dot(c, 0, -14, 143, gold)
    star(c, -184, -45, 23, scarlet)
    star(c, 189, 17, 31, cream)
    c.save()
    c.rotate(-0.09)
    box(c, -146, -121, 292, 222, 8, cream)
    if (flag) c.drawImage(flag, -137, -112, 274, 204)
    else word(c, city.cc, 0, 51, 174, ink)
    c.restore()
  }
}
export function badge(city, flag, style = 'airmail', photo) {
  const c = surface(810, 700)
  c.translate(405, 350)
  c.lineJoin = 'round'
  const title = city.city.toUpperCase()
  if (style === 'airmail') {
    const edge =
      'M-286 6 C-264 -164 -189 -283 0 -283 C174 -283 265 -153 286 6 L339 26 L319 198 L235 191 L210 265 Q0 302 -210 265 L-235 191 L-318 199 L-345 26Z'
    path(c, edge, cream, cream, 42)
    path(c, edge, null, ink, 9)
    c.save()
    c.clip(new Path2D('M-270 35 C-258 -140 -163 -265 0 -265 C162 -265 258 -140 270 35 L271 69 H-270Z'))
    const sky = c.createLinearGradient(0, -251, 0, 15)
    sky.addColorStop(0, '#29b7dc')
    sky.addColorStop(1, '#ffdc87')
    box(c, -290, -270, 580, 322, 0, sky)
    c.translate(0, -96)
    if (photo) c.drawImage(photo, -275, -169, 550, 330)
    else emblem(c, city, flag)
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
    emblem(c, city, flag)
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

// Project six hinged vertical paper panels.
export function unfold(c, sticker, x, y, scale, angle, t) {
  if (t >= 1) return pin(c, sticker, x, y, scale, angle)
  if (t <= 0) return
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(scale, scale)
  const bend = (1 - t) * 1.42
  const w = 135 * Math.cos(bend),
    h = 135 * Math.sin(bend)
  for (let i = 0; i < 6; i++) {
    const k = i % 2 ? 1 : -1
    c.save()
    c.translate((i - 3) * w, k * h * 0.17)
    c.transform(1, (-k * h * 0.34) / w, 0, 1, 0, 0)
    c.drawImage(sticker, i * 135, 0, 135, 700, 0, -350, w + 1, 700)
    c.restore()
  }
  c.restore()
}
