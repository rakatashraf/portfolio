import {useEffect,useRef,useState} from 'react'
import useReducedMotion from '../three/useReducedMotion'
// Inspired by ThreeUI's Constellation Field: drifting points, distance-faded links,
// subtle pointer attraction. No custom 3D models or external rendering dependency.
export default function Constellation(){
 const canvas=useRef<HTMLCanvasElement>(null),reduced=useReducedMotion(),[paused,setPaused]=useState(false)
 useEffect(()=>{const c=canvas.current;if(!c)return;const ctx=c.getContext('2d');if(!ctx)return;const host=c.parentElement;if(!host)return
 let w=1,h=1,raf=0,visible=false,last=0,mouse:{x:number;y:number}|null=null
 const points=Array.from({length:36},(_,i)=>({x:((i*137.508)%100)/100,y:((i*61.803)%100)/100,vx:Math.sin(i*2.7)*.007,vy:Math.cos(i*1.9)*.007}))
 const draw=(now:number)=>{const dt=Math.min(50,now-last||16)/1000;last=now;ctx.clearRect(0,0,w,h)
 for(const p of points){if(!reduced&&!paused){p.x=(p.x+p.vx*dt+1)%1;p.y=(p.y+p.vy*dt+1)%1} }
 const xy=(p:typeof points[number])=>{const x=p.x*w,y=p.y*h;if(!mouse||reduced||paused)return[x,y];const dx=mouse.x-x,dy=mouse.y-y,k=Math.max(0,1-Math.hypot(dx,dy)/240)*.035;return[x+dx*k,y+dy*k]}
 const coords=points.map(xy),distance=Math.min(175,w*.25)
 for(let i=0;i<coords.length;i++){const [x,y]=coords[i];for(let j=i+1;j<coords.length;j++){const [xx,yy]=coords[j],d=Math.hypot(xx-x,yy-y);if(d<distance){ctx.strokeStyle='rgba(182,208,217,'+((1-d/distance)*.20)+')';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke()}}ctx.fillStyle=i%7===0?'rgba(195,207,216,.48)':'rgba(182,208,217,.55)';ctx.beginPath();ctx.arc(x,y,i%7===0?2:1.25,0,Math.PI*2);ctx.fill()}
 }
 const loop=(now:number)=>{raf=0;if(!visible||document.hidden||reduced||paused)return;if(now-last>32)draw(now);raf=requestAnimationFrame(loop)}
 const start=()=>{if(visible&&!document.hidden&&!reduced&&!paused&&!raf)raf=requestAnimationFrame(loop);else if(!visible||document.hidden||reduced||paused){cancelAnimationFrame(raf);raf=0}}
 const resize=()=>{const r=host.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);const dpr=Math.min(devicePixelRatio||1,1.5);c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);draw(performance.now())}
 const ro=new ResizeObserver(resize);ro.observe(host);const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;start()});io.observe(host)
 const move=(e:PointerEvent)=>{const r=host.getBoundingClientRect();mouse={x:e.clientX-r.left,y:e.clientY-r.top}};const leave=()=>{mouse=null}
 host.addEventListener('pointermove',move,{passive:true});host.addEventListener('pointerleave',leave);document.addEventListener('visibilitychange',start);resize()
 return()=>{ro.disconnect();io.disconnect();cancelAnimationFrame(raf);host.removeEventListener('pointermove',move);host.removeEventListener('pointerleave',leave);document.removeEventListener('visibilitychange',start)}
 },[reduced,paused])
 return <><canvas ref={canvas} className="constellation-field" aria-hidden="true"/>{!reduced&&<button className="constellation-toggle" onClick={()=>setPaused(v=>!v)} type="button">{paused?'Resume ambient motion':'Pause ambient motion'}</button>}</>
}
