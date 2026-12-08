import { useState } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import ProjectVisual from '../components/ProjectVisual'
import { projects } from '../content'
import './Work.css'

export default function Work() {
  const [query,setQuery]=useState('');const [filter,setFilter]=useState('All');const statuses=['All',...new Set(projects.map(p=>p.status))];const shown=projects.filter(p=>(filter==='All'||p.status===filter)&&[p.name,p.tagline,...p.technologies].join(' ').toLowerCase().includes(query.toLowerCase()))
  return (
    <section className="section page-head" aria-labelledby="work-heading">
      <div className="wrap">
        <p className="eyebrow">Work</p>
        <h1 id="work-heading">Selected projects</h1>
        <p className="lede">
          Explore selected projects, their problems, methods and outcomes in detailed case studies.
        </p>
        <div className="work-filters"><label>Search projects<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Project or technology"/></label><label>Status<select value={filter} onChange={e=>setFilter(e.target.value)}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label><p role="status">{shown.length} projects</p></div>
        <Reveal>
          <ul className="project-grid">
            {shown.map((project) => (
              <li key={project.id} className="project-card">
                <ProjectVisual project={project.id} />
                <p className="project-status">
                  <span className="status-chip">{project.status}</span>
                </p>
                <h2>
                  <Link to={`/work/${project.slug}`}>{project.name}</Link>
                </h2>
                <p className="project-tagline">{project.tagline}</p>
                <p className="project-overview">{project.overview}</p>
                <ul className="tech-list" aria-label="Technologies">
                  {project.technologies.map((tech) => (
                    <li key={tech}>{tech}</li>
                  ))}
                </ul>
                <p className="project-meta">
                  Role: {project.role} · Audience: {project.audience}
                </p>
                <Link className="project-link" to={`/work/${project.slug}`}>
                  Read the case study <span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  )
}
