import { useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import { pillars, profile, type PillarId } from '../content'
import './ServicesTabs.css'
import './buttons.css'

type ServicesTabsProps = {
  /** Compact preview (home page): shorter panels, no inquiry button. */
  compact?: boolean
  /** Pillar selected on first render. Defaults to the first pillar. */
  defaultSelected?: PillarId
  /** Controlled selection (e.g. driven by the hero Nexus). When provided, the parent owns the state. */
  selected?: PillarId
  /** Called whenever the selection changes (tab click/keyboard or external control). */
  onSelect?: (id: PillarId) => void
}

/**
 * Accessible four-pillar tabs (Vanta-Rift-style interaction pattern,
 * own content). Roving tabindex + arrow-key navigation, automatic
 * activation, roles tablist / tab / tabpanel.
 *
 * Content note: content.ts carries no separate "problem" or
 * "deliverables" fields per pillar, so the panel presents the
 * verified description as the approach and the verified
 * capabilities list — nothing is invented to fill those slots.
 * Capabilities are labelled as capabilities, not paid services.
 */
export default function ServicesTabs({
  compact = false,
  defaultSelected = 'product',
  selected: controlledSelected,
  onSelect,
}: ServicesTabsProps) {
  const [internalId, setInternalId] = useState<PillarId>(defaultSelected)
  const selectedId = controlledSelected ?? internalId
  const setSelectedId = (id: PillarId) => {
    setInternalId(id)
    onSelect?.(id)
  }
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const selectedIndex = pillars.findIndex((p) => p.id === selectedId)
  const selected = pillars[selectedIndex] ?? pillars[0]

  const focusTab = (index: number) => {
    const count = pillars.length
    const next = (index + count) % count
    setSelectedId(pillars[next].id)
    tabRefs.current[next]?.focus()
  }

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      focusTab(index + 1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      focusTab(index - 1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      focusTab(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      focusTab(pillars.length - 1)
    }
  }

  const inquiryHref = `mailto:${profile.email}?subject=${encodeURIComponent(`Inquiry: ${selected.title} — Rakat Bin Ashraf portfolio`)}`

  return (
    <div className={`services-tabs${compact ? ' is-compact' : ''}`}>
      <div role="tablist" aria-label="Capability pillars" className="services-tablist">
        {pillars.map((pillar, index) => {
          const isSelected = pillar.id === selectedId
          return (
            <button
              key={pillar.id}
              ref={(el) => {
                tabRefs.current[index] = el
              }}
              type="button"
              role="tab"
              id={`pillar-tab-${pillar.id}`}
              aria-selected={isSelected}
              aria-controls={`pillar-panel-${pillar.id}`}
              tabIndex={isSelected ? 0 : -1}
              className={`services-tab${isSelected ? ' is-selected' : ''}`}
              onClick={() => setSelectedId(pillar.id)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
            >
              <span className="services-tab-index" aria-hidden="true">
                {pillar.index}
              </span>
              <span className="services-tab-title">{pillar.title}</span>
              <span className="services-tab-short">{pillar.short}</span>
            </button>
          )
        })}
      </div>

      <div
        role="tabpanel"
        id={`pillar-panel-${selected.id}`}
        aria-labelledby={`pillar-tab-${selected.id}`}
        className="services-panel"
      >
        <p className="eyebrow">Pillar {selected.index} of 04</p>
        {compact ? <h3>{selected.title}</h3> : <h2>{selected.title}</h2>}
        <p className="services-panel-desc">{selected.description}</p>

        {compact ? <h4>Capabilities</h4> : <h3>Capabilities</h3>}
        <ul className="services-capabilities">
          {selected.capabilities.map((capability) => (
            <li key={capability}>{capability}</li>
          ))}
        </ul>

        {!compact && (
          <>
            <p className="services-evidence">
              <span className="services-evidence-label">Grounded in</span> {selected.evidence}
            </p>
            <p className="services-note">
              These are capabilities demonstrated in real work — not a list of paid services or client
              engagements.
            </p>
            <a className="btn" href={inquiryHref}>
              Enquire about {selected.title} <span className="btn-arrow" aria-hidden="true">→</span>
            </a>
          </>
        )}

        {compact && (
          <Link className="btn btn-ghost btn-small" to="/services">
            Explore all four pillars <span className="btn-arrow" aria-hidden="true">→</span>
          </Link>
        )}
      </div>
    </div>
  )
}
