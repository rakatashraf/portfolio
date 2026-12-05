import { useEffect } from 'react'
import type { RefObject } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/**
 * Subtle scroll reveal for `[data-reveal]` descendants of `ref`.
 *
 * Each target fades + rises 16px over 500ms (`power3.out`) the first
 * time it enters the viewport (ScrollTrigger `once`), per the
 * animation-systems / gsap-scrolltrigger-storytelling guidance:
 * transform + opacity only, never layout properties.
 *
 * - Reduced motion: no-op — elements are never hidden, so content
 *   stays immediately visible.
 * - StrictMode-safe: all tweens/ScrollTriggers live inside a
 *   `gsap.context()` scoped to `ref`, and `ctx.revert()` on cleanup
 *   kills them, so the double-mount double-inits and reverts cleanly.
 */
export function useGsapReveal<T extends HTMLElement>(
  ref: RefObject<T | null>,
): void {
  useEffect(() => {
    const root = ref.current
    if (!root) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }

    const ctx = gsap.context(() => {
      const targets = Array.from(
        root.querySelectorAll<HTMLElement>('[data-reveal]'),
      )
      targets.forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 16 },
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 88%', once: true },
          },
        )
      })
    }, root)

    return () => ctx.revert()
  }, [ref])
}

export default useGsapReveal
