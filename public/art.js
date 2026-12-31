import { landmarks } from './landmarks.js'
import { locationName } from './places.js'
import { crop } from './photos.js'

export function destinations(legs, photos = new Map()) {
  const cities = new Map()
  for (const { to } of legs) if (!landmarks[to.id] && !photos.has(to.id)) cities.set(to.id, to)
  return [...cities.values()]
}

export function request(city) {
  const place = city.city + ', ' + locationName(city)
  return {
    id: city.id,
    place,
    prompt: `Draw a vintage travel postcard of ${place}. Feature one recognizable local landmark or distinctive landscape at the centre. Wide 5:3 composition, full bleed, bold flat silhouettes, warm cream, deep navy, vermilion, teal and golden yellow, subtle screen-print grain. No lettering, labels, flags, borders or logos. Keep important details away from the edges.`,
  }
}

// Keep generated art separate from the editable photo collection.
export async function artwork(legs, photos) {
  const images = new Map(photos)
  const cities = destinations(legs, images)
  const missing = []
  // Limit simultaneous full-size decodes on long routes.
  for (let i = 0; i < cities.length; i += 4) {
    await Promise.all(
      cities.slice(i, i + 4).map(async ({ id }) => {
        try {
          const response = await fetch('/stickers/' + id + '.png', { cache: 'no-store' })
          if (response.status === 200) images.set(id, await crop(await response.blob()))
        } catch {
          // Missing or unreadable art uses the local Canvas souvenir.
        }
      }),
    )
  }
  for (const city of cities) if (!images.has(city.id)) missing.push(request(city))
  return { images, missing }
}
