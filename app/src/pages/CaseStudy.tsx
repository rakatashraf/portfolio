import { Link, useParams } from 'react-router-dom'
import Reveal from '../components/Reveal'
import ProjectVisual from '../components/ProjectVisual'
import { useState } from 'react'
import { projects } from '../content'
import { ProjectEvidence } from '../components/ProjectEvidence'
import NotFound from './NotFound'
import './CaseStudy.css'
import '../components/buttons.css'

export default function CaseStudy() {
  const [show3d,setShow3d]=useState(false)
  const { slug } = useParams<{ slug: string }>()
  const index = projects.findIndex((p) => p.slug === slug)
  const project = index >= 0 ? projects[index] : undefined

  if (!project) {
    return <NotFound />
  }

  const prev = index > 0 ? projects[index - 1] : undefined
  const next = index < projects.length - 1 ? projects[index + 1] : undefined
  const inProgress = project.status.toLowerCase().includes('development')

  return (
    <article className="section page-head case-study" aria-labelledby="case-study-heading">
      <div className="wrap">
        <p>
          <Link to="/work" className="back-link">
            ← All work
          </Link>
        </p>
        <p className="eyebrow">Case study</p>
        <h1 id="case-study-heading">{project.name}</h1>
        <p className="lede">{project.tagline}</p>
        <p className="project-status">
          <span className="status-chip">{project.status}</span>
          {inProgress && <span className="status-chip status-wip">Work in progress</span>}
        </p>

        <ProjectVisual key={project.id} project={project.id} />
        <nav className="case-jump" aria-label="In this case study">
          {[['overview','Overview'],['problem','Problem & role'],['method','Approach'],['features','Features'],['results','Results'],['links','Demo & source']].map(([id,label]) => <a key={id} href={'#cs-' + id + '-heading'}>{label}</a>)}
        </nav>
        <Reveal>
          <section aria-labelledby="cs-overview-heading">
            <h2 id="cs-overview-heading">Overview</h2>
            <p>{project.overview}</p>
          </section>
        </Reveal>

        <Reveal>
          <section aria-labelledby="cs-problem-heading">
            <h2 id="cs-problem-heading">Problem</h2>
            <p>{project.problem}</p>
            <dl className="case-facts">
              <div>
                <dt>Audience</dt>
                <dd>{project.audience}</dd>
              </div>
              <div>
                <dt>Role</dt>
                <dd>{project.role}</dd>
              </div>
            </dl>
          </section>
        </Reveal>

        <Reveal>
          <section aria-labelledby="cs-method-heading">
            <h2 id="cs-method-heading">Methodology</h2>
            <p>{project.methodology}</p>
            {project.objectives&&<><h3>Objectives</h3><p>{project.objectives}</p></>}
            {project.discovery&&<><h3>Research & discovery</h3><p>{project.discovery}</p></>}
            {project.architecture&&<><h3>Architecture & technical approach</h3><p>{project.architecture}</p>{project.architecture.includes('→')&&<ol className="architecture-flow" aria-label="Conceptual data flow">{project.architecture.split('→').map((step,i)=><li key={i}>{step.trim()}</li>)}</ol>}</>}
            {project.process&&<><h3>Development process</h3><p>{project.process}</p></>}
          </section>
        </Reveal>

        <Reveal>
          <section aria-labelledby="cs-features-heading">
            <h2 id="cs-features-heading">Features</h2>
            <ul className="case-list">
              {project.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </section>
        </Reveal>

        <Reveal>
          <section aria-labelledby="cs-tech-heading">
            <h2 id="cs-tech-heading">Technologies</h2>
            <ul className="tech-list" aria-label="Technologies">
              {project.technologies.map((tech) => (
                <li key={tech}>{tech}</li>
              ))}
            </ul>
          </section>
        </Reveal>

        {['lupus-cortex','agrifusion-bd','hallmate'].includes(project.id)&&<section className="technical-demo dark-surface"><h2>Optional 3D illustration</h2><p>Explore sourced models for conceptual context, not actual product measurements.</p><button className="btn btn-ghost" aria-expanded={show3d} onClick={()=>setShow3d(v=>!v)}>{show3d?'Close 3D illustration':'Load 3D illustration'}</button>{show3d&&<ProjectVisual key={project.id} project={project.id} interactive/>}</section>}
        {!!project.galleryUrls?.length && <section aria-labelledby="project-gallery"><h2 id="project-gallery">Project gallery</h2><div className="evidence-grid">{project.galleryUrls.map((url,i)=><figure className="evidence-card" key={url}><a href={url} target="_blank" rel="noreferrer"><img src={url} loading="lazy" alt={project.galleryCaptions?.[i]||project.name+' project image '+(i+1)}/></a>{project.galleryCaptions?.[i]&&<figcaption>{project.galleryCaptions[i]}</figcaption>}</figure>)}</div></section>}
        <ProjectEvidence project={project.id} />
        <Reveal>
          <section aria-labelledby="cs-results-heading">
            <h2 id="cs-results-heading">Results</h2>
            <p>{project.results}</p>{project.limitations&&<><h3>Challenges & limitations</h3><p>{project.limitations}</p></>}
          </section>
        </Reveal>

        <Reveal>
          <section aria-labelledby="cs-links-heading">
            <h2 id="cs-links-heading">Links</h2>
            <p className="case-links">
              {project.liveUrl ? (
                <a
                  className="btn"
                  href={project.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Visit live site <span className="btn-arrow" aria-hidden="true">↗</span>
                </a>
              ) : (
                <span className="case-no-link">No live site available.</span>
              )}
              {project.repoUrl ? (
                <a
                  className="btn btn-ghost"
                  href={project.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  View source on GitHub <span className="btn-arrow" aria-hidden="true">↗</span>
                </a>
              ) : (
                <span className="case-no-link">No public repository.</span>
              )}
            </p>
            <p className="case-link-note">External links open in a new tab.</p>
          </section>
        </Reveal>

        <nav className="case-nav" aria-label="More projects">
          {prev ? (
            <Link className="case-nav-link" to={`/work/${prev.slug}`}>
              <span className="case-nav-label">← Previous project</span>
              <span className="case-nav-name">{prev.name}</span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link className="case-nav-link case-nav-next" to={`/work/${next.slug}`}>
              <span className="case-nav-label">Next project →</span>
              <span className="case-nav-name">{next.name}</span>
            </Link>
          ) : (
            <span />
          )}
        </nav>
      </div>
    </article>
  )
}
