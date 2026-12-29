export const ink = '#112643',
  cream = '#fff5d9',
  scarlet = '#eb4126',
  gold = '#ffba37',
  blue = '#1479bc',
  teal = '#37bbbc'
export const tau = Math.PI * 2
export const clamp = (x) => Math.max(0, Math.min(1, x))
export const mix = (a, b, t) => a + (b - a) * t
export function smooth(t) {
  t = clamp(t)
  return t * t * (3 - 2 * t)
}
export function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export function box(c, x, y, w, h, r, color) {
  c.fillStyle = color
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}
export function dot(c, x, y, r, color) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fill()
}
export function path(c, d, fill, stroke, w = 1) {
  const p = new Path2D(d)
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (stroke) {
    c.lineWidth = w
    c.strokeStyle = stroke
    c.stroke(p)
  }
}
export function word(c, s, x, y, size, color, max = 960, align = 'center', font = 'Poster', space = 0) {
  c.save()
  c.font = (font === 'Poster' ? '800 ' : '700 ') + size + 'px ' + font + ', sans-serif'
  c.textAlign = align
  c.letterSpacing = space + 'px'
  c.fillStyle = color
  c.fillText(s, x, y, max)
  c.restore()
}
export function star(c, x, y, s, color = gold) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  path(c, 'M0 -1 Q.1 -.1 .8 0 Q.1 .1 0 1 Q-.1 .1 -.8 0 Q-.1 -.1 0 -1', color)
  c.restore()
}
export function surface(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')
}
export async function fonts() {
  await Promise.all(
    ['800 100px Poster', '700 32px Barlow', '400 16px Barlow'].map((s) =>
      document.fonts.load(s, 'Aéāığ'),
    ),
  )
}
