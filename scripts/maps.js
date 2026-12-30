// Export four still proofs from the same Earth, track and sticker renderer.
import { withEditor } from './browser.js'
import { writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
const folder = process.argv[2] || 'output/maps'
await mkdir(folder, { recursive: true })
await withEditor(async (page) => {
  const pictures = await page.evaluate(async () => {
    const { createEarth } = await import('/globe.js')
    const { getFilm } = await import('/main.js')
    const { camera, add, mul, unit, cross, xyz } = await import('/geo.js')
    const { light } = await import('/camera.js')
    const { shot, pullback } = await import('/story.js')
    const { tracks } = await import('/routes.js')
    const { plan, draw } = await getFilm()
    const c = document.createElement('canvas').getContext('2d', { alpha: false })
    c.canvas.width = 1080
    c.canvas.height = 1920
    const earth = await createEarth()
    const result = {}
    function keep(key) {
      result[key] = c.canvas.toDataURL('image/jpeg', 0.965).split(',')[1]
    }
    function region(lat, lon, d, tilt, cy) {
      const n = xyz({ lat, lon })
      const right = unit(cross([0, 1, 0], n))
      const forward = add(mul(n, -Math.cos(tilt)), mul(cross(n, right), Math.sin(tilt)))
      return light(camera(add(n, mul(forward, -d)), forward, right, 1500, cy))
    }
    async function daytime(cam) {
      cam.daylight = true
      cam.paper = false
      await earth(c, cam)
    }
    const last = plan.legs.at(-1)
    const globe = pullback(plan, shot(last, plan.recap).cam, 1)
    const overview = camera(globe.eye, globe.forward, globe.right, globe.focal, 960)
    light(overview)
    await daytime(overview)
    tracks(c, plan, overview, last, 1, plan.frames - 1, 1)
    keep('a')
    // Italy and the central Mediterranean.
    await daytime(region(41.7, 11.95, 0.334, 0.625, 1070))
    keep('b')
    // Western Norway, including Bergen and the Sognefjord.
    await daytime(region(61.37, 7.6, 0.132, 0.752, 1080))
    keep('c')
    await draw(c, 44)
    keep('d')
    return result
  })
  for (const [key, data] of Object.entries(pictures))
    await writeFile(join(folder, 'map ' + key + '.jpg'), Buffer.from(data, 'base64'))
})
