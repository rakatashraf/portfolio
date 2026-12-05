import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Link } from 'react-router-dom'
import { profile, pillars, type PillarId } from '../content'
import useReducedMotion from '../three/useReducedMotion'
import useInViewPause from '../three/useInViewPause'
import './ReferenceExperience.css'

// Camera spline adapted from ThreeUI's MIT Kage camera rig.
// Source: MengTo/threeui public/landing-pages/kage.html, section 8.
// Original portfolio architecture and geometry replace the temple.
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
const names=['Introduction','Product & strategy','Business & leadership','Data & AI','Technology & innovation']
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
 <ambientLight intensity={.7}/><directionalLight position={[-4,7,6]} intensity={2.7} color="#dcebe0"/><pointLight position={[3,3,-5]} color="#b6df8a" intensity={30} distance={15}/>
 <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.75,-8]}><planeGeometry args={[36,40]}/><meshStandardMaterial color="#121a1d" roughness={.78}/></mesh>
 {Array.from({length:12},(_,i)=><group key={i} position={[0,0,-i*1.65+2]}>
 {[-1,1].map(side=><mesh key={side} position={[side*(3.5+(i%3)*.25),1.35,0]}><boxGeometry args={[.28,4.3,.48]}/><meshStandardMaterial color="#303b3b" metalness={.45} roughness={.5}/></mesh>)}
 <mesh position={[0,3.42,0]}><boxGeometry args={[7.6,.22,.42]}/><meshStandardMaterial color="#303b3b" metalness={.4} roughness={.5}/></mesh>
 </group>)}
 {Array.from({length:5},(_,i)=><group key={i} position={[i%2===0?-1.7:1.7,-.4,-i*2.4-1]}>
 <mesh><boxGeometry args={[2.2,.55,1.8]}/><meshStandardMaterial color="#24302e" roughness={.5}/></mesh>
 <mesh position={[0,.5,0]} rotation={[0,i*.42,0]}>{i%3===0?<icosahedronGeometry args={[.62,1]}/>:i%3===1?<torusGeometry args={[.56,.13,18,48]}/>:<boxGeometry args={[.82,.82,.82]}/>}<meshPhysicalMaterial color="#9bb3ab" metalness={.7} roughness={.24} clearcoat={.6}/></mesh>
 <mesh position={[0,.31,.89]}><boxGeometry args={[1.75,.025,.025]}/><meshBasicMaterial color="#b6df8a"/></mesh>
 </group>)}
 {Array.from({length:18},(_,i)=><mesh key={i} position={[0,-.46,3-i*.9]}><boxGeometry args={[.035,.015,.45]}/><meshBasicMaterial color="#8caa86"/></mesh>)}
 </>
}
function supported(){try{return Boolean(document.createElement('canvas').getContext('webgl2'))}catch{return false}}
export default function ReferenceJourney({onSelect}:{onSelect:(id:PillarId)=>void}){
 const reduced=useReducedMotion(),{ref,inView}=useInViewPause<HTMLDivElement>('0px')
 const [progress,setProgress]=useState(0),[webgl]=useState(supported)
 const active=Math.min(4,Math.max(0,Math.round(progress)))
 useEffect(()=>{
  let raf=0;const update=()=>{raf=0;const el=ref.current;if(!el)return;const r=el.getBoundingClientRect();const travel=Math.max(1,r.height-innerHeight);setProgress(Math.max(0,Math.min(4,-r.top/travel*4)))}
  const scroll=()=>{if(!reduced&&!raf)raf=requestAnimationFrame(update)}
  window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',scroll);update()
  return()=>{window.removeEventListener('scroll',scroll);window.removeEventListener('resize',scroll);if(raf)cancelAnimationFrame(raf)}
 },[ref,reduced])
 const move=(index:number)=>{if(reduced){setProgress(index);if(index>0)onSelect(ids[index-1]);return}const el=ref.current;if(!el)return;const y=el.getBoundingClientRect().top+window.scrollY;const h=Math.max(0,el.offsetHeight-innerHeight);window.scrollTo({top:y+h*index/4,behavior:reduced?'auto':'smooth'});if(index>0)onSelect(ids[index-1])}
 const fallback=<div className="journey-fallback" aria-hidden="true"><div/><div/><div/><div/></div>
 return <div className="reference-journey" ref={ref}>
 <section className="journey-sticky" aria-labelledby="hero-heading">
 <div className="journey-world" aria-hidden="true">{webgl&&inView?<Boundary fallback={fallback}><Canvas dpr={[1,1.5]} frameloop={reduced?'demand':'always'} camera={{position:[0,3.8,13.6],fov:39,near:.1,far:80}}><Scene progress={progress} reduced={reduced}/></Canvas></Boundary>:fallback}</div>
 <div className="journey-shade"/>
 <div className="wrap-wide journey-content">
 <p className="journey-index">RA / 0{active+1} — {names[active]}</p>
 <div className="journey-copy"><p className="eyebrow">{profile.role}</p><h1 id="hero-heading">{profile.name}</h1><p className="journey-headline">{active===0?profile.headline:pillars.find(p=>p.id===ids[active-1])?.title}</p><p className="journey-summary">{active===0?profile.intro:pillars.find(p=>p.id===ids[active-1])?.short}</p>
 <div className="hero-actions"><Link className="btn vanta-action" to="/work">Explore work <span aria-hidden="true">↗</span></Link><Link className="btn btn-ghost" to="/contact">Let's collaborate</Link></div></div>
 <div className="journey-bottom"><a href="#home-services" className="journey-skip">Skip to capabilities ↓</a><div className="journey-chapters" role="group" aria-label="Portfolio chapters">{names.map((name,i)=><button key={name} type="button" aria-pressed={active===i} onClick={()=>move(i)}><span>0{i+1}</span>{name}</button>)}</div></div>
 </div>
 </section></div>
}
