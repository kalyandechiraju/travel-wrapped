import { createEarth } from './earth.js'

self.onmessage = async ({ data: { id, type, width, height, camera } }) => {
  try {
    const earth = await createEarth()
    if (type === 'night') await earth.loadNight()
    if (type === 'draw') {
      const image = earth(width, height, camera).transferToImageBitmap()
      self.postMessage({ id, image }, [image])
    } else self.postMessage({ id })
  } catch (e) {
    self.postMessage({ id, error: e.message })
  }
}
