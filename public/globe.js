// Keep texture decoding, WebGL uploads and shader compilation off the
// editor thread. The worker owns the only copy of the full-size globe.
let active
export function createEarth() {
  return (active ??= start())
}

async function start() {
  const worker = new Worker('/earth-worker.js', { type: 'module' })
  const pending = new Map()
  let serial = 0,
    failure
  worker.onerror = (event) => {
    failure = Error(event.message || 'Could not start the globe renderer.')
    for (const { reject } of pending.values()) reject(failure)
    pending.clear()
    worker.terminate()
  }
  worker.onmessage = ({ data: { id, image, error } }) => {
    const task = pending.get(id)
    pending.delete(id)
    if (error) task.reject(Error(error))
    else task.resolve(image)
  }
  function request(type, options) {
    if (failure) return Promise.reject(failure)
    const id = ++serial
    return new Promise((resolve, reject) => {
      worker.postMessage({ id, type, ...options })
      pending.set(id, { resolve, reject })
    })
  }
  await request('init')
  async function draw(ctx, { project, ...camera }) {
    const { width, height } = ctx.canvas
    const image = await request('draw', { width, height, camera })
    try {
      ctx.drawImage(image, 0, 0, 1080, 1920)
    } finally {
      image.close()
    }
  }
  draw.loadNight = () => request('night')
  return draw
}
