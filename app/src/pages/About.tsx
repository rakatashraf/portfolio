import { useState } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import SectionHead from '../components/SectionHead'
import RecognitionPaper from '../components/RecognitionPaper'
import {
  achievements,
  certifications,
  coursework,
  education,
  experiences,
  profile,
  projects,
  professionalGoals,
  researchInterests,
  researchItems,
  skillGroups,
} from '../content'
import './About.css'
import { credentialDocuments } from '../editorial'
import '../components/buttons.css'

export default function About() {
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [selectedCategory, setSelectedCategory] = useState(skillGroups[0]?.category??'')
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null)

  const toggleRole = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const activeGroup =
    skillGroups.find((g) => g.category === selectedCategory) ?? skillGroups[0] ?? {category:'Skills',items:[]}

  const normalized = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '')
  const skillKey = normalized(selectedSkill ?? '')
  const matches = (value: string) => Boolean(skillKey) && normalized(value).includes(skillKey)
  const skillProjects = projects.filter((p) => p.technologies.some(matches) || p.features.some(matches) || matches(p.methodology))
  const skillRoles = experiences.filter((role) => role.skills.some(matches) || role.responsibilities.some(matches))

  return (
    <>
      <section className="section page-head" aria-labelledby="about-heading">
        <div className="wrap">
          <p className="eyebrow">About</p>
          <h1 id="about-heading">{profile.name}</h1>
          <p className="lede">{profile.intro}</p>
        </div>
      </section>

      {/* Bio — light editorial section */}
      <Reveal>
        <section className="section section-light" aria-labelledby="about-bio-heading">
          <div className="wrap about-bio-grid">
            {profile.photoUrl&&<img
              loading="lazy"
              className="about-photo"
              src={profile.photoUrl}
              alt="Portrait of Rakat Bin Ashraf"
              width={480}
              height={600}
            />}
            <div>
              <h2 id="about-bio-heading">Professional introduction</h2>
              <p>{profile.bio}</p>
              <p>
                Based in {profile.location}. {profile.availability}.
              </p>
              <p>
                <a className="btn" href={`mailto:${profile.email}`}>
                  Email Rakat <span className="btn-arrow" aria-hidden="true">→</span>
                </a>{' '}
                {profile.cvUrl&&<a className="btn btn-ghost" href={profile.cvUrl} download="Rakat_Bin_Ashraf.pdf">
                  Download CV
                </a>}
              </p>
            </div>
          </div>
        </section>
      </Reveal>

      {/* Education */}
      <Reveal>
        <section className="section" aria-labelledby="about-education-heading">
          <div className="wrap">
            <SectionHead eyebrow="Education" title="Studying, and building alongside it" />
            <h3 id="about-education-heading" className="sr-only">
              Education
            </h3>
            <article className="education-card">
              <h3>{education.degree}</h3>
              <p className="education-institution">{education.institution}</p>
              <p className="education-dates">{education.dates}</p>
              <p>{education.note}</p>
              <h4>Coursework</h4>
              <ul className="chip-list">
                {coursework.map((course) => (
                  <li key={course}>{course}</li>
                ))}
              </ul>
            </article>
          </div>
        </section>
      </Reveal>

      {/* Experience — full timeline, chronological (earliest first) */}
      <Reveal>
        <section className="section" id="experience" aria-labelledby="about-experience-heading">
          <div className="wrap">
            <SectionHead
              eyebrow="Experience"
              title="Professional experience"
              lede="Seven roles, earliest first — from graphics and startup leadership to product design, business development and student-organisation leadership."
            />
            <h3 id="about-experience-heading" className="sr-only">
              Experience timeline
            </h3>
            <ol className="timeline-full">
              {experiences.map((role) => {
                const isOpen = expanded.has(role.id)
                return (
                  <li key={role.id}>
                    <p className="timeline-dates">
                      {role.dates}
                      {role.current ? ' · Current' : ''}
                    </p>
                    <h3>{role.title}</h3>
                    <p className="timeline-org">{role.organization}</p>
                    {role.photoUrl&&<img className="experience-photo" src={role.photoUrl} alt={role.organization} loading="lazy"/>}
                    <p>{role.summary}</p>
                    <button
                      type="button"
                      className="timeline-toggle"
                      aria-expanded={isOpen}
                      aria-controls={`role-detail-${role.id}`}
                      onClick={() => toggleRole(role.id)}
                    >
                      {isOpen ? 'Hide details' : 'Show details'}
                    </button>
                    {isOpen && (
                      <div id={`role-detail-${role.id}`} className="role-detail">
                        <h4>Responsibilities</h4>
                        <ul>
                          {role.responsibilities.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                        {role.achievements.length > 0 && (
                          <>
                            <h4>Notable</h4>
                            <ul>
                              {role.achievements.map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          </>
                        )}
                        <h4>Skills used</h4>
                        <ul className="chip-list">
                          {role.skills.map((skill) => (
                            <li key={skill}>{skill}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </li>
                )
              })}
            </ol>
          </div>
        </section>
      </Reveal>

      {/* Skills explorer — no percentages */}
      <Reveal>
        <section className="section" id="skills" aria-labelledby="about-skills-heading">
          <div className="wrap">
            <SectionHead
              eyebrow="Skills & Tools"
              title="Skills explorer"
              lede="Four categories. Select a category, then select a skill to see where it sits. No proficiency percentages are claimed — the work is the evidence."
            />
            <h3 id="about-skills-heading" className="sr-only">
              Skills explorer
            </h3>
            <div className="skills-category-row" role="group" aria-label="Skill categories">
              {skillGroups.map((group) => (
                <button
                  key={group.category}
                  type="button"
                  className={`skills-category-btn${group.category === selectedCategory ? ' is-selected' : ''}`}
                  aria-pressed={group.category === selectedCategory}
                  onClick={() => {
                    setSelectedCategory(group.category)
                    setSelectedSkill(null)
                  }}
                >
                  {group.category}
                </button>
              ))}
            </div>
            <ul className="chip-list skills-chips" aria-label={`${activeGroup.category} skills`}>
              {activeGroup.items.map((skill) => (
                <li key={skill}>
                  <button
                    type="button"
                    className={`skill-chip${selectedSkill === skill ? ' is-selected' : ''}`}
                    aria-pressed={selectedSkill === skill}
                    onClick={() => setSelectedSkill(skill === selectedSkill ? null : skill)}
                  >
                    {skill}
                  </button>
                </li>
              ))}
            </ul>
            {selectedSkill && (
              <p className="skill-detail" role="status">
                <strong>{selectedSkill}</strong> · {activeGroup.category}
              </p>
            )}
            {selectedSkill && (
              <div className="skill-evidence" aria-label="Related work">
                {skillProjects.length > 0 && <ul>{skillProjects.map((project) => <li key={project.id}><Link to={'/work/' + project.slug}>{project.name}</Link> — {project.tagline}</li>)}</ul>}
                {skillRoles.length > 0 && <ul>{skillRoles.map((role) => <li key={role.id}><strong>{role.organization}</strong> · {role.title}</li>)}</ul>}
                {!skillProjects.length && !skillRoles.length && <p>Listed in my toolkit; a specific project example is not available yet.</p>}
              </div>
            )}
          </div>
        </section>
      </Reveal>

      {/* Research + interests */}
      <Reveal>
        <section className="section" aria-labelledby="about-research-heading">
          <div className="wrap">
            <SectionHead
              eyebrow="Research & Interests"
              title="Research, in progress and in review"
              lede="A thesis in progress and an unpublished manuscript — presented exactly as they are."
            />
            <h3 id="about-research-heading" className="sr-only">
              Research and interests
            </h3>
            <ul className="research-full-list">
              {researchItems.map((item) => (
                <li key={item.title}>
                  <p className="research-kind">{item.kind}</p>
                  <h3>{item.title}</h3>
                  <p>{item.detail}</p>
                </li>
              ))}
            </ul>
            <h3 className="about-subhead">Research interests</h3>
            <ul className="chip-list">
              {researchInterests.map((interest) => (
                <li key={interest}>{interest}</li>
              ))}
            </ul>
          </div>
        </section>
      </Reveal>

      {/* Vision & mission */}
      <Reveal>
        <section className="section" aria-labelledby="about-vision-heading">
          <div className="wrap">
            <SectionHead eyebrow="Vision & Mission" title="Where the work is heading" />
            <h3 id="about-vision-heading" className="sr-only">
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

      {/* Achievements + certifications */}
      <Reveal>
        <section className="section" aria-labelledby="about-achievements-heading">
          <div className="wrap">
            <SectionHead
              eyebrow="Achievements & Certifications"
              title="Verified recognition"
              lede="Competition results, awards and certifications — with verification links where one exists."
            />
            <h3 id="about-achievements-heading" className="sr-only">
              Achievements and certifications
            </h3>
            <RecognitionPaper />
            <h3 className="about-subhead">Achievements</h3>
            <ol className="achievements-list">
              {achievements.map((achievement) => (
                <li key={achievement.title}>
                  <p className="achievement-date">{achievement.date || '—'}</p>
                  <h3>{achievement.title}</h3>
                  <p className="achievement-org">{achievement.org}</p>
                  <p>{achievement.detail}</p>{achievement.documentUrl&&<a href={achievement.documentUrl} target="_blank" rel="noreferrer">View evidence ↗</a>}
                </li>
              ))}
            </ol>
            <h3 className="about-subhead">Certifications</h3>
            <ul className="cert-list">
              {certifications.map((cert) => (
                <li key={cert.title}>
                  <h3>{cert.title}</h3>
                  <p>
                    {cert.issuer} · {cert.platform}
                    {cert.date ? ` · ${cert.date}` : ''}
                  </p>
                  {(cert.documentUrl||credentialDocuments[cert.title]) && <p><a href={cert.documentUrl||credentialDocuments[cert.title]} target="_blank" rel="noreferrer">View certificate document ↗</a></p>}
                  {cert.verifyUrl ? (
                    <a href={cert.verifyUrl} target="_blank" rel="noreferrer">
                      Verify on Coursera <span aria-hidden="true">↗</span>
                    </a>
                  ) : (
                    <p className="cert-note">No verification link available.</p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </Reveal>
    </>
  )
}
