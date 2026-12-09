import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages serves the site at rakatashraf.github.io/portfolio/
// — the built output is committed to the branch root, so all asset
// URLs must be relative to /portfolio/.
// Normalize legacy authored CSS colors at build time. Photos, images and third-party 3D scene assets are not recolored.
const approvedPalette = ["faf9f6","ffffff","f0f1ed","182722","14241f","236458","b9e6d6","53635d","d7dcd6"]
const legacyColors: Record<string,string> = {"192633":"182722","214652":"182722","253846":"182722","364654":"53635d","376373":"236458","445361":"53635d","536674":"53635d","000000":"14241f","f8f9fa":"faf9f6","eef1f3":"f0f1ed","d8dee4":"d7dcd6","53616d":"53635d","4e5d69":"53635d","2c5968":"236458","aabec5":"d7dcd6","9c8053":"53635d","a12c28":"182722","f3f6f8":"faf9f6","b9c6d0":"d7dcd6","1e2c39":"182722","b6d0d9":"b9e6d6","15212d":"14241f","e7eef1":"f0f1ed","f0f2f4":"f0f1ed","d7e5eb":"f0f1ed","090c10":"14241f","07090c":"14241f","67cfca":"b9e6d6","263b47":"182722","0e1319":"14241f","f2f3f5":"f0f1ed","3fa8a3":"236458","d9e2e9":"f0f1ed","0e171b":"14241f","14181d":"182722","c3cfd8":"d7dcd6"}
function approvedColor(hex: string): string {
  const h = hex.toLowerCase()
  if (approvedPalette.includes(h)) return h
  if (legacyColors[h]) return legacyColors[h]
  const rgb = [0,2,4].map(i => parseInt(h.slice(i,i+2),16))
  let best = approvedPalette[0], min = Infinity
  for (const p of approvedPalette) {
    const c = [0,2,4].map(i => parseInt(p.slice(i,i+2),16))
    const d = .25*(rgb[0]-c[0])**2 + .5*(rgb[1]-c[1])**2 + .25*(rgb[2]-c[2])**2
    if (d < min) { best = p; min = d }
  }
  return best
}
function paletteCss(css: string): string {
  return css.replace(/#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})(?![0-9a-z_-])/gi, (_,v:string) => {
    if (v.length <= 4) v = [...v].map(x => x+x).join('')
    return '#'+approvedColor(v.slice(0,6))+v.slice(6)
  }).replace(/\brgba?\(\s*(\d{1,3})\s*(?:,\s*|\s+)(\d{1,3})\s*(?:,\s*|\s+)(\d{1,3})\s*(?:(?:,|\/)\s*([\d.]+%?))?\s*\)/gi, (_,r:string,g:string,b:string,a?:string) => {
    const p = approvedColor([r,g,b].map(n => Number(n).toString(16).padStart(2,'0')).join(''))
    return a === undefined ? '#'+p : 'rgba('+[0,2,4].map(i => parseInt(p.slice(i,i+2),16)).join(',')+','+a+')'
  })
}

export default defineConfig({
  base: '/portfolio/',
  plugins: [react(), { name: 'approved-nine-color-interface', enforce: 'pre', transform(code, id) { if (id.includes('/src/') && id.endsWith('.css')) return paletteCss(code) } }],
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('three') || id.includes('@react-three')) return 'three'
          if (id.includes('gsap')) return 'gsap'
          return undefined
        },
      },
    },
  },
})
