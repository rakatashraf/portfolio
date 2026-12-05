import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { achievements, certifications, profile } from '../content'
import { credentialDocuments } from '../editorial'
import useReducedMotion from '../three/useReducedMotion'
import useInViewPause from '../three/useInViewPause'
import './ReferenceExperience.css'
type Item={title:string;issuer:string;date:string;detail:string;url?:string}
class Boundary extends Component<{children:ReactNode;fallback:ReactNode},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return{failed:true}}render(){return this.state.failed?this.props.fallback:this.props.children}}
function wrap(ctx:CanvasRenderingContext2D,text:string,x:number,y:number,width:number,step:number){let row='';for(const w of text.split(' ')){const next=row?row+' '+w:w;if(ctx.measureText(next).width>width&&row){ctx.fillText(row,x,y);y+=step;row=w}else row=next}if(row)ctx.fillText(row,x,y);return y+step}
function makeTexture(item:Item,name:string){
 const c=document.createElement('canvas');c.width=1024;c.height=720;const ctx=c.getContext('2d')!
 ctx.fillStyle='#e9eddf';ctx.fillRect(0,0,1024,720)
 ctx.fillStyle='#b9e18a';ctx.fillRect(64,62,156,30)
 ctx.fillStyle='#182b22';ctx.font='bold 17px monospace';ctx.fillText('RECOGNITION',73,83)
 ctx.fillStyle='#283b31';ctx.font='22px monospace';ctx.fillText('PROFESSIONAL ARCHIVE  /  '+(item.date||'UNDATED'),64,143)
 ctx.strokeStyle='#8d9c89';ctx.beginPath();ctx.moveTo(64,169);ctx.lineTo(960,169);ctx.stroke()
 ctx.font='bold 57px Georgia';let y=wrap(ctx,item.title,64,254,890,66)
 ctx.font='28px system-ui';y=wrap(ctx,item.issuer,64,y+12,890,35)
 ctx.strokeStyle='#899a87';ctx.strokeRect(64,525,896,2)
 ctx.font='21px monospace';ctx.fillText('RECIPIENT',64,585);ctx.font='bold 34px system-ui';ctx.fillText(name,64,631)
 ctx.font='17px monospace';ctx.fillText('PORTFOLIO RECORD — NOT AN ISSUED CERTIFICATE',64,680)
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return tex
}
function Sheet({item,drag,reduced}:{item:Item;drag:{x:number;y:number};reduced:boolean}){
 const ref=useRef<THREE.Mesh>(null!),geo=useMemo(()=>new THREE.PlaneGeometry(4.5,3.16,34,24),[])
 const tex=useMemo(()=>makeTexture(item,profile.name),[item])
 const base=useMemo(()=>Float32Array.from(geo.attributes.position.array),[geo]),invalidate=useThree(s=>s.invalidate)
 const pose=useRef({x:0,y:0})
 useEffect(()=>()=>{tex.dispose()},[tex]);useEffect(()=>()=>geo.dispose(),[geo]);useEffect(()=>{invalidate()},[drag,reduced,invalidate])
 useFrame((_,dt)=>{
  pose.current.x=reduced?drag.x:THREE.MathUtils.damp(pose.current.x,drag.x,8,dt);pose.current.y=reduced?drag.y:THREE.MathUtils.damp(pose.current.y,drag.y,8,dt)
  const a=geo.attributes.position
  for(let i=0;i<a.count;i++){const x=base[i*3],y=base[i*3+1];const edge=Math.pow(Math.abs(x)/2.25,2);a.setXYZ(i,x,y,.12*Math.sin(x*.95)+edge*pose.current.x*.55+Math.sin(y*1.2)*pose.current.y*.24)}
  a.needsUpdate=true;geo.computeVertexNormals()
  if(ref.current){ref.current.rotation.y=-.15+pose.current.x*.22;ref.current.rotation.x=-.08-pose.current.y*.16}
 })
 return <mesh ref={ref} geometry={geo}><meshPhysicalMaterial map={tex} side={THREE.DoubleSide} transparent opacity={.94} roughness={.58} metalness={.04} clearcoat={.25}/></mesh>
}
export default function RecognitionPaper(){
 const items:Item[]=useMemo(()=>[...achievements.map(a=>({title:a.title,issuer:a.org,date:a.date,detail:a.detail,url:a.documentUrl})),...certifications.map(c=>({title:c.title,issuer:c.issuer,date:c.date,detail:c.platform,url:c.documentUrl||credentialDocuments[c.title]||c.verifyUrl||undefined}))],[])
 const [index,setIndex]=useState(0),[drag,setDrag]=useState({x:0,y:0}),[supported]=useState(()=>{try{return Boolean(document.createElement('canvas').getContext('webgl2'))}catch{return false}})
 const active=items[index]??items[0],reduced=useReducedMotion(),{ref,inView}=useInViewPause<HTMLDivElement>('0px')
 const pointer=useRef<number|null>(null)
 if(!active)return null
 const fallback=<div className="paper-static"><p>Recognition archive</p><h3>{active.title}</h3><p>{active.issuer}</p><p>{profile.name} · {active.date||'Date not supplied'}</p><small>Portfolio record — not an issued certificate</small></div>
 return <div className="recognition-paper" ref={ref}>
 <div className="paper-stage" role="img" aria-label={'Dimensional recognition record: '+active.title} onPointerDown={e=>{if(reduced)return;pointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(pointer.current!==e.pointerId)return;const r=e.currentTarget.getBoundingClientRect();setDrag({x:Math.max(-1,Math.min(1,(e.clientX-r.left)/r.width*2-1)),y:Math.max(-1,Math.min(1,(e.clientY-r.top)/r.height*2-1))})}} onPointerUp={()=>{pointer.current=null;setDrag({x:0,y:0})}} onPointerCancel={()=>{pointer.current=null;setDrag({x:0,y:0})}}>
 {supported&&inView?<Boundary fallback={fallback}><Canvas dpr={[1,1.5]} frameloop={reduced?'demand':'always'} camera={{position:[0,0,6.5],fov:46}}><ambientLight intensity={1.5}/><directionalLight position={[-3,4,5]} intensity={2.8} color="#fff6dc"/><Sheet item={active} drag={drag} reduced={reduced}/></Canvas></Boundary>:fallback}
 </div><div className="paper-controls"><button type="button" className="btn btn-ghost" aria-label="Previous recognition" onClick={()=>setIndex((index+items.length-1)%items.length)}>←</button><label>Recognition <select aria-label="Select recognition" value={index} onChange={e=>setIndex(Number(e.target.value))}>{items.map((item,i)=><option key={i} value={i}>{item.title}</option>)}</select></label><button type="button" className="btn btn-ghost" aria-label="Next recognition" onClick={()=>setIndex((index+1)%items.length)}>→</button></div>
 <div className="paper-detail"><p className="eyebrow">Record {index+1} / {items.length}</p><h3>{active.title}</h3><p>{active.issuer} · {active.date||'Date not supplied'}</p><p>{active.detail}</p>{active.url&&<a href={active.url} target="_blank" rel="noreferrer">View original / verify ↗</a>}<p className="paper-note">Interactive portfolio presentation, not an official certificate. {reduced?'':'Drag the sheet to flex the surface.'}</p></div>
 </div>
}
