

import Lenis from 'lenis'

const reduced =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// A slightly lower lerp gives wheel input more travel without adding scroll-jack.
export const SCROLL_LERP = 0.085
export const lenis = reduced ? null : new Lenis({ autoRaf: false, lerp: SCROLL_LERP })

export function scrollToId(id: string): void {
  const el = document.getElementById(id)
  if (!el) return
  if (lenis) lenis.scrollTo(el, { offset: 0, lerp: SCROLL_LERP })
  else el.scrollIntoView({ block: 'start' })
}
