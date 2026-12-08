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
          <h1 id="services-heading">Four professional capabilities</h1>
          <p className="lede">
            Explore the problems I can help address, the approaches I use and potential collaboration deliverables — across product, business, data and technology.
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
              If one of these capabilities matches a problem you are working on, let's discuss the scope, goals and next steps.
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
