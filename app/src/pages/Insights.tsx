import { Link } from 'react-router-dom'
import { pillars, profile, researchItems } from '../content'
import { publishedInsights } from '../editorial'
import './Insights.css'
import '../components/buttons.css'

export default function Insights() {
  return (
    <>
      <section className="section page-head" aria-labelledby="insights-heading">
        <div className="wrap">
          <p className="eyebrow">Insights</p>
          <h1 id="insights-heading">Ideas I’m exploring</h1>
          <p className="lede">Follow my professional perspectives and interests across product, business, data and technology.</p>
          <p className="hero-actions">
            <a className="btn" href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn <span aria-hidden="true">↗</span></a>
            <a className="btn btn-ghost" href={profile.facebook} target="_blank" rel="noreferrer">Facebook <span aria-hidden="true">↗</span></a>
          </p>
        </div>
      </section>
      {publishedInsights.length > 0 && <section className="section"><div className="wrap"><h2>Published writing</h2><ul className="research-list">{publishedInsights.map((item) => <li key={item.slug}><p className="research-kind">{item.date}</p><h3><Link to={'/insights/' + item.slug}>{item.title}</Link></h3><p>{item.summary}</p></li>)}</ul></div></section>}
      <section className="section"><div className="wrap">
        <h2>Topics of interest</h2>
        <ul className="insights-topics">{pillars.map((p) => <li key={p.id}><h3>{p.title}</h3><p>{p.short}</p></li>)}</ul>
      </div></section>
      <section className="section"><div className="wrap">
        <h2>Research in progress</h2>
        <ul className="research-list">{researchItems.map((item) => <li key={item.title}><p className="research-kind">{item.kind}</p><h3>{item.title}</h3><p>{item.detail}</p></li>)}</ul>
        <Link className="btn btn-ghost" to="/about">More about my research <span aria-hidden="true">→</span></Link>
      </div></section>
    </>
  )
}
