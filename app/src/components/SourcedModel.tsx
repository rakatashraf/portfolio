import {useMemo} from 'react'
import {useGLTF} from '@react-three/drei'
import {Box3,Vector3} from 'three'
export type ModelName='tower'|'office'|'laptop'|'books'|'monitor'|'tree'|'crop'|'soil'|'desk'
export default function SourcedModel({name,size=1,position=[0,0,0],rotation=[0,0,0]}:{name:ModelName;size?:number;position?:[number,number,number];rotation?:[number,number,number]}){
 const {scene}=useGLTF('/portfolio/assets/models/'+name+'.glb')
 const {model,scale,offset}=useMemo(()=>{const model=scene.clone(true);const bounds=new Box3().setFromObject(model);const d=bounds.getSize(new Vector3());const center=bounds.getCenter(new Vector3());return{model,scale:size/Math.max(d.x,d.y,d.z,.001),offset:[-center.x,-bounds.min.y,-center.z] as [number,number,number]}},[scene,size])
 return <group position={position} rotation={rotation} scale={scale}><primitive object={model} position={offset}/></group>
}
