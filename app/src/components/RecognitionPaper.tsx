import {Component,Suspense,useMemo,useState,type ReactNode} from 'react'
import {Canvas} from '@react-three/fiber'
import {achievements,certifications,profile} from '../content'
import {credentialDocuments} from '../editorial'
import SourcedModel from './SourcedModel'
import {useInViewPause} from '../three/useInViewPause'
import './ReferenceExperience.css'
type Item={title:string;issuer:string;date:string;detail:string;url?:string}
class Boundary extends Component<{children:ReactNode;fallback:ReactNode},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return{failed:true}}render(){return this.state.failed?this.props.fallback:this.props.children}}
export default function RecognitionPaper(){
 const items:Item[]=useMemo(()=>[...achievements.map(a=>({title:a.title,issuer:a.org,date:a.date,detail:a.detail,url:a.documentUrl})),...certifications.map(c=>({title:c.title,issuer:c.issuer,date:c.date,detail:c.platform,url:c.documentUrl||credentialDocuments[c.title]||c.verifyUrl||undefined}))],[])
 const [index,setIndex]=useState(0),[angle,setAngle]=useState(0),[supported]=useState(()=>{try{return !!document.createElement('canvas').getContext('webgl2')}catch{return false}});const {ref,inView}=useInViewPause<HTMLDivElement>('0px');const active=items[index]??items[0]
 if(!active)return null
 const fallback=<div className="paper-static"><p>Recognition archive</p><h3>{active.title}</h3><p>{active.issuer}</p><p>{profile.name}</p></div>
 return <div className="recognition-paper" ref={ref}><div className="paper-stage" aria-label="Sourced 3D books model"><div style={{height:'100%'}}>{supported&&inView?<Boundary fallback={fallback}><Canvas frameloop="demand" dpr={[1,1.5]} camera={{position:[0,3.1,5.3],fov:42}}><ambientLight intensity={1.6}/><directionalLight position={[3,5,4]} intensity={3}/><Suspense fallback={null}><SourcedModel name="books" size={3.3} position={[0,-.8,0]} rotation={[0,angle,0]}/></Suspense></Canvas></Boundary>:fallback}</div></div>
 <div className="paper-controls"><button className="btn btn-ghost" aria-label="Previous recognition" onClick={()=>setIndex((index+items.length-1)%items.length)}>←</button><label>Recognition <select aria-label="Select recognition" value={index} onChange={e=>setIndex(Number(e.target.value))}>{items.map((item,i)=><option key={i} value={i}>{item.title}</option>)}</select></label><button className="btn btn-ghost" aria-label="Next recognition" onClick={()=>setIndex((index+1)%items.length)}>→</button></div>
 <div className="paper-detail"><p className="eyebrow">Recognition archive / {index+1}</p><h3>{active.title}</h3><p>{active.issuer} · {active.date||'Date not supplied'}</p><p>{active.detail}</p>{active.url&&<a href={active.url} target="_blank" rel="noreferrer">View original / verify ↗</a>}<p className="paper-note">Books model by Kenney (CC0). No simulated certificate is issued.</p><button className="btn btn-ghost" onClick={()=>setAngle(a=>a+Math.PI/4)}>Rotate 3D archive</button></div></div>
}
