// Serve real HTTP 200 entry pages and route-specific metadata on GitHub Pages.
import { readFile, writeFile, mkdir, copyFile, cp } from 'node:fs/promises'
await copyFile('../portfolio-data.json','dist/portfolio-data.json')
await cp('../assets/uploads','dist/assets/uploads',{recursive:true})
const base = 'https://rakatashraf.github.io/portfolio/'
const root = await readFile('dist/index.html', 'utf8')
const data=JSON.parse(await readFile('../portfolio-data.json','utf8'))
const collection=(name)=>data.find(x=>x.section===name)?.items??[]
const routes = [
  ['about','About & Experience','Professional experience, education, research and skills.'],
  ['work','Selected Work','Explore Lupus Cortex, AgriFusion BD, Hallmate and LuxeParlour.'],
  ...collection('projects').map(p=>['work/'+p.slug,p.name,p.tagline]),
  ...collection('articles').map(a=>['insights/'+a.slug,a.title,a.summary]),
  ['services','Services & Capabilities','Product, business, data and technology collaboration areas.'],
  ['insights','Insights','Research interests and professional perspectives.'],
  ['contact','Contact','Discuss a project, role or research collaboration.'],
]
const escape = (s) => String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
for (const [route,label,desc] of [...routes,['studio','Portfolio Studio','Private administration sign-in.']]) {
  const title = escape(label + ' — Rakat Bin Ashraf')
  const url = base + route + '/'
  let html = root.replace(/<title>[^<]*<\/title>/, '<title>'+title+'</title>')
    .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, '$1'+escape(desc)+'$2')
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*(")/, '$1'+title+'$2')
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/, '$1'+escape(desc)+'$2')
    .replace(/(<meta\s+property="og:url"\s+content=")[^"]*(")/, '$1'+url+'$2')
    .replace(/(<link rel="canonical" href=")[^"]*(")/, '$1'+url+'$2')
    .replace(/<noscript>[\s\S]*?<\/noscript>/, '<noscript><main><h1>'+escape(label)+'</h1><p>'+escape(desc)+'</p><p><a href="'+base+'">Portfolio home</a> · <a href="'+base+'work/">Work</a> · <a href="'+base+'contact/">Contact</a></p></main></noscript>')
  if(route==='studio') html=html.replace('</head>','<meta name="robots" content="noindex,nofollow" /></head>')
  await mkdir('dist/'+route, {recursive:true})
  await writeFile('dist/'+route+'/index.html',html)
}
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['',...routes.map(([route])=>route+'/')].map(route=>'<url><loc>'+base+route+'</loc></url>').join('')+'</urlset>\n'
await writeFile('dist/sitemap.xml', sitemap)
