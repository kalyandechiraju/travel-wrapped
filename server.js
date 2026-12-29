import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

const types = {
  '.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css',
  '.json':'application/json', '.svg':'image/svg+xml', '.jpg':'image/jpeg', '.woff2':'font/woff2'
}
function file(path) {
  if (path === '/') return 'public/index.html'
  if (path === '/media.mjs') return 'node_modules/mediabunny/dist/bundles/mediabunny.min.mjs'
  if (/^\/flags\/[a-z]{2}\.svg$/.test(path)) return 'node_modules/flag-icons/flags/4x3/' + path.slice(7)
  const font = path.match(/^\/(barlow(?:-condensed)?)-(latin(?:-ext)?)-(\d00)\.woff2$/)
  if (font) return 'node_modules/@fontsource/' + font[1] + '/files/' + path.slice(1,-6) + '-normal.woff2'
  if (/^\/(assets\/)?[\w-]+\.(html|js|css|jpg|json|svg)$/.test(path)) return 'public' + path
}
const port = Number(process.env.PORT || 4173)
createServer(async (req, res) => {
  const path = file(req.url.split('?')[0])
  const body = path && await readFile(new URL(path, import.meta.url)).catch(() => null)
  res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
  res.setHeader('X-Content-Type-Options','nosniff')
  res.writeHead(body ? 200 : 404, { 'Content-Type': body ? types[extname(path)] : 'text/plain' })
  res.end(body || 'Not found')
}).listen(port, '127.0.0.1', () => console.log('Open http://127.0.0.1:' + port))
