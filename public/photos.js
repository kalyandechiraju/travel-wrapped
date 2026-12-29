// Only retain the crop shown on the sticker. No files leave this page.
export async function crop(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw Error('Choose a JPEG, PNG or WebP photo.')
  if (file.size > 15 * 1024 * 1024) throw Error('Choose a photo under 15 MB.')
  const bitmap = await createImageBitmap(file)
  try {
    const c = document.createElement('canvas').getContext('2d')
    c.canvas.width = 800
    c.canvas.height = 480
    const scale = Math.max(800 / bitmap.width, 480 / bitmap.height)
    const w = bitmap.width * scale,
      h = bitmap.height * scale
    c.imageSmoothingQuality = 'high'
    c.drawImage(bitmap, (800 - w) / 2, (480 - h) / 2, w, h)
    return c.canvas
  } finally {
    bitmap.close()
  }
}
export function photoControl(row, city, photos, change, report) {
  const file = document.createElement('input')
  file.type = 'file'
  file.accept = 'image/jpeg,image/png,image/webp'
  file.hidden = true
  const button = document.createElement('button')
  button.className = 'photo'
  button.textContent = photos.has(city.id) ? 'Remove photo' : '+ Add photo'
  button.setAttribute('aria-label', button.textContent + ' for ' + city.city)
  button.onclick = () => (photos.has(city.id) ? change(city.id, null) : file.click())
  file.onchange = async () => {
    if (!file.files.length) return
    try {
      const image = await crop(file.files[0])
      if (row.isConnected) change(city.id, image)
    } catch (e) {
      report(e.message)
    }
  }
  row.append(button, file)
}
