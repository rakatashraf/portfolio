import { Component, useState, type ReactNode } from 'react'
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

const palette = ['#67cfca', '#a4aebc', '#d8b25c']
const layers: Record<ProjectId, string[]> = {
  'lupus-cortex': ['Built environment', 'Environmental layers', 'Data connections'],
  'agrifusion-bd': ['Field layout', 'Vegetation concept', 'Soil moisture concept'],
  hallmate: ['Device', 'Interface layers', 'Management modules'],
}

function City({ layer }: { layer: number }) {
  return <group>
    <mesh position={[0,-0.16,0]}><boxGeometry args={[5.6,.25,4.6]}/><meshStandardMaterial color="#273642" roughness={.75}/></mesh>
    {Array.from({length: 30}, (_,i) => {
      const x = (i%6-2.5)*.85, z = (Math.floor(i/6)-2)*.85, h=.22+((i*7)%9)*.12
      return <mesh key={i} position={[x,h/2,z]}><boxGeometry args={[.58,h,.58]}/><meshStandardMaterial color={layer===0?'#8b99a7': layer===1?palette[(i*3+Math.floor(i/6))%3]:i%3===0?'#67cfca':'#435967'} metalness={.18} roughness={.55}/></mesh>
    })}
    {layer===2 && Array.from({length:6},(_,i)=><mesh key={i} position={[(i-2.5)*.85,1.4,0]}><sphereGeometry args={[.085,12,12]}/><meshStandardMaterial color="#67cfca" emissive="#67cfca" emissiveIntensity={.6}/></mesh>)}
  </group>
}
function Field({ layer }: { layer: number }) {
  return <group>
    <mesh position={[0,-.14,0]}><boxGeometry args={[5.6,.23,4.6]}/><meshStandardMaterial color="#273642"/></mesh>
    {Array.from({length:24},(_,i)=>{
      const x=(i%6-2.5)*.85,z=(Math.floor(i/6)-1.5)*1.05,h=.08+((i*7)%5)*.09
      const colors=layer===0?['#677967','#50695c','#82917a']:layer===1?['#315f4a','#75a86c','#b4c88a']:['#35566e','#70adaf','#b8d9d2']
      return <mesh key={i} position={[x,h/2,z]}><boxGeometry args={[.79,h,.99]}/><meshStandardMaterial color={colors[(i+Math.floor(i/6))%3]} roughness={.8}/></mesh>
    })}
  </group>
}
function Device({layer}: {layer:number}) {
  return <group rotation={[-.14,0,-.12]}>
    <mesh><boxGeometry args={[2.25,3.8,.18]}/><meshStandardMaterial color="#8b99a7" metalness={.6} roughness={.3}/></mesh>
    <mesh position={[0,0,.11]}><boxGeometry args={[2.06,3.57,.06]}/><meshStandardMaterial color="#17252e"/></mesh>
    {layer>0 && Array.from({length:4},(_,i)=><mesh key={i} position={[0,1.1-i*.72,layer===1?.2:.35+i*.09]}><boxGeometry args={[1.72,.51,.05]}/><meshStandardMaterial color={i===0?'#67cfca':'#49616e'} roughness={.4}/></mesh>)}
  </group>
}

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
          <group rotation={[0,angle,0]}>{project==='lupus-cortex'?<City layer={layer}/>:project==='agrifusion-bd'?<Field layer={layer}/>:<Device layer={layer}/>}</group>
        </Canvas>
      </SceneBoundary>:fallback}
    </div>
    <div className="project-scene-controls">
      <div role="group" aria-label="Illustration layers">{layers[project].map((label,i)=><button key={label} type="button" aria-pressed={layer===i} onClick={()=>setLayer(i)}>{label}</button>)}</div>
      <div role="group" aria-label="Model viewing angle"><button type="button" onClick={()=>setAngle((a)=>a-Math.PI/6)} aria-label="Rotate model left">↶</button><button type="button" onClick={()=>setAngle(0)}>Reset view</button><button type="button" onClick={()=>setAngle((a)=>a+Math.PI/6)} aria-label="Rotate model right">↷</button></div>
    </div>
    <p className="project-scene-note">Interactive conceptual illustration — not live measurements, a product screenshot, or a finished interface.</p>
  </div>
}
