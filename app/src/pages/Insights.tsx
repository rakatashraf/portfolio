import Reveal from '../components/Reveal'
import { pillars, profile } from '../content'
import './Insights.css'
import '../components/buttons.css'

export default function Insights() {
  return (
    <>
      <section className="section page-head" aria-labelledby="insights-heading">
        <div className="wrap">
          <p className="eyebrow">Insights</p>
          <h1 id="insights-heading">Insights live on LinkedIn</h1>
          <p className="lede">
            Notes on product, data, AI and the work behind the flagship projects are published on
            LinkedIn. This page points there — it does not republish social posts as articles, and
            it lists no articles that do not exist.
          </p>
          <p>
            <a className="btn" href={profile.linkedin} target="_blank" rel="noreferrer">
              Read on LinkedIn <span className="btn-arrow" aria-hidden="true">↗</span>
            </a>
          </p>
          <p className="insights-note">External link — opens in a new tab.</p>
        </div>
      </section>

      <Reveal>
        <section className="section" aria-labelledby="insights-topics-heading">
          <div className="wrap">
            <h2 id="insights-topics-heading">What the writing covers</h2>
            <p>
              The writing follows the same four pillars as the rest of this site — the subjects
              the work itself is about:
            </p>
            <ul className="insights-topics">
              {pillars.map((pillar) => (
                <li key={pillar.id}>
                  <h3>{pillar.title}</h3>
                  <p>{pillar.short}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="section" aria-labelledby="insights-future-heading">
          <div className="wrap">
            <h2 id="insights-future-heading">On this site, in future</h2>
            <p>
              This Insights page is built to list articles when original writing is published
              here. Until then it stays empty rather than showing invented posts: every article
              listed here in future will be real writing, with its original publication date and
              a link to the source.
            </p>
            <p>
              For now, the current writing is on LinkedIn —{' '}
              <a href={profile.linkedin} target="_blank" rel="noreferrer">
                linkedin.com/in/rakatashraf1 <span aria-hidden="true">↗</span>
              </a>
              .
            </p>
          </div>
        </section>
      </Reveal>
    </>
  )
}
