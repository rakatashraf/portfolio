import { useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import { pillars, projects, type PillarId } from '../content'
import './ServicesTabs.css'
import './buttons.css'

const capabilityImages: Record<PillarId, {src:string;alt:string}> = {
  "product": {
    "src": "/portfolio/assets/capabilities/product.webp",
    "alt": "A designer sketching a mobile interface prototype on paper"
  },
  "business": {
    "src": "/portfolio/assets/capabilities/business.webp",
    "alt": "Business professionals reviewing documents together in a meeting"
  },
  "data": {
    "src": "/portfolio/assets/capabilities/data.webp",
    "alt": "Analyst working on a laptop displaying data charts"
  },
  "technology": {
    "src": "/portfolio/assets/capabilities/technology.webp",
    "alt": "Laptop screen displaying software code in a technical workspace"
  }
}

const engagement: Record<PillarId, { problem: string; outputs: string[]; steps: string[] }> = {
  product: { problem: 'An idea needs a clear problem, direction and testable scope.', outputs: ['Discovery summary', 'Prioritized roadmap', 'MVP requirements'], steps: ['Understand', 'Prioritize', 'Validate'] },
  business: { problem: 'A growing initiative needs coordinated stakeholders and a practical execution plan.', outputs: ['Market opportunity brief', 'Partnership plan', 'Operations roadmap'], steps: ['Assess', 'Align', 'Execute'] },
  data: { problem: 'Complex data needs to become evidence that supports a decision.', outputs: ['Exploratory analysis', 'Model evaluation plan', 'Decision-focused visualization'], steps: ['Explore', 'Model', 'Interpret'] },
  technology: { problem: 'A concept needs a technically feasible prototype or an integration plan.', outputs: ['Feasibility brief', 'Prototype', 'API integration plan'], steps: ['Design', 'Build', 'Evaluate'] },
}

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

  const inquiryHref = '/contact?inquiry=' + encodeURIComponent(selected.title)
  const offering = engagement[selected.id]
  const featured = selected.id==='business' ? undefined : projects.find(p=>p.id===(selected.id==='data'?'agrifusion-bd':selected.id==='technology'?'luxeparlour':'lupus-cortex'))
  const image = capabilityImages[selected.id]
  const imageUrl=selected.imageUrl||image.src
  const imageAlt=selected.imageAlt||image.alt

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

      {pillars.filter((p) => p.id !== selected.id).map((p) => <div key={p.id} role="tabpanel" id={`pillar-panel-${p.id}`} aria-labelledby={`pillar-tab-${p.id}`} hidden />)}
      <div
        role="tabpanel"
        id={`pillar-panel-${selected.id}`}
        aria-labelledby={`pillar-tab-${selected.id}`}
        className="services-panel"
      >
        <p className="eyebrow">Pillar {selected.index} of 04</p>
        {compact ? <h3>{selected.title}</h3> : <h2>{selected.title}</h2>}
        <div className="vanta-feature" key={selected.id}>
          <figure className="vanta-feature-visual capability-visual"><img className="capability-image" src={imageUrl} alt={imageAlt} width={1200} height={800} loading="lazy" decoding="async" onError={e=>{if(e.currentTarget.getAttribute('src')!==image.src)e.currentTarget.src=image.src}}/><figcaption className="capability-image-caption">Illustrative photography · {selected.title}</figcaption></figure>
          <div className="vanta-feature-info"><p className="eyebrow">Capability / {selected.index}</p><h3>{selected.short}</h3><p>{selected.evidence}</p>{featured?<Link className="vanta-action btn btn-ghost" to={'/work/'+featured.slug}>Explore related work ↗</Link>:selected.id==='business'&&<Link className="vanta-action btn btn-ghost" to="/about#experience">Explore related experience ↗</Link>}</div>
        </div>
        <div className="capability-intro">
          <div><p className="services-panel-desc">{selected.description}</p><p><strong>Where I can help:</strong> {offering.problem}</p></div>
          <ol className="capability-flow" aria-label="Typical approach" key={selected.id}>{offering.steps.map((step, i) => <li key={step}><span>0{i + 1}</span>{step}</li>)}</ol>
        </div>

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
            <p className="services-evidence-label">Potential collaboration deliverables</p>
            <ul className="services-capabilities">{offering.outputs.map((output) => <li key={output}>{output}</li>)}</ul>
            <Link className="btn" to={inquiryHref}>
              Discuss {selected.title} <span className="btn-arrow" aria-hidden="true">→</span>
            </Link>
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
