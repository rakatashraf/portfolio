import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { projects } from '../content'
import useReducedMotion from '../three/useReducedMotion'
import './ReferenceExperience.css'
export default function LivingWorld(){
 const ref=useRef<HTMLElement>(null),frame=useRef<HTMLIFrameElement>(null),[visible,setVisible]=useState(false),[tabVisible,setTabVisible]=useState(!document.hidden),reduced=useReducedMotion()
 useEffect(()=>{const el=ref.current;if(!el)return;const o=new IntersectionObserver(([e])=>setVisible(e.isIntersecting),{rootMargin:'300px'});o.observe(el);const change=()=>setTabVisible(!document.hidden);document.addEventListener('visibilitychange',change);return()=>{o.disconnect();document.removeEventListener('visibilitychange',change)}},[])
 return <section className="living-world" ref={ref} aria-labelledby="living-title" onPointerMove={e=>{if(reduced||e.pointerType==='touch'||!frame.current)return;const r=frame.current.getBoundingClientRect();frame.current.contentWindow?.postMessage({type:'portfolio-living-pointer',x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height},'*')}} onPointerLeave={()=>frame.current?.contentWindow?.postMessage({type:'portfolio-living-leave'},'*')}>
 <div className="living-visual"><div className="living-fallback" aria-hidden="true"/>{visible&&tabVisible&&!reduced&&<iframe ref={frame} title="Living woodland 3D scene" src="/portfolio/threeui/sylva-scene.html" sandbox="allow-scripts" tabIndex={-1}/>}</div>
 <div className="living-copy"><h2 id="living-title">Technology for a living world.</h2><p>Earth observation, environmental data and applied AI connect my interest in sustainable systems to practical research and product development.</p><p className="living-credit">Conceptual botanical scene · ThreeUI Community / Meng To · MIT</p></div>
 <div className="living-projects">{projects.filter(p=>p.id==='agrifusion-bd'||p.id==='lupus-cortex').map(p=><Link key={p.id} to={'/work/'+p.slug} className="living-project">{p.coverUrl&&<img src={p.coverUrl} alt={p.coverAlt||p.name+' project evidence'} loading="lazy"/>}<span>{p.name} <span aria-hidden="true">↗</span></span></Link>)}</div>
 </section>
}
