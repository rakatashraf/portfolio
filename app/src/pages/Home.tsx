import { useState } from 'react'
import { Link } from 'react-router-dom'
import Nexus from '../components/Nexus'
import ProjectVisual from '../components/ProjectVisual'
import Reveal from '../components/Reveal'
import SectionHead from '../components/SectionHead'
import ServicesTabs from '../components/ServicesTabs'
import {
  achievements,
  experiences,
  pillars,
  profile,
  projects,
  professionalGoals,
  researchInterests,
  researchItems,
  skillGroups,
  type PillarId,
} from '../content'
import './Home.css'
import '../components/buttons.css'

/** Experience preview: the two current roles plus the most recent dated role. */
const experiencePreview = ['exp-hult', 'exp-brainbee', 'exp-manydial']
  .map((id) => experiences.find((e) => e.id === id))
  .filter((e): e is (typeof experiences)[number] => Boolean(e))

export default function Home() {
  // The hero Nexus and the Services tabs share one selection: clicking a
  // 3D form selects the pillar and scrolls to its panel below.
  const [pillar, setPillar] = useState<PillarId>('product')

  const handleNexusSelect = (id: string) => {
    setPillar(id as PillarId)
  }

  return (
    <>
      {/* 1 — Hero */}
      <section className="hero" aria-labelledby="hero-heading">
        <div className="wrap-wide hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">{profile.role}</p>
            <h1 id="hero-heading">{profile.name}</h1>
            <p className="hero-headline">{profile.headline}</p>
            <p className="hero-intro">{profile.intro}</p>
            <p className="hero-actions">
              <Link className="btn" to="/work">
                Explore Work <span className="btn-arrow" aria-hidden="true">→</span>
              </Link>
              <Link className="btn btn-ghost" to="/contact">
                Let&rsquo;s Collaborate <span className="btn-arrow" aria-hidden="true">→</span>
              </Link>
            </p>
            <p className="hero-availability">
              <span aria-hidden="true">●</span> {profile.location} · {profile.availability}
            </p>
          </div>
          <div className="hero-nexus">
            <Nexus activePillar={pillar} onSelectPillar={handleNexusSelect} />
            <a className="nexus-explore" href="#home-services">Explore {pillars.find((p) => p.id === pillar)?.title} <span aria-hidden="true">↓</span></a>
          </div>
        </div>
        <div className="wrap proof-rail" aria-label="Selected professional evidence">
          <Link to="/work/lupus-cortex"><strong>Urban intelligence</strong><span>BAUET Tech Fair · 2nd runner-up</span></Link>
          <Link to="/work/agrifusion-bd"><strong>Agricultural intelligence</strong><span>NASA HLS + SMAP · Bangladesh</span></Link>
          <Link to="/about#experience"><strong>Leadership &amp; operations</strong><span>Hult Prize at BAUET</span></Link>
        </div>
      </section>

      {/* 2 — Professional introduction */}
      <Reveal>
        <section className="section section-light" aria-labelledby="home-about-heading">
          <div className="wrap home-about-grid">
            <img
              loading="lazy"
              className="home-photo"
              src={profile.photoUrl}
              alt="Portrait of Rakat Bin Ashraf"
              width={480}
              height={600}
            />
            <div>
              <SectionHead
                eyebrow="Introduction"
                title="Product, data and AI — in service of people"
                lede={profile.bio}
                id="home-about-heading"
              />
              <p>My approach connects research, practical execution and the needs of the people a product serves.</p>
              <Link className="btn btn-ghost" to="/about">
                More about Rakat <span className="btn-arrow" aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>
      </Reveal>

      {/* 3 — Services preview */}
      <Reveal>
        <section className="section" id="home-services" aria-labelledby="home-services-heading">
          <div className="wrap">
            <SectionHead
              eyebrow="Capabilities"
              title="Four pillars, one practice"
              lede="Capabilities demonstrated in real work — product thinking, business leadership, data and AI, and the technology to make ideas testable."
            />
            <h3 id="home-services-heading" className="sr-only">
              Services and capabilities
            </h3>
            <ServicesTabs compact selected={pillar} onSelect={setPillar} />
          </div>
        </section>
      </Reveal>

      {/* 4 — Selected work */}
      <Reveal>
        <section className="section" aria-labelledby="home-work-heading">
          <div className="wrap">
            <SectionHead
              eyebrow="Selected Work"
              title="Flagship projects"
              lede="Three projects, taken from a real problem through research, modelling and a working product."
            />
            <h3 id="home-work-heading" className="sr-only">
              Selected work
            </h3>
            <ul className="project-grid">
              {projects.map((project) => (
                <li key={project.id} className="project-card">
                  <ProjectVisual project={project.id} />
                  <p className="project-status">
                    <span className="status-chip">{project.status}</span>
                  </p>
                  <h3>
                    <Link to={`/work/${project.slug}`}>{project.name}</Link>
                  </h3>
                  <p className="project-tagline">{project.tagline}</p>
                  <p className="project-overview">{project.problem}</p>
                  <ul className="tech-list" aria-label="Technologies">
                    {project.technologies.slice(0, 4).map((tech) => (
                      <li key={tech}>{tech}</li>
                    ))}
                  </ul>
                  <Link className="project-link" to={`/work/${project.slug}`}>
                    Read the case study <span aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </Reveal>

      {/* 5 — Experience preview */}
      <Reveal>
        <section className="section" aria-labelledby="home-experience-heading">
          <div className="wrap">
            <SectionHead
              eyebrow="Experience"
              title="Leadership and delivery, in practice"
              lede="Startup operations, product design, business development and student-organisation leadership."
            />
            <h3 id="home-experience-heading" className="sr-only">
              Experience preview
            </h3>
            <ol className="timeline-excerpt">
              {experiencePreview.map((role) => (
                <li key={role.id}>
                  <p className="timeline-dates">{role.dates}</p>
                  <h3>{role.title}</h3>
                  <p className="timeline-org">{role.organization}</p>
                  <p>{role.summary}</p>
                </li>
              ))}
            </ol>
            <Link className="btn btn-ghost" to="/about#experience">
              Full experience timeline <span className="btn-arrow" aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      </Reveal>

      {/* 6 — Skills preview */}
      <Reveal>
        <section className="section" aria-labelledby="home-skills-heading">
          <div className="wrap">
            <SectionHead
              eyebrow="Skills & Tools"
              title="A working toolkit, not a checklist"
              lede="Technical, analytical, business and design skills connected to real project and professional experience."
            />
            <h3 id="home-skills-heading" className="sr-only">
              Skills preview
            </h3>
            <ul className="skill-preview-grid">
              {skillGroups.map((group) => (
                <li key={group.category}>
                  <Link to="/about#skills" className="skill-preview-card">
                    <h3>{group.category}</h3>
                    <p>{group.items.slice(0, 3).join(' · ')}</p>
                    <p className="skill-count">
                      {group.items.length} skills <span aria-hidden="true">→</span>
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </Reveal>

      {/* 7 — Research preview */}
      <Reveal>
        <section className="section" aria-labelledby="home-research-heading">
          <div className="wrap">
            <SectionHead
              eyebrow="Research & Interests"
              title="Questions worth working on"
              lede="A thesis in progress and an unpublished manuscript, alongside nine research interests that shape the work."
            />
            <h3 id="home-research-heading" className="sr-only">
              Research preview
            </h3>
            <ul className="research-list">
              {researchItems.map((item) => (
                <li key={item.title}>
                  <p className="research-kind">{item.kind}</p>
                  <h3>{item.title}</h3>
                  <p>{item.detail}</p>
                </li>
              ))}
            </ul>
            <ul className="interest-chips" aria-label="Research interests">
              {researchInterests.map((interest) => (
                <li key={interest}>{interest}</li>
              ))}
            </ul>
            <Link className="btn btn-ghost" to="/about">
              Research and interests in full <span className="btn-arrow" aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      </Reveal>

      {/* 8 — Vision & mission (brand positioning copy, not quotations) */}
      <Reveal>
        <section className="section section-light" aria-labelledby="home-vision-heading">
          <div className="wrap home-vision">
            <SectionHead eyebrow="Vision & Mission" title="Where the work is heading" />
            <h3 id="home-vision-heading" className="sr-only">
              Vision and mission
            </h3>
            <div className="vision-grid">
              <article>
                <h3>Vision</h3>
                <p>{profile.vision}</p>
              </article>
              <article>
                <h3>Mission</h3>
                <p>{profile.mission}</p>
              </article>
              <article>
                <h3>How I work</h3>
                <p>{profile.philosophy}</p>
              </article>
            </div>
            <div className="professional-goals"><h3>Professional direction</h3><ol>{professionalGoals.map((goal) => <li key={goal.title}><strong>{goal.title}</strong><span>{goal.detail}</span></li>)}</ol></div>
          </div>
        </section>
      </Reveal>

      {/* 9 — Achievements preview */}
      <Reveal>
        <section className="section" aria-labelledby="home-achievements-heading">
          <div className="wrap">
            <SectionHead
              eyebrow="Achievements"
              title="Recognised work"
              lede="Competition results and awards from the flagship projects and student-organisation work."
            />
            <h3 id="home-achievements-heading" className="sr-only">
              Achievements preview
            </h3>
            <ol className="achievements-list">
              {achievements.map((achievement) => (
                <li key={achievement.title}>
                  <p className="achievement-date">{achievement.date || '—'}</p>
                  <h3>{achievement.title}</h3>
                  <p className="achievement-org">{achievement.org}</p>
                  <p>{achievement.detail}</p>
                </li>
              ))}
            </ol>
            <Link className="btn btn-ghost" to="/about">
              Achievements and certifications <span className="btn-arrow" aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      </Reveal>

      {/* 10 — Insights teaser (no invented articles) */}
      <Reveal>
        <section className="section" aria-labelledby="home-insights-heading">
          <div className="wrap">
            <SectionHead
              eyebrow="Insights"
              title="Writing, where it lives"
              lede="Explore my perspectives on product, data, AI and technology through my professional profiles."
            />
            <h3 id="home-insights-heading" className="sr-only">
              Insights teaser
            </h3>
            <p>
              <a
                className="btn"
                href={profile.linkedin}
                target="_blank"
                rel="noreferrer"
              >
                Read on LinkedIn <span className="btn-arrow" aria-hidden="true">→</span>
              </a>
            </p>
            <p>
              <Link to="/insights">Explore topics and follow my writing</Link>
            </p>
          </div>
        </section>
      </Reveal>

      {/* 11 — Contact CTA */}
      <Reveal>
        <section className="section home-contact-cta" aria-labelledby="home-contact-heading">
          <div className="wrap">
            <SectionHead
              eyebrow="Contact"
              title="Let's build something useful"
              lede="Open to discussing product, technology and research opportunities. Connect by email or LinkedIn."
            />
            <h3 id="home-contact-heading" className="sr-only">
              Contact
            </h3>
            <p className="hero-actions">
              <Link className="btn" to="/contact">
                Get in touch <span className="btn-arrow" aria-hidden="true">→</span>
              </Link>
              <a className="btn btn-ghost" href={`mailto:${profile.email}`}>
                {profile.email}
              </a>
            </p>
            <p className="pillars-note">
              {pillars.map((pillar) => pillar.title).join(' · ')}
            </p>
          </div>
        </section>
      </Reveal>
    </>
  )
}
