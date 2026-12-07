import {Component,Suspense,useState,type ReactNode} from 'react'
import {Canvas} from '@react-three/fiber'
import {pillars} from '../content'
import SourcedModel,{type ModelName} from './SourcedModel'
import {useInViewPause} from '../three/useInViewPause'
import './Nexus.css'
export interface NexusProps{activePillar?:string|null;onSelectPillar?:(id:string)=>void;compact?:boolean}
const names:ModelName[]=['books','office','monitor','laptop']
class Boundary extends Component<{children:ReactNode;fallback:ReactNode},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return{failed:true}}render(){return this.state.failed?this.props.fallback:this.props.children}}
function NexusStage({activePillar=null,onSelectPillar,compact=false}:NexusProps){
 const {ref,inView}=useInViewPause<HTMLDivElement>();const [supported]=useState(()=>{try{return !!document.createElement('canvas').getContext('webgl2')}catch{return false}})
 const fallback=<div className="nexus-fallback" style={{padding:'36px'}}><p>Product · Business · Data · Technology</p></div>
 return <div ref={ref} className={'nexus-stage'+(compact?' nexus-stage--compact':'')}>{supported&&inView?<Boundary fallback={fallback}><Canvas frameloop="demand" dpr={[1,1.5]} camera={{position:[0,3,7.4],fov:45}}><ambientLight intensity={1.5}/><directionalLight position={[2,5,5]} intensity={3}/><Suspense fallback={null}>{names.map((name,i)=><group key={name} position={[(i-1.5)*1.65,-.7,0]} onClick={()=>onSelectPillar?.(pillars[i].id)}><SourcedModel name={name} size={activePillar===pillars[i].id?1.65:1.3}/></group>)}</Suspense></Canvas></Boundary>:fallback}<p className="nexus-label" role="status">{pillars.find(p=>p.id===activePillar)?.title??'Four professional pillars'} · sourced 3D assets by Kenney (CC0)</p></div>
}
export function NexusCanvas(props:NexusProps){return <NexusStage {...props}/>}
export default function Nexus(props:NexusProps){return <section className="nexus" aria-label="Professional capabilities"><NexusStage {...props}/><div className="nexus-pillars" role="group" aria-label="The four pillars — select one to explore it">{pillars.map(p=><button key={p.id} type="button" className="nexus-pillar-btn" aria-pressed={props.activePillar===p.id} onClick={()=>props.onSelectPillar?.(p.id)}><span className="nexus-pillar-index">{p.index}</span><span className="nexus-pillar-title">{p.title}</span></button>)}</div></section>}
