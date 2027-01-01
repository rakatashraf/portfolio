import {lazy,Suspense} from 'react'
const LivingWorld=lazy(()=>import('../components/LivingWorld'))
import {Link} from 'react-router-dom'
import {profile,education,experiences,projects,pillars,skillGroups,researchItems,researchInterests,certifications,coursework,achievements,professionalGoals} from '../content'
import {credentialDocuments,publishedInsights} from '../editorial'
import ProjectVisual from '../components/ProjectVisual'
import ServicesTabs from '../components/ServicesTabs'
import Guide from '../components/Guide'
import OrganizationIdentity from '../components/OrganizationIdentity'
import './Home.css'
import '../components/buttons.css'
export default function Home(){
 // This extension is aligned to the original headshot only. A new Studio photo
 // must always stand on its own, without the previous person's silhouette.
 const extended = profile.photoUrl === '/portfolio/assets/rakat-photo.png'
 const nameParts = profile.name.trim().split(/\s+/)
 const lastName = nameParts.pop()
 return <>
 <section className="editorial-hero cinematic-hero" data-home-tone="portrait" aria-labelledby="hero-title">
  <canvas className="constellation-field" data-ambient="true" aria-hidden="true"/>
  <div className="wrap portrait-heading">
   <p className="hero-role">{profile.role}</p>
   <h1 id="hero-title">{nameParts.length ? nameParts.join(' ')+' ' : ''}<em>{lastName}</em></h1>
  </div>
  <div className={'portrait-stage'+(profile.photoUrl?'':' without-photo')}>
   <div className="wrap portrait-layout">
    {profile.photoUrl && <figure className={'editorial-portrait'+(extended?' is-extended':'')}>
     {extended && <img className="portrait-extension" src={import.meta.env.BASE_URL+'assets/home-portrait.webp'}
      alt="" width={1122} height={1402} fetchPriority="high"/>}
     <img className="portrait-photo" src={profile.photoUrl} alt={'Portrait of '+profile.name}
      width={800} height={800} fetchPriority="high"/>
    </figure>}
    <div className="portrait-summary">
     <h2>{profile.headline}</h2>
     <p className="portrait-intro">{profile.intro}</p>
     <Link className="btn glass-ai" to="/work">View selected work <span aria-hidden="true">↗</span></Link>
    </div>
    <div className="portrait-contact">
     <p className="portrait-location">{profile.location}</p>
     <p className="portrait-status">{profile.availability}</p>
     <Link className="text-action" to="/contact">Get in touch <span aria-hidden="true">↗</span></Link>
    </div>
   </div>
  </div>
 </section>
 <section className="section" id="featured-projects" aria-labelledby="featured-title" data-home-tone="deep"><canvas className="constellation-field" data-ambient="true" aria-hidden="true"/><div className="wrap"><div className="editorial-section-head"><div><h2 id="featured-title">Selected product work</h2></div><Link className="text-action" to="/work">All projects →</Link></div><div className="featured-list">{projects.slice(0,4).map((p,i)=><article className="featured-project" key={p.id}><div className="featured-media"><ProjectVisual project={p.id}/></div><div className="featured-copy"><p className="mono-label">0{i+1} / {p.status}</p><h3><Link to={'/work/'+p.slug}>{p.name}</Link></h3><p className="project-tagline">{p.tagline}</p><p>{p.problem}</p><dl className="feature-facts"><div><dt>Audience</dt><dd>{p.audience}</dd></div><div><dt>Contribution</dt><dd>{p.role}</dd></div><div><dt>Outcome</dt><dd>{p.results}</dd></div></dl><ul className="tech-list">{p.technologies.slice(0,4).map(t=><li key={t}>{t}</li>)}</ul><div className="hero-actions"><Link className="btn btn-ghost" to={'/work/'+p.slug}>Read case study →</Link>{p.liveUrl&&<a href={p.liveUrl} target="_blank" rel="noreferrer">Live demo ↗</a>}{p.repoUrl&&<a href={p.repoUrl} target="_blank" rel="noreferrer">GitHub ↗</a>}</div></div></article>)}</div></div></section>
 <Guide/>
 <section className="section snapshot" aria-labelledby="snapshot-title" data-home-tone="sage"><canvas className="constellation-field" data-ambient="true" aria-hidden="true"/><div className="wrap"><h2 id="snapshot-title">Professional snapshot</h2><p className="lede snapshot-bio">{profile.bio}</p><div className="snapshot-grid"><article><span>Education</span><h3>{education.institution}</h3><p>{education.degree}</p></article><article><span>Experience</span><h3>{experiences.length} professional roles</h3><p>{experiences.filter(e=>e.current).map(e=>e.organization).join(' · ')||'Explore professional experience'}</p></article><article><span>Focus</span><h3>Technology and business</h3><p>{pillars.map(p=>p.title).join(' · ')}</p></article></div><Link className="text-action" to="/about">Explore my background →</Link></div></section>
 <section className="section section-light" id="home-services" data-home-tone="teal"><canvas className="constellation-field" data-ambient="true" aria-hidden="true"/><div className="wrap"><h2>Four connected disciplines</h2><p className="lede">Explore capabilities demonstrated through projects, professional roles and learning.</p><ServicesTabs/></div></section>
 <section className="section" id="home-experience" data-home-tone="white"><div className="wrap"><div className="editorial-section-head"><div><h2>Experience & leadership</h2></div><Link className="text-action" to="/about#experience">Full timeline →</Link></div><ol className="editorial-timeline">{experiences.map(e=><li key={e.id}><div><p className="mono-label">{e.dates}</p><p className="muted">{e.category||'Experience'}{e.current?' · Current':''}</p></div><div><h3>{e.title}</h3><OrganizationIdentity name={e.organization} website={e.organizationWebsite} logo={e.organizationLogoUrl}/><p>{e.summary}</p>{e.skills.length>0&&<ul className="tech-list" aria-label="Skills used">{e.skills.map((skill,i)=><li key={i}>{skill}</li>)}</ul>}<details><summary>Responsibilities and accomplishments</summary><ul>{e.responsibilities.concat(e.achievements).map((s,i)=><li key={i}>{s}</li>)}</ul></details></div></li>)}</ol></div></section>
 <section className="section section-light" id="home-skills" data-home-tone="mist"><canvas className="constellation-field" data-ambient="true" aria-hidden="true"/><div className="wrap"><h2>A multidisciplinary toolkit</h2><div className="editorial-skill-grid">{skillGroups.map(g=><article key={g.category}><h3>{g.category}</h3><ul className="tech-list">{g.items.map(s=><li key={s}>{s}</li>)}</ul></article>)}</div><Link to="/about#skills" className="text-action">Explore skills and evidence →</Link></div></section>
 <section className="section research-editorial" id="home-research" data-home-tone="pine"><canvas className="constellation-field" data-ambient="true" aria-hidden="true"/><div className="wrap"><h2>Research & intellectual interests</h2><div className="research-list">{researchItems.map(r=><article key={r.title}><p className="mono-label">{r.kind}</p><h3>{r.title}</h3><p>{r.detail}</p></article>)}</div><h3>Research interests</h3><ul className="tech-list">{researchInterests.map(r=><li key={r}>{r}</li>)}</ul></div><Suspense fallback={<div className="living-world living-loading" aria-hidden="true"/>}><LivingWorld/></Suspense></section>
 <section className="section section-light" id="home-education" data-home-tone="white"><div className="wrap"><h2>Learning and applied knowledge</h2><div className="education-split"><div><h3>{education.degree}</h3><p>{education.institution}</p><p>{education.dates}</p><p>{education.note}</p><ul className="tech-list">{coursework.map(c=><li key={c}>{c}</li>)}</ul></div><div><h3>Certifications</h3><ul className="credential-list">{certifications.map(c=><li key={c.title}><strong>{c.title}</strong><span>{c.issuer} · {c.platform}{c.date?' · '+c.date:''}</span>{(c.documentUrl||credentialDocuments[c.title]||c.verifyUrl)&&<a href={c.documentUrl||credentialDocuments[c.title]||c.verifyUrl||undefined} target="_blank" rel="noreferrer">View credential ↗</a>}</li>)}</ul></div></div></div></section>
 <section className="section" id="home-achievements" data-home-tone="sage"><canvas className="constellation-field" data-ambient="true" aria-hidden="true"/><div className="wrap"><h2>Achievements</h2><ol className="editorial-timeline recognition-list">{achievements.map(a=><li key={a.title}><p className="mono-label">{a.date||'Recognition'}</p><div><h3>{a.title}</h3><p className="org">{a.org}</p><p>{a.detail}</p>{a.documentUrl&&<a href={a.documentUrl} target="_blank" rel="noreferrer">Evidence ↗</a>}</div></li>)}</ol></div></section>
 <section className="section section-light" id="home-direction" data-home-tone="deep"><canvas className="constellation-field" data-ambient="true" aria-hidden="true"/><div className="wrap"><h2>How I approach the work</h2><div className="snapshot-grid"><article><h3>Vision</h3><p>{profile.vision}</p></article><article><h3>Mission</h3><p>{profile.mission}</p></article><article><h3>Working philosophy</h3><p>{profile.philosophy}</p></article></div>{professionalGoals.length>0&&<ul className="direction-list">{professionalGoals.map(g=><li key={g.title}><strong>{g.title}</strong> — {g.detail}</li>)}</ul>}{publishedInsights.length>0&&<Link to="/insights">Read my latest insights →</Link>}</div></section>
 <section className="section dark-surface cinematic-contact" data-home-tone="hero" id="home-contact"><canvas className="constellation-field" data-ambient="true" aria-hidden="true"/><div className="wrap contact-editorial"><div><h2>Let’s build something useful.</h2><p className="lede">{profile.availability}</p></div><div className="hero-actions"><Link className="btn glass-ai" to="/contact">Write a message ↗</Link>{profile.linkedin&&<a className="btn btn-ghost" href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>}{profile.github&&<a className="btn btn-ghost" href={profile.github} target="_blank" rel="noreferrer">GitHub</a>}{profile.cvUrl&&<a className="btn btn-ghost" href={profile.cvUrl} download>Download CV</a>}</div></div></section>
 </>
}

