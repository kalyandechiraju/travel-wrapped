// Hold the globe request until the picker has accepted a route. Using a gate
// instead of a stopwatch keeps this check stable on software graphics.
import assert from 'node:assert/strict'
import { withEditor } from './browser.js'

let release
const gate = new Promise((resolve) => {
  release = resolve
})
let citiesReady
const cityGate = new Promise((resolve) => {
  citiesReady = resolve
})

await withEditor(
  async (page) => {
    assert.equal(await page.locator('#sound').isChecked(), false)
    assert.match(await page.locator('#time').textContent(), /0:00 \/ 0:07/)
    const film = await page.evaluate(async () => (await (await import('/main.js')).getFilm()).plan)
    assert.deepEqual(
      film.legs.map((l) => [l.from.id, l.to.id]),
      [[1273874, 1277333]],
    )
    console.log('Preview used the cities selected during startup')
  },
  process.env.TEST_PORT,
  {
    async beforeLoad(page, origin) {
      await page.route(origin + '/assets/cities.json', async (route) => {
        await cityGate
        await route.continue()
      })
      await page.route(origin + '/assets/world.jpg', async (route) => {
        await gate
        await route.continue()
      })
      await page.goto(origin, { waitUntil: 'commit' })
      try {
        await page.locator('#city').fill('kochi', { timeout: 3000 })
        citiesReady()
        await page.locator('#results [role=option]').first().waitFor({ timeout: 3000 })
        assert.deepEqual(await page.locator('#results small').allTextContents(), [
          'Kerala, India',
          'Kōchi, Japan',
        ])
        await page.locator('#city').press('Escape')
        await page.locator('#fresh').click({ timeout: 3000 })
        for (const name of ['Kochi', 'Bengaluru']) {
          await page.locator('#city').fill(name)
          await page.locator('#results [role=option]').first().click({ timeout: 3000 })
        }
        assert.equal(await page.locator('#stops li').count(), 2)
        assert.ok(await page.locator('#export').isDisabled())
        // Toggle sound between assigning the new film and drawing its first frame.
        await page.evaluate(() => {
          const observer = new MutationObserver(() => {
            observer.disconnect()
            document.querySelector('#sound').click()
          })
          observer.observe(document.querySelector('#seek'), {
            attributes: true,
            attributeFilter: ['max'],
          })
        })
        console.log('Picked both cities before loading the globe')
      } finally {
        citiesReady()
        release()
      }
    },
  },
)
