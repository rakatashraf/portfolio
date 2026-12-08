import type { ProjectId } from '../content'
import { projects } from '../content'
import { lazy, Suspense, useState, type ReactNode } from 'react'
import './ProjectVisual.css'

const ProjectScene = lazy(() => import('./ProjectScene'))

/* ============================================================
   PROJECT VISUAL — lightweight, non-WebGL header visual per
   project. Pure CSS/SVG compositions only: no fake screenshots,
   no invented screens, no research data. Every visual carries
   its honesty label in the caption.
   ============================================================ */

export interface ProjectVisualProps {
  project: ProjectId
  interactive?: boolean
}

function LupusVisual() {
  return (
    <svg
      viewBox="0 0 640 360"
      role="img"
      aria-label="Stylised city grid with data-layer lines — an illustrative concept, not research data."
    >
      <rect x="0" y="0" width="640" height="360" fill="#0e1319" />
      {/* Street grid */}
      {[80, 170, 260, 350, 440, 530].map((x) => (
        <line key={`v-${x}`} x1={x} y1="0" x2={x} y2="360" stroke="#26313f" strokeWidth="2" />
      ))}
      {[70, 140, 210, 280].map((y) => (
        <line key={`h-${y}`} x1="0" y1={y} x2="640" y2={y} stroke="#26313f" strokeWidth="2" />
      ))}
      {/* City blocks */}
      <rect x="95" y="85" width="60" height="40" fill="#171d25" stroke="#2c3947" />
      <rect x="185" y="155" width="60" height="40" fill="#171d25" stroke="#2c3947" />
      <rect x="275" y="85" width="60" height="40" fill="#1f2833" stroke="#2c3947" />
      <rect x="365" y="225" width="60" height="40" fill="#171d25" stroke="#2c3947" />
      <rect x="455" y="155" width="60" height="40" fill="#171d25" stroke="#2c3947" />
      <rect x="545" y="85" width="60" height="40" fill="#1f2833" stroke="#2c3947" />
      {/* Data layer — stylised indicator lines, not real values */}
      <polyline
        points="40,300 150,240 260,260 380,170 500,200 610,110"
        fill="none"
        stroke="#67cfca"
        strokeWidth="3"
      />
      <polyline
        points="40,320 180,290 300,300 440,240 560,260 610,220"
        fill="none"
        stroke="#d8b25c"
        strokeWidth="2"
      />
      {[
        [150, 240],
        [260, 260],
        [380, 170],
        [500, 200],
      ].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="5" fill="#67cfca" />
      ))}
    </svg>
  )
}

function AgriFusionVisual() {
  return (
    <svg
      viewBox="0 0 640 360"
      role="img"
      aria-label="Stylised topographic contours over field plots — an illustrative concept, not research data."
    >
      <rect x="0" y="0" width="640" height="360" fill="#0e1319" />
      {/* Topographic contours */}
      <ellipse cx="320" cy="180" rx="280" ry="140" fill="none" stroke="#26313f" strokeWidth="2" />
      <ellipse cx="320" cy="180" rx="210" ry="105" fill="none" stroke="#2c3947" strokeWidth="2" />
      <ellipse cx="320" cy="180" rx="140" ry="70" fill="none" stroke="#67cfca" strokeWidth="2" opacity="0.7" />
      <ellipse cx="320" cy="180" rx="75" ry="38" fill="none" stroke="#67cfca" strokeWidth="2" opacity="0.9" />
      {/* Field plots with crop rows */}
      <rect x="90" y="240" width="150" height="80" fill="#171d25" stroke="#2c3947" />
      <rect x="400" y="250" width="150" height="70" fill="#171d25" stroke="#2c3947" />
      {[255, 270, 285, 300].map((y) => (
        <line key={`r1-${y}`} x1="95" y1={y} x2="235" y2={y} stroke="#3fa8a3" strokeWidth="2" opacity="0.6" />
      ))}
      {[262, 274, 286, 298].map((y) => (
        <line key={`r2-${y}`} x1="405" y1={y} x2="545" y2={y} stroke="#3fa8a3" strokeWidth="2" opacity="0.6" />
      ))}
      {/* Stylised NDVI gradient strip — schematic, no values */}
      <rect x="90" y="40" width="180" height="14" rx="7" fill="#1f2833" stroke="#2c3947" />
      <rect x="90" y="40" width="120" height="14" rx="7" fill="#3fa8a3" opacity="0.55" />
    </svg>
  )
}

function HallmateVisual() {
  return (
    <div
      className="project-visual-phone"
      role="img"
      aria-label="Generic phone-frame mockup of a hall-management interface — an interface concept, not a screenshot of a finished product."
    >
      <div className="project-visual-phone-notch" aria-hidden="true" />
      <p className="project-visual-phone-title">Hallmate</p>
      <p className="project-visual-phone-sub">Hall management</p>
      <ul className="project-visual-phone-list">
        {['Rooms', 'Residents', 'Meals', 'Notices'].map((item) => (
          <li key={item} className="project-visual-phone-row">
            <span>{item}</span>
            <span className="project-visual-phone-bar" aria-hidden="true" />
          </li>
        ))}
      </ul>
      <div className="project-visual-phone-cta" aria-hidden="true" />
    </div>
  )
}

function RepositoryCover({src,alt,fallback}:{src:string;alt:string;fallback:ReactNode}) { const [failed,setFailed]=useState(false);return failed?<>{fallback}<small>Conceptual fallback illustration</small></>:<img loading="lazy" className="project-evidence-cover" src={src} alt={alt} onError={()=>setFailed(true)}/> }

export default function ProjectVisual({ project, interactive = false }: ProjectVisualProps) {
  const meta = projects.find((p) => p.id === project)
  const known = project === 'lupus-cortex' || project === 'agrifusion-bd' || project === 'hallmate' ? project : null
  const label = interactive && known ? 'Illustrative concept — not research data' : meta?.coverUrl ? 'Project evidence / image' : project === 'hallmate' ? 'Interface concept' : project === 'lupus-cortex' ? 'Project repository image' : project === 'agrifusion-bd' ? 'Historical project report' : 'Project overview'

  return (
    <figure className={`project-visual project-visual--${project}`}>
      {interactive && known ? <Suspense fallback={<p className="project-visual-loading">Loading project illustration…</p>}><ProjectScene project={known} /></Suspense> : meta?.coverUrl ? <RepositoryCover src={meta.coverUrl} alt={meta.name+' project image'} fallback={<div className="project-visual-loading">{meta.name}</div>}/> : <>
        {project === 'lupus-cortex' && <RepositoryCover src="/portfolio/assets/projects/lupus-urban-model.png" alt="Original urban model image from the Lupus Cortex repository" fallback={<LupusVisual />} />}
        {project === 'agrifusion-bd' && <RepositoryCover src="/portfolio/assets/projects/agrifusion-coverage.png" alt="Original satellite observation coverage heatmap from the AgriFusion BD report" fallback={<AgriFusionVisual />} />}
        {project === 'hallmate' && <HallmateVisual />}
        {!known&&<div className="project-visual-loading" style={{padding:'48px 24px'}}><h3>{meta?.name}</h3><p>{meta?.tagline}</p></div>}
      </>}
      <figcaption className="project-visual-caption">
        <span className="project-visual-tag">{label}</span>
        {meta && <span className="project-visual-name">{meta.name}</span>}
      </figcaption>
    </figure>
  )
}
