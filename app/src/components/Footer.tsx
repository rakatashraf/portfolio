import { Link } from 'react-router-dom'
import { profile } from '../content'
import './Footer.css'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap-wide footer-inner">
        <div className="footer-brand">
          <p className="footer-name">{profile.name}</p>
          <p className="footer-tag">
            {profile.headline}
          </p>
          <p className="footer-loc">
            {profile.location} · {profile.availability}
          </p>
        </div>
        <nav aria-label="Footer">
          <ul className="footer-links">
            <li>
              <Link to="/work">Work</Link>
            </li>
            <li>
              <Link to="/services">Services</Link>
            </li>
            <li>
              <Link to="/about">About</Link>
            </li>
            <li>
              <Link to="/insights">Insights</Link>
            </li>
            <li>
              <Link to="/contact">Contact</Link>
            </li>
            {profile.cvUrl&&<li>
              <a href={profile.cvUrl} download="Rakat_Bin_Ashraf.pdf">
                Download CV
              </a>
            </li>}
          </ul>
        </nav>
        <div className="footer-social">
          <a href={profile.linkedin} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
          <a href={profile.github} target="_blank" rel="noreferrer">
            GitHub
          </a>
          <a href={profile.facebook} target="_blank" rel="noreferrer">
            Facebook
          </a>
          <a href={`mailto:${profile.email}`}>Email</a>
        </div>
      </div>
      <div className="wrap-wide footer-base">
        <p>© {new Date().getFullYear()} Rakat Bin Ashraf.</p>
        <p>Product · Business · Data · Technology</p>
      </div>
    </footer>
  )
}
