import { useEffect, useRef, useState, type ReactNode } from 'react'
import './Reveal.css'

type RevealProps = {
  children: ReactNode
  className?: string
}

/**
 * Scroll-reveal wrapper (IntersectionObserver, no GSAP dependency).
 * Adds .is-visible once the element enters the viewport.
 * With prefers-reduced-motion the content is visible immediately
 * and no animation runs.
 */
export default function Reveal({ children, className = '' }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true)
            observer.disconnect()
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} className={`reveal${visible ? ' is-visible' : ''}${className ? ` ${className}` : ''}`}>
      {children}
    </div>
  )
}
