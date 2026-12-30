import { withEditor, edit } from './browser.js'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
const routes = [
  'Suva > Apia | boat',
  'Longyearbyen > Tromsø',
  'Paris, FR > Paris, US-TX',
  'Delhi > New Delhi | car',
  'London, GB > Sydney, AU',
  'New York → Singapore',
  'Rome > Paris > Rome > Paris',
  'Springfield, US-MA > Springfield, US-IL | train',
  'San Francisco, US-CA > Los Angeles, US-CA | car',
]
await withEditor(async (p) => {
  for (const [i, route] of routes.entries()) {
    await edit(p, route, 'An unusually long holiday title')
    const images = await p.evaluate(async () => {
      const { draw, plan } = await (await import('/main.js')).getFilm()
      const c = document.createElement('canvas').getContext('2d')
      c.canvas.width = 270
      c.canvas.height = 480
      const l = plan.legs.at(-1)
      const frames = []
      for (const f of [
        l.start,
        l.start + Math.floor(l.travel * 0.44),
        l.arrival + 3,
        plan.frames - 1,
      ]) {
        await draw(c, f)
        frames.push(c.canvas.toDataURL('image/jpeg', 0.93).split(',')[1])
      }
      return frames
    })
    for (const [j, data] of images.entries())
      await writeFile(
        join(process.env.TMPDIR, 'edge-' + i + j + '.jpg'),
        Buffer.from(data, 'base64'),
      )
  }
})
