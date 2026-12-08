import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import Nav from './components/Nav'
import Footer from './components/Footer'
import Home from './pages/Home'
const About = lazy(() => import('./pages/About'))
const Work = lazy(() => import('./pages/Work'))
const CaseStudy = lazy(() => import('./pages/CaseStudy'))
const Services = lazy(() => import('./pages/Services'))
const Insights = lazy(() => import('./pages/Insights'))
const Contact = lazy(() => import('./pages/Contact'))
import NotFound from './pages/NotFound'
const InsightArticle = lazy(() => import('./pages/InsightArticle'))
import { publishedInsights } from './editorial'
import { profile, projects, seo } from './content'
const Studio = lazy(() => import('./pages/Studio'))

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    // Deep links such as /about#experience must land on the anchor
    // after the new page has rendered, not just set the URL hash.
    if (hash) {
      const id = hash.slice(1)
      const t = window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'auto' })
      }, 350)
      return () => window.clearTimeout(t)
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

function PageMeta() {
  const { pathname } = useLocation()
  useEffect(() => {
    const route = pathname.replace(/\/+$/, '') || '/'
    const project = projects.find((p) => route === '/work/' + p.slug)
    const labels: Record<string, string> = { '/about': 'About & Experience', '/work': 'Selected Work', '/services': 'Services & Capabilities', '/insights': 'Insights', '/contact': 'Contact' }
    const article = publishedInsights.find((item) => route === '/insights/' + item.slug)
    const label = project?.name ?? article?.title ?? labels[route]
    const title = label ? label + ' — ' + profile.name : seo.title || profile.name + ' — Technology, Product & Business'
    const description = project?.tagline ?? article?.summary ?? (label ? label + ' | ' + profile.name + ' — product, business, data and technology.' : seo.description || profile.intro)
    const url = 'https://rakatashraf.github.io/portfolio' + (route === '/' ? '/' : route + '/')
    document.title = route === '/studio' ? 'Portfolio Studio' : title
    let robots=document.querySelector('meta[name="robots"]');if(route==='/studio'){if(!robots){robots=document.createElement('meta');robots.setAttribute('name','robots');document.head.append(robots)}robots.setAttribute('content','noindex,nofollow')}else if(robots?.getAttribute('content')==='noindex,nofollow')robots.remove()
    document.querySelector('meta[name="description"]')?.setAttribute('content', description)
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', title)
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', description)
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', url)
    const image=seo.imageUrl||profile.photoUrl;if(image)document.querySelector('meta[property="og:image"]')?.setAttribute('content',new URL(image,window.location.origin).href)
    let structured=document.querySelector('script[type="application/ld+json"]');if(!structured){structured=document.createElement('script');structured.setAttribute('type','application/ld+json');document.head.append(structured)}structured.textContent=JSON.stringify(project?{'@context':'https://schema.org','@type':'CreativeWork',name:project.name,description:project.tagline,url,creator:{'@type':'Person',name:profile.name}}:{'@context':'https://schema.org','@type':'Person',name:profile.name,url:'https://rakatashraf.github.io/portfolio/',description:profile.intro,sameAs:[profile.linkedin,profile.github].filter(Boolean)})
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', url)
  }, [pathname])
  return null
}

function PublicChrome({children}:{children:React.ReactNode}){const {pathname}=useLocation();const privateRoute=pathname.replace(/\/+$/,'')==='/studio';return <>{!privateRoute&&<Nav/>}{children}{!privateRoute&&<Footer/>}</>}

export default function App() {
  return (
    <BrowserRouter basename="/portfolio">
      <ScrollToTop />
      <PageMeta />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <PublicChrome>
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<p className="wrap" role="status" style={{paddingTop:120}}>Loading page…</p>}><Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/work" element={<Work />} />
          <Route path="/work/:slug" element={<CaseStudy />} />
          <Route path="/insights/:slug" element={<InsightArticle />} />
          <Route path="/services" element={<Services />} />
          <Route path="/insights" element={<Insights />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/studio" element={<Suspense fallback={<p className="wrap">Loading Studio…</p>}><Studio /></Suspense>} />
          <Route path="*" element={<NotFound />} />
        </Routes></Suspense>
      </main>
      </PublicChrome>
    </BrowserRouter>
  )
}
