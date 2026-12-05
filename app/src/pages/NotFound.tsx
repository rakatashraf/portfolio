import { Link } from 'react-router-dom'
import './NotFound.css'
import '../components/buttons.css'

export default function NotFound() {
  return (
    <section className="section page-head not-found" aria-labelledby="not-found-heading">
      <div className="wrap">
        <p className="eyebrow">404</p>
        <h1 id="not-found-heading">This page does not exist</h1>
        <p className="lede">
          The address may have changed, or the page was never here. The work, the background and
          the contact page are all one click away.
        </p>
        <p className="hero-actions">
          <Link className="btn" to="/">
            Back to home <span className="btn-arrow" aria-hidden="true">→</span>
          </Link>
          <Link className="btn btn-ghost" to="/work">
            View the work
          </Link>
          <Link className="btn btn-ghost" to="/contact">
            Contact Rakat
          </Link>
        </p>
      </div>
    </section>
  )
}
