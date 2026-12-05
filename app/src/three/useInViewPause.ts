import { useEffect, useRef, useState } from 'react'

/**
 * Observes an element and reports whether it is in (or near) the
 * viewport, so expensive loops — e.g. a WebGL render loop — can be
 * paused while offscreen. `rootMargin` pre-loads the margin around
 * the viewport (default 200px) so rendering resumes just before
 * the element scrolls into view.
 *
 * Starts `true` so the first frame renders even before the
 * observer fires; the observer corrects it immediately after mount.
 * Falls back to `true` (always render) where IntersectionObserver
 * is unavailable.
 */
export function useInViewPause<T extends HTMLElement = HTMLDivElement>(
  rootMargin = '200px',
): { ref: React.RefObject<T | null>; inView: boolean } {
  const ref = useRef<T | null>(null)
  const [inView, setInView] = useState(true)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [rootMargin])

  return { ref, inView }
}

export default useInViewPause
