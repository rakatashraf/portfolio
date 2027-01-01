import { useState } from 'react'
import { Link } from 'react-router-dom'

const stops = [
  { to: '/work', label: 'Projects' },
  { to: '/about#experience', label: 'Experience' },
  { to: '/about#skills', label: 'Skills' },
  { to: '/contact', label: 'Contact' },
]

export default function Guide() {
  const [open, setOpen] = useState(false)
  return (
    <aside className="guide-inline" aria-label="Optional portfolio guide">
      <div className="wrap guide-inner">
        <div className="guide-head">
          <strong className="guide-title">Need a quick tour?</strong>
          <button
            className="guide-toggle"
            aria-expanded={open}
            aria-controls="guide-links"
            onClick={() => setOpen(!open)}
          >
            {open ? 'Close guide' : 'Explore with me →'}
          </button>
        </div>
        <nav id="guide-links" className="guide-links" aria-label="Quick tour" hidden={!open}>
          {stops.map((stop, i) => (
            <Link key={stop.to} to={stop.to}>
              <span className="guide-stop-index" aria-hidden="true">
                0{i + 1}
              </span>
              <span className="guide-stop-label">
                {stop.label}
                <span className="guide-stop-arrow" aria-hidden="true">
                  →
                </span>
              </span>
            </Link>
          ))}
        </nav>
      </div>
    </aside>
  )
}
