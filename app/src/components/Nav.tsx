import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { navLinks, profile } from '../content'
import './Nav.css'

export default function Nav() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`site-nav${scrolled ? ' is-scrolled' : ''}`}>
      <div className="wrap-wide nav-inner">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">
            R
          </span>
          <span className="brand-name">{profile.name}</span>
          <span className="brand-tag">{profile.role}</span>
        </Link>

        <nav aria-label="Primary">
          <button
            className="nav-toggle"
            type="button"
            aria-expanded={open}
            aria-controls="primary-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
            <span aria-hidden="true" className="nav-toggle-bars">
              <span />
              <span />
              <span />
            </span>
          </button>
          <ul id="primary-menu" className={`nav-list${open ? ' is-open' : ''}`}>
            {navLinks.map((l) => (
              <li key={l.to}>
                <NavLink
                  to={l.to}
                  end={l.to === '/'}
                  className={({ isActive }) => (isActive ? 'is-active' : undefined)}
                >
                  {l.label}
                </NavLink>
              </li>
            ))}
            {profile.cvUrl&&<li>
              <a
                className="btn btn-small"
                href={profile.cvUrl}
                download="Rakat_Bin_Ashraf.pdf"
              >
                Download CV
              </a>
            </li>}
          </ul>
        </nav>
      </div>
    </header>
  )
}
