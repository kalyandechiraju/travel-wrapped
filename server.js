import { cache, cachedPng } from './scripts/art-cache.js'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
}
function file(path) {
  if (path === '/') return 'public/index.html'
  const aac = 'node_modules/@mediabunny/aac-encoder/dist/bundles/mediabunny-aac-encoder'
  if (path === '/aac.mjs') return aac + '.min.mjs'
  if (path === '/aac-worker.js') return aac + '.worker.js'
  if (path === '/media.mjs') return 'node_modules/mediabunny/dist/bundles/mediabunny.min.mjs'
  if (/^\/flags\/[a-z]{2}\.svg$/.test(path)) return 'node_modules/flag-icons/flags/4x3/' + path.slice(7)
  const font = path.match(/^\/(barlow(?:-condensed)?)-(latin(?:-ext)?)-(\d00)\.woff2$/)
  if (font)
    return 'node_modules/@fontsource/' + font[1] + '/files/' + path.slice(1, -6) + '-normal.woff2'
  if (/^\/(assets\/)?[\w-]+\.(html|js|css|jpg|png|json|svg)$/.test(path)) return 'public' + path
}
const port = Number(process.env.PORT || 4173)
export const server = createServer(async (req, res) => {
  const url = req.url.split('?')[0]
  const sticker = url.match(/^\/stickers\/([1-9]\d{0,9}\.png)$/)
  if (sticker) {
    const data = await cachedPng(new URL(sticker[1], cache))
    res.writeHead(data ? 200 : 204, {
      'Content-Type': 'image/png',
      'Cache-Control': 'no-store',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'X-Content-Type-Options': 'nosniff',
    })
    return res.end(data)
  }
  const path = file(url)
  const body = path && (await readFile(new URL(path, import.meta.url)).catch(() => null))
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'wasm-unsafe-eval' 'sha256-NEUJzvLs+dJb9KbrnZk+kx/Yk1fUfDSUa/wpNfu4bWo='; worker-src 'self'; img-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  )
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.writeHead(body ? 200 : 404, { 'Content-Type': body ? types[extname(path)] : 'text/plain' })
  res.end(body || 'Not found')
}).listen(port, '127.0.0.1', () => console.log('Open http://127.0.0.1:' + server.address().port))
server.on('error', (e) => {
  console.error(
    e.code === 'EADDRINUSE'
      ? 'Port ' +
          port +
          ' is busy. Choose another port with PORT=' +
          (port === 4174 ? 4175 : 4174) +
          ' npm start.'
      : 'Could not start the local server. ' + e.message,
  )
  process.exitCode = 1
})
