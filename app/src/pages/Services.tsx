import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import ServicesTabs from '../components/ServicesTabs'
import { profile } from '../content'
import './Services.css'

export default function Services() {
  return (
    <>
      <section className="section page-head" aria-labelledby="services-heading">
        <div className="wrap">
          <p className="eyebrow">Services &amp; Capabilities</p>
          <h1 id="services-heading">Four pillars of capability</h1>
          <p className="lede">
            Product thinking, business leadership, data and AI, and the technology to make ideas
            testable — demonstrated in real work. These are capabilities, not a list of paid
            services or client engagements: no clients, engagements or prices are claimed here.
          </p>
        </div>
      </section>

      <Reveal>
        <section className="section services-body" aria-label="Capability pillars">
          <div className="wrap">
            <ServicesTabs />
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="section" aria-labelledby="services-contact-heading">
          <div className="wrap">
            <h2 id="services-contact-heading">Start a conversation</h2>
            <p className="lede">
              If one of these pillars matches a problem you are working on, write to Rakat —
              every enquiry opens as an email draft in your own email app.
            </p>
            <p>
              <Link className="btn" to="/contact">
                Go to the contact page <span className="btn-arrow" aria-hidden="true">→</span>
              </Link>{' '}
              <a className="btn btn-ghost" href={`mailto:${profile.email}`}>
                {profile.email}
              </a>
            </p>
          </div>
        </section>
      </Reveal>
    </>
  )
}
