import { Component, useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { pillars } from '../content'
import type { PillarId } from '../content'
import { useReducedMotion } from '../three/useReducedMotion'
import { useInViewPause } from '../three/useInViewPause'
import './Nexus.css'

/* ============================================================
   THE INTELLIGENCE NEXUS — hero sculpture
   Four interconnected brushed-metallic forms, one per pillar,
   joined by a thin luminous spine. One shared R3F canvas,
   restrained accent lighting (#67cfca + warm key), no particles,
   no floating clutter. All information also exists as plain
   HTML buttons below the canvas — nothing lives only in WebGL.
   ============================================================ */

export interface NexusProps {
  activePillar?: string | null
  onSelectPillar?: (id: string) => void
  compact?: boolean
}

const ACCENT = '#67cfca'
const SPINE_Y = -1.15
const METALNESS = 0.85
const ROUGHNESS = 0.35

type FormKind = 'slab' | 'ring' | 'poly' | 'beam'

interface FormDef {
  id: PillarId
  kind: FormKind
  /** Brushed-metal tint per form — restrained, same family. */
  tint: string
  position: [number, number, number]
  /** Lowest y of the form, so a connector rod can join it to the spine. */
  bottomY: number
}

const FORMS: FormDef[] = [
  { id: 'product', kind: 'slab', tint: '#9fb0be', position: [-1.95, 0.05, 0], bottomY: -1.1 },
  { id: 'business', kind: 'ring', tint: '#a8b4c0', position: [-0.62, 0.35, 0], bottomY: -0.54 },
  { id: 'data', kind: 'poly', tint: '#93a5b5', position: [0.72, 0.3, 0], bottomY: -0.48 },
  { id: 'technology', kind: 'beam', tint: '#b0bcc8', position: [1.95, 0.1, 0], bottomY: -0.06 },
]

function webglSupported(): boolean {
  if (typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      canvas.getContext('webgl2') ?? canvas.getContext('webgl'),
    )
  } catch {
    return false
  }
}

/* ---------- error boundary: any canvas failure -> static SVG ---------- */

interface BoundaryProps {
  fallback: ReactNode
  children: ReactNode
}

class NexusErrorBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }

  render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

/* ---------- the 3D sculpture (inside the Canvas) ---------- */

interface SculptureProps {
  activePillar: string | null
  hoveredId: PillarId | null
  reducedMotion: boolean
  onHover: (id: PillarId | null) => void
  onSelect: (id: PillarId) => void
}

function Sculpture({
  activePillar,
  hoveredId,
  reducedMotion,
  onHover,
  onSelect,
}: SculptureProps) {
  const group = useRef<THREE.Group>(null!)
  const poly = useRef<THREE.Mesh>(null!)
  const materials = useRef(
    new Map<PillarId, THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial>(),
  )
  const prevPointer = useRef({ x: 0, y: 0 })
  const lastMoveAt = useRef(0)
  const invalidate = useThree((s) => s.invalidate)
  const viewport = useThree((s) => s.viewport)

  /* With frameloop="demand" (reduced motion / offscreen) the loop only
     renders on invalidate — re-render when selection or hover changes
     so the highlight is never one stale frame behind. */
  useEffect(() => {
    invalidate()
  }, [activePillar, hoveredId, invalidate])

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    const groupEl = group.current

    /* Highlight: accent emissive pulse on the selected form, a softer
       glow on hover, near-zero otherwise. In reduced motion set the
       value exactly (one static frame); otherwise lerp toward it. */
    materials.current.forEach((mat, id) => {
      const target =
        id === activePillar
          ? 0.65 + Math.sin(t * 2.4) * 0.25
          : id === hoveredId
            ? 0.38
            : 0.06
      mat.emissiveIntensity = reducedMotion
        ? target
        : THREE.MathUtils.lerp(
            mat.emissiveIntensity,
            target,
            1 - Math.exp(-8 * delta),
          )
    })

    if (reducedMotion) return

    /* Pointer parallax with exponential smoothing (1 - exp(-4*dt));
       after 4s without pointer movement, a slow idle sway takes over
       so the sculpture never sits dead. Idle rotation is a sway, not
       a spin — the composition must stay readable. */
    const p = state.pointer
    if (p.x !== prevPointer.current.x || p.y !== prevPointer.current.y) {
      lastMoveAt.current = performance.now()
      prevPointer.current = { x: p.x, y: p.y }
    }
    const idle = performance.now() - lastMoveAt.current > 4000
    const sway = idle ? Math.sin(t * 0.18) * 0.08 : 0
    groupEl.rotation.y = THREE.MathUtils.damp(
      groupEl.rotation.y,
      p.x * 0.14 + sway,
      4,
      delta,
    )
    groupEl.rotation.x = THREE.MathUtils.damp(
      groupEl.rotation.x,
      -p.y * 0.07,
      4,
      delta,
    )
    groupEl.position.y = Math.sin(t * 0.6) * 0.04

    /* The faceted polyhedron turns slowly on its own axis. */
    if (poly.current) poly.current.rotation.y += delta * 0.25
  })

  /* Shrink the composition on narrow viewports so all four forms
     stay inside the frame (desktop scale 1, mobile ~0.8). */
  const scale = Math.min(1, viewport.width / 5.8)

  const registerMaterial = useCallback(
    (id: PillarId) =>
      (mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial | null) => {
        if (mat) materials.current.set(id, mat)
        else materials.current.delete(id)
      },
    [],
  )

  const hoverProps = (id: PillarId) => ({
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation()
      onHover(id)
    },
    onPointerOut: () => onHover(null),
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation()
      onSelect(id)
    },
  })

  return (
    <group ref={group} scale={scale}>
      {/* Lighting: warm key, restrained #67cfca rim, soft ambient fill. */}
      <ambientLight intensity={0.35} />
      <directionalLight position={[4, 5, 5]} intensity={2.2} color="#fff1dd" />
      <directionalLight position={[-5, 2, -3]} intensity={0.9} color={ACCENT} />

      {FORMS.map((form) => {
        const rodLen = form.bottomY - SPINE_Y
        return (
          <group key={form.id} position={form.position}>
            {form.kind === 'slab' && (
              <mesh {...hoverProps(form.id)}>
                <boxGeometry args={[0.85, 2.3, 0.3]} />
                <meshPhysicalMaterial
                  ref={registerMaterial(form.id)}
                  color={form.tint}
                  metalness={METALNESS}
                  roughness={ROUGHNESS}
                  clearcoat={0.6}
                  clearcoatRoughness={0.35}
                  emissive={ACCENT}
                  emissiveIntensity={0.06}
                />
              </mesh>
            )}
            {form.kind === 'ring' && (
              <mesh
                {...hoverProps(form.id)}
                rotation={[0, 0, Math.PI * 0.25]}
              >
                <torusGeometry args={[0.72, 0.17, 24, 72, Math.PI * 1.5]} />
                <meshStandardMaterial
                  ref={registerMaterial(form.id)}
                  color={form.tint}
                  metalness={METALNESS}
                  roughness={ROUGHNESS}
                  emissive={ACCENT}
                  emissiveIntensity={0.06}
                />
              </mesh>
            )}
            {form.kind === 'poly' && (
              <mesh
                ref={(m) => {
                  poly.current = m as THREE.Mesh
                }}
                {...hoverProps(form.id)}
              >
                <icosahedronGeometry args={[0.78, 0]} />
                <meshStandardMaterial
                  ref={registerMaterial(form.id)}
                  color={form.tint}
                  metalness={METALNESS}
                  roughness={ROUGHNESS}
                  flatShading
                  emissive={ACCENT}
                  emissiveIntensity={0.06}
                />
              </mesh>
            )}
            {form.kind === 'beam' && (
              <mesh {...hoverProps(form.id)}>
                <boxGeometry args={[1.5, 0.32, 0.32]} />
                <meshPhysicalMaterial
                  ref={registerMaterial(form.id)}
                  color={form.tint}
                  metalness={METALNESS}
                  roughness={ROUGHNESS}
                  clearcoat={0.6}
                  clearcoatRoughness={0.35}
                  emissive={ACCENT}
                  emissiveIntensity={0.06}
                />
              </mesh>
            )}
            {/* Connector rod from the form down to the spine. */}
            {rodLen > 0.03 && (
              <mesh
                position={[0, form.bottomY - rodLen / 2 - form.position[1], 0]}
              >
                <cylinderGeometry args={[0.02, 0.02, rodLen, 8]} />
                <meshStandardMaterial
                  color="#7d8896"
                  metalness={0.85}
                  roughness={0.35}
                />
              </mesh>
            )}
          </group>
        )
      })}

      {/* Luminous spine joining all four forms + a node under each. */}
      <mesh position={[0, SPINE_Y, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.025, 0.025, 5.0, 12]} />
        <meshStandardMaterial
          color={ACCENT}
          emissive={ACCENT}
          emissiveIntensity={0.9}
          metalness={0.2}
          roughness={0.4}
        />
      </mesh>
      {FORMS.map((form) => (
        <mesh key={`node-${form.id}`} position={[form.position[0], SPINE_Y, 0]}>
          <sphereGeometry args={[0.055, 16, 16]} />
          <meshStandardMaterial
            color={ACCENT}
            emissive={ACCENT}
            emissiveIntensity={1.1}
            metalness={0.2}
            roughness={0.4}
          />
        </mesh>
      ))}
    </group>
  )
}

/* ---------- static SVG fallback (no WebGL / canvas error) ---------- */

function NexusFallback() {
  return (
    <div
      className="nexus-fallback"
      role="img"
      aria-label="Static illustration of the Intelligence Nexus: a vertical slab, an open ring, a faceted polyhedron and a horizontal beam, joined by a glowing spine — the four pillars of the practice."
    >
      <svg viewBox="0 0 640 360" aria-hidden="true">
        <rect x="0" y="0" width="640" height="360" fill="#0e1319" />
        {/* Spine */}
        <line x1="40" y1="300" x2="600" y2="300" stroke="#67cfca" strokeWidth="3" />
        {/* Slab — Product & Strategy */}
        <rect x="78" y="70" width="72" height="230" rx="6" fill="#2a3542" stroke="#9fb0be" strokeWidth="2" />
        {/* Ring — Business & Leadership (open arc) */}
        <path
          d="M 250 110 A 80 80 0 1 1 200 245"
          fill="none"
          stroke="#a8b4c0"
          strokeWidth="26"
          strokeLinecap="round"
        />
        {/* Polyhedron — Data & AI */}
        <polygon
          points="400,90 470,140 450,230 380,225 355,150"
          fill="#2a3542"
          stroke="#93a5b5"
          strokeWidth="2"
        />
        <polyline
          points="400,90 410,160 470,140 410,160 450,230 410,160 380,225 410,160 355,150"
          fill="none"
          stroke="#93a5b5"
          strokeWidth="1.5"
        />
        {/* Beam — Technology & Innovation */}
        <rect x="500" y="150" width="110" height="28" rx="6" fill="#2a3542" stroke="#b0bcc8" strokeWidth="2" />
        {/* Nodes on the spine */}
        {[114, 250, 410, 555].map((cx) => (
          <circle key={cx} cx={cx} cy={300} r="6" fill="#67cfca" />
        ))}
      </svg>
    </div>
  )
}

/* ---------- keyboard-accessible pillar buttons (always rendered) ---------- */

function PillarButtons({
  activePillar,
  onSelect,
}: {
  activePillar: string | null
  onSelect: (id: string) => void
}) {
  return (
    <div
      className="nexus-pillars"
      role="group"
      aria-label="The four pillars — select one to explore it"
    >
      {pillars.map((pillar) => (
        <button
          key={pillar.id}
          type="button"
          className="nexus-pillar-btn"
          aria-pressed={activePillar === pillar.id}
          onClick={() => onSelect(pillar.id)}
        >
          <span className="nexus-pillar-index" aria-hidden="true">
            {pillar.index}
          </span>
          <span className="nexus-pillar-title">{pillar.title}</span>
        </button>
      ))}
    </div>
  )
}

/* ---------- public components ---------- */

/**
 * The stage alone: canvas (or SVG fallback) + HTML overlay label.
 * No pillar buttons — for decorative use where the host page already
 * provides the controls (e.g. the hero, where the stage sits inside
 * an aria-hidden wrapper and must not contain focusable buttons).
 */
function NexusStage({
  activePillar = null,
  onSelectPillar,
  compact = false,
}: NexusProps) {
  const reducedMotion = useReducedMotion()
  const { ref: inViewRef, inView } = useInViewPause<HTMLDivElement>()
  const [hoveredId, setHoveredId] = useState<PillarId | null>(null)
  const [webglFailed, setWebglFailed] = useState(false)
  const [supported] = useState(() => webglSupported())

  const handleSelect = useCallback(
    (id: string) => {
      onSelectPillar?.(id)
    },
    [onSelectPillar],
  )

  const showCanvas = supported && !webglFailed
  /* Pause the loop offscreen; reduced motion renders one static frame. */
  const frameloop: 'always' | 'demand' =
    reducedMotion || !inView ? 'demand' : 'always'

  const labelledId = hoveredId ?? (activePillar as PillarId | null)
  const labelledPillar = pillars.find((p) => p.id === labelledId) ?? null

  return (
    <div
      ref={inViewRef}
      className={`nexus-stage${compact ? ' nexus-stage--compact' : ''}`}
      style={{ cursor: hoveredId ? 'pointer' : undefined }}
    >
      {showCanvas ? (
        <NexusErrorBoundary fallback={<NexusFallback />}>
          <Canvas
            dpr={[1, 1.75]}
            camera={{ fov: 38, position: [0, 0.4, 7], near: 0.1, far: 60 }}
            frameloop={frameloop}
            gl={{
              antialias: true,
              alpha: true,
              powerPreference: 'high-performance',
            }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault()
                setWebglFailed(true)
              })
            }}
          >
            <Sculpture
              activePillar={activePillar}
              hoveredId={hoveredId}
              reducedMotion={reducedMotion}
              onHover={setHoveredId}
              onSelect={handleSelect}
            />
          </Canvas>
        </NexusErrorBoundary>
      ) : (
        <NexusFallback />
      )}
      {/* HTML overlay label — the canvas never carries text alone. */}
      <p className="nexus-label" role="status" aria-live="polite">
        {labelledPillar ? (
          <>
            <span className="nexus-label-index">{labelledPillar.index}</span>
            <strong>{labelledPillar.title}</strong>
            <span className="nexus-label-short">
              {' '}
              — {labelledPillar.short}
            </span>
          </>
        ) : (
          'The Intelligence Nexus — four pillars, one practice. Hover a form, or choose a pillar below.'
        )}
      </p>
    </div>
  )
}

/** Canvas-only Nexus (no pillar buttons) for decorative/hero use. */
export function NexusCanvas(props: NexusProps) {
  return <NexusStage {...props} />
}

export default function Nexus({
  activePillar = null,
  onSelectPillar,
  compact = false,
}: NexusProps) {
  const handleSelect = useCallback(
    (id: string) => {
      onSelectPillar?.(id)
    },
    [onSelectPillar],
  )

  return (
    <section
      className={`nexus${compact ? ' nexus--compact' : ''}`}
      aria-label="The Intelligence Nexus"
    >
      <NexusStage
        activePillar={activePillar}
        onSelectPillar={onSelectPillar}
        compact={compact}
      />
      <PillarButtons activePillar={activePillar} onSelect={handleSelect} />
    </section>
  )
}
