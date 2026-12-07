import { Component, Suspense, useState, type ReactNode } from 'react'
import SourcedModel from './SourcedModel'
import { Canvas } from '@react-three/fiber'
import type { KnownProjectId as ProjectId } from '../content'

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

function supportsWebGL() {
  try { return Boolean(document.createElement('canvas').getContext('webgl2')) } catch { return false }
}

const layers:Record<ProjectId,string[]>={'lupus-cortex':['Urban buildings','Green space','City context'],'agrifusion-bd':['Field layout','Vegetation','Soil context'],hallmate:['Laptop','Workstation','Desk setup']}
function City({layer}:{layer:number}){return <group>{Array.from({length:9},(_,i)=><SourcedModel key={i} name={layer===1&&i%3===0?'tree':i%2?'tower':'office'} size={layer===1&&i%3===0?1.05:1.4+i%3*.35} position={[(i%3-1)*1.3,-.5,(Math.floor(i/3)-1)*1.3]}/>)}</group>}
function Field({layer}:{layer:number}){return <group>{Array.from({length:12},(_,i)=><group key={i} position={[(i%4-1.5)*1.1,-.5,(Math.floor(i/4)-1)*1.1]}><SourcedModel name="soil" size={1.1}/>{layer!==2&&<SourcedModel name={layer===1?'crop':'tree'} size={layer===1?.65:.4} position={[0,.12,0]}/>}</group>)}</group>}
function Device({layer}:{layer:number}){return <group>{layer===2&&<SourcedModel name="desk" size={3.3} position={[0,-1,0]}/>}<SourcedModel name={layer===1?'monitor':'laptop'} size={2.5} position={[0,layer===2?.9:-.5,0]}/></group>}
export default function ProjectScene({project}: {project:ProjectId}) {
  const [layer,setLayer]=useState(0)
  const [angle,setAngle]=useState(0)
  const [supported]=useState(supportsWebGL)
  const [failed,setFailed]=useState(false)
  const fallback=<div className="project-scene-fallback"><p>Conceptual model · {layers[project][layer]}</p><p>3D rendering is unavailable on this device. Project features and methodology are described below.</p></div>
  return <div className="project-scene">
    <div className="project-scene-canvas" aria-label="Interactive conceptual 3D illustration">
      {supported && !failed ? <SceneBoundary fallback={fallback}>
        <Canvas frameloop="demand" dpr={[1,1.5]} camera={{position:project==='hallmate'?[4,2.5,6.5]:[6,5,7],fov:42}} gl={{antialias:true,alpha:true}} onCreated={({gl})=>{gl.domElement.addEventListener('webglcontextlost',(e)=>{e.preventDefault();setFailed(true)},{once:true})}}>
          <ambientLight intensity={.9}/><directionalLight position={[4,7,4]} intensity={2.3} color="#fff0d9"/><directionalLight position={[-4,3,-4]} intensity={1.2} color="#67cfca"/>
          <Suspense fallback={null}><group rotation={[0,angle,0]}>{project==='lupus-cortex'?<City layer={layer}/>:project==='agrifusion-bd'?<Field layer={layer}/>:<Device layer={layer}/>}</group></Suspense>
        </Canvas>
      </SceneBoundary>:fallback}
    </div>
    <div className="project-scene-controls">
      <div role="group" aria-label="Illustration layers">{layers[project].map((label,i)=><button key={label} type="button" aria-pressed={layer===i} onClick={()=>setLayer(i)}>{label}</button>)}</div>
      <div role="group" aria-label="Model viewing angle"><button type="button" onClick={()=>setAngle((a)=>a-Math.PI/6)} aria-label="Rotate model left">↶</button><button type="button" onClick={()=>setAngle(0)}>Reset view</button><button type="button" onClick={()=>setAngle((a)=>a+Math.PI/6)} aria-label="Rotate model right">↷</button></div>
    </div>
    <p className="project-scene-note">Sourced 3D models by Kenney (CC0). Illustrative context, not live measurements or actual application screenshots.</p>
  </div>
}
