// Minimal static server that mimics GitHub Pages SPA behaviour for QA:
// unknown paths serve 404.html (which redirects to /?/path), exactly
// like Pages does. Usage: node qa-server.js [port] [distDir]
// Serves the built site at /portfolio/ like the live site.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'

const port = Number(process.argv[2] || 8905)
const distDir = process.argv[3] || process.cwd()
const prefix = '/portfolio'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.pdf': 'application/pdf',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
}

createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://localhost')
  let path = decodeURIComponent(url.pathname)
  if (!path.startsWith(prefix)) {
    res.writeHead(404, { 'content-type': 'text/plain' })
    res.end('Not found — serve under /portfolio')
    return
  }
  let rel = path.slice(prefix.length) || '/'
  if (rel.endsWith('/')) rel += 'index.html'
  const file = normalize(join(distDir, rel))
  if (!file.startsWith(distDir) || !existsSync(file) || !statSync(file).isFile()) {
    // GitHub Pages behaviour: unknown path -> 404.html
    const fallback = join(distDir, '404.html')
    res.writeHead(404, { 'content-type': MIME['.html'] })
    createReadStream(fallback).pipe(res)
    return
  }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' })
  createReadStream(file).pipe(res)
}).listen(port, '127.0.0.1', () => {
  console.log(`QA server on http://127.0.0.1:${port}${prefix}/ (dist: ${distDir})`)
})
