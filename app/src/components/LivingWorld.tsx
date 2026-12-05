import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { projects } from '../content'
import useReducedMotion from '../three/useReducedMotion'
import './ReferenceExperience.css'
export default function LivingWorld(){
 const ref=useRef<HTMLElement>(null),[visible,setVisible]=useState(false),[tabVisible,setTabVisible]=useState(!document.hidden),[paused,setPaused]=useState(false),reduced=useReducedMotion()
 useEffect(()=>{const el=ref.current;if(!el)return;const o=new IntersectionObserver(([e])=>setVisible(e.isIntersecting),{rootMargin:'100px'});o.observe(el);const change=()=>setTabVisible(!document.hidden);document.addEventListener('visibilitychange',change);return()=>{o.disconnect();document.removeEventListener('visibilitychange',change)}},[])
 return <section className="living-world" ref={ref} aria-labelledby="living-title">
 <div className="living-visual">{visible&&tabVisible&&!paused&&!reduced?<iframe title="Living woodland 3D scene" src="/portfolio/threeui/sylva-scene.html" sandbox="allow-scripts" loading="lazy"/>:<div className="living-fallback" aria-hidden="true"/>}</div>
 <div className="living-copy"><p className="eyebrow">Applied intelligence / 03</p><h2 id="living-title">Technology for a living world.</h2><p>Earth observation, environmental data and applied AI connect my interest in sustainable systems to practical research and product development.</p><div className="hero-actions">{projects.filter(p=>p.id==='agrifusion-bd'||p.id==='lupus-cortex').map(p=><Link key={p.id} to={'/work/'+p.slug} className="btn vanta-action">Explore {p.name} ↗</Link>)}</div><p className="living-credit">Conceptual botanical scene · ThreeUI Community / Meng To · MIT</p>{!reduced&&<button type="button" className="living-motion" onClick={()=>setPaused(v=>!v)}>{paused?'Play living scene':'Pause living scene'}</button>}</div>
 </section>
}
