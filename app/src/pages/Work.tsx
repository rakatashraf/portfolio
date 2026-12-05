import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import ProjectVisual from '../components/ProjectVisual'
import { projects } from '../content'
import './Work.css'

export default function Work() {
  return (
    <section className="section page-head" aria-labelledby="work-heading">
      <div className="wrap">
        <p className="eyebrow">Work</p>
        <h1 id="work-heading">Selected projects</h1>
        <p className="lede">
          Three projects, each taken from a real problem through research, modelling and a working
          product — with a full case study for each.
        </p>
        <Reveal>
          <ul className="project-grid">
            {projects.map((project) => (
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
