import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import SourcedModel from './SourcedModel'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Link } from 'react-router-dom'
import { profile, pillars, type PillarId } from '../content'
import useReducedMotion from '../three/useReducedMotion'
import useInViewPause from '../three/useInViewPause'
import './ReferenceExperience.css'

// Camera spline adapted from ThreeUI's MIT Kage camera rig.
// Source: MengTo/threeui public/landing-pages/kage.html, section 8.
// Locally hosted Kenney CC0 buildings, furniture and vegetation replace the temple.
const CAM = [
 {p:[0,3.8,13.6],t:[0,1.1,-1],fov:39},
 {p:[-5.6,2.35,9.6],t:[-1.7,1,-2],fov:48},
 {p:[1.2,4.3,7.2],t:[0,1.5,-4],fov:40},
 {p:[5.2,2.1,6.4],t:[1.8,1,-5],fov:46},
 {p:[0,6.6,8.0],t:[0,0,-6],fov:42},
]
const V=(a:number[])=>new THREE.Vector3(a[0],a[1],a[2])
const positionCurve=new THREE.CatmullRomCurve3(CAM.map(c=>V(c.p)),false,'catmullrom',.42)
const targetCurve=new THREE.CatmullRomCurve3(CAM.map(c=>V(c.t)),false,'catmullrom',.42)
const names=()=>['Introduction',...pillars.map(p=>p.title)]
const ids:PillarId[]=['product','business','data','technology']
class Boundary extends Component<{children:ReactNode;fallback:ReactNode},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return{failed:true}}render(){return this.state.failed?this.props.fallback:this.props.children}}
function Scene({progress,reduced}:{progress:number;reduced:boolean}){
 const cam=useThree(s=>s.camera),size=useThree(s=>s.size),invalidate=useThree(s=>s.invalidate)
 const current=useRef(0),p=useMemo(()=>new THREE.Vector3(),[]),t=useMemo(()=>new THREE.Vector3(),[]),d=useMemo(()=>new THREE.Vector3(),[])
 useEffect(()=>{invalidate()},[progress,reduced,invalidate])
 useFrame((state,delta)=>{
  current.current=reduced?progress:THREE.MathUtils.damp(current.current,progress,3,Math.min(delta,.05))
  const u=THREE.MathUtils.clamp(current.current/4,0,1)
  positionCurve.getPoint(u,p);targetCurve.getPoint(u,t)
  const i=Math.min(3,Math.floor(current.current)),a=THREE.MathUtils.clamp(current.current-i,0,1)
  let fov=THREE.MathUtils.lerp(CAM[i].fov,CAM[i+1].fov,a)
  const nf=THREE.MathUtils.clamp((1.62-size.width/Math.max(size.height,1))/1.05,0,1)
  d.subVectors(p,t).normalize();p.addScaledVector(d,nf*5);p.y+=nf*.8;fov*=1+nf*.28
  if(!reduced){p.x+=state.pointer.x*.34;p.y+=state.pointer.y*.17;t.x-=state.pointer.x*.11}
  cam.position.copy(p);cam.lookAt(t)
  if(cam instanceof THREE.PerspectiveCamera){cam.fov=fov;cam.updateProjectionMatrix()}
 })
 return <>
 <color attach="background" args={['#070b0e']}/><fog attach="fog" args={['#070b0e',13,37]}/>
 <ambientLight intensity={.7}/><directionalLight position={[-4,7,6]} intensity={2.7} color="#D9E2E9"/><pointLight position={[3,3,-5]} color="#B6D0D9" intensity={19} distance={15}/>
 <Suspense fallback={null}>
 {Array.from({length:7},(_,i)=><group key={i} position={[0,-.7,-i*2.35]}><SourcedModel name={i%2?'tower':'office'} size={3.5} position={[-3.6,0,0]}/><SourcedModel name={i%2?'office':'tower'} size={3.7} position={[3.6,0,0]}/></group>)}
 <SourcedModel name="desk" size={2.5} position={[0,-.7,-1.5]}/>
 <SourcedModel name="laptop" size={1.3} position={[0,.85,-1.5]}/>
 <SourcedModel name="tree" size={2.2} position={[0,-.7,-5.4]}/>
 <SourcedModel name="monitor" size={1.8} position={[0,-.7,-8.3]}/>
 </Suspense>
 </>
}
function supported(){try{return Boolean(document.createElement('canvas').getContext('webgl2'))}catch{return false}}
export default function ReferenceJourney({onSelect}:{onSelect:(id:PillarId)=>void}){
 const reduced=useReducedMotion(),{ref,inView}=useInViewPause<HTMLDivElement>('0px')
 const [progress,setProgress]=useState(0),[webgl]=useState(supported)
 const active=Math.min(4,Math.max(0,Math.round(progress)))
 const previousChapter=useRef(0)
 useEffect(()=>{
  if(reduced||!inView)return
  let raf=0
  const update=()=>{
   raf=0
   const el=ref.current
   if(!el)return
   const range=el.offsetHeight-window.innerHeight
   if(range<32)return
   const rect=el.getBoundingClientRect()
   if(rect.top>1||rect.bottom<window.innerHeight-1)return
   const next=Math.max(0,Math.min(4,-rect.top/range*4))
   setProgress(next)
   const chapter=Math.round(next)
   if(chapter!==previousChapter.current){previousChapter.current=chapter;if(chapter>0)onSelect(ids[chapter-1])}
  }
  const scroll=()=>{if(!raf)raf=requestAnimationFrame(update)}
  window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',scroll)
  scroll()
  return()=>{window.removeEventListener('scroll',scroll);window.removeEventListener('resize',scroll);cancelAnimationFrame(raf)}
 },[reduced,inView,ref,onSelect])
 const move=(index:number)=>{
  setProgress(index);previousChapter.current=index;if(index>0)onSelect(ids[index-1])
  const el=ref.current
  if(el&&!reduced){const range=el.offsetHeight-window.innerHeight;if(range>=32)window.scrollTo({top:window.scrollY+el.getBoundingClientRect().top+range*index/4,behavior:'instant'})}
 }
 const fallback=<div className="journey-fallback" aria-hidden="true"><div/><div/><div/><div/></div>
 return <div className="reference-journey" data-reduced={reduced} ref={ref}>
 <section className="journey-sticky" aria-labelledby="tour-heading">
 <div className="journey-world" aria-hidden="true">{webgl&&inView&&!reduced?<Boundary fallback={fallback}><Canvas dpr={[1,1.25]} frameloop="always" camera={{position:[0,3.8,13.6],fov:39,near:.1,far:80}}><Scene progress={progress} reduced={reduced}/></Canvas></Boundary>:fallback}</div>
 <div className="journey-shade"/>
 <div className="wrap-wide journey-content">
 <p className="journey-index">RA / 0{active+1} — {names()[active]}</p>
 <div className="journey-copy"><p className="eyebrow">{profile.role}</p><h2 id="tour-heading">A connected perspective</h2><p className="journey-headline">{active===0?profile.headline:pillars.find(p=>p.id===ids[active-1])?.title}</p><p className="journey-summary">{active===0?profile.intro:pillars.find(p=>p.id===ids[active-1])?.short}</p>
 <div className="hero-actions"><Link className="btn vanta-action" to="/work">Explore work <span aria-hidden="true">↗</span></Link><Link className="btn btn-ghost" to="/contact">Let's collaborate</Link></div></div>
 <div className="journey-bottom"><a href="#home-experience" className="journey-skip">Skip to experience ↓</a><div className="journey-chapters" role="group" aria-label="Portfolio chapters">{names().map((name,i)=><button key={name} type="button" aria-pressed={active===i} onClick={()=>move(i)}><span>0{i+1}</span>{name}</button>)}</div></div>
 </div>
 </section></div>
}
