import { useLayoutEffect, type RefObject } from 'react'
import { ScrollTrigger, gsap, prefersReducedMotion } from './scroll'
import { lenis } from './lenis'

// The translated main is remounted. Carry only the reader's position and
// actual (possibly still easing) playheads through that single commit.
type Bookmark = {
  id: string
  fraction: number
  end: boolean
  nearby: Set<string>
  tracks: Map<string, number>
}
let pending: Bookmark | undefined

export function rememberReading() {
  const center = innerHeight / 2
  const el = Array.from(document.querySelectorAll<HTMLElement>('main [data-world]')).find(section => {
    const box = section.getBoundingClientRect()
    return box.top <= center && box.bottom > center
  })
  if (!el) return
  const box = el.getBoundingClientRect()
  const tracks = new Map<string, number>()
  for (const st of ScrollTrigger.getAll()) {
    if (st.vars.id && st.animation) tracks.set(st.vars.id, st.animation.totalProgress())
  }
  const nearby = new Set<string>()
  for (const section of document.querySelectorAll<HTMLElement>('main [data-world]')) {
    const r = section.getBoundingClientRect()
    const timed = section.id === 'contact' || section.id === 'signature'
    if (r.top < innerHeight * 1.5 && (timed || r.bottom > -center)) nearby.add(section.id)
  }
  pending = {
    nearby,
    id: el.id, fraction: (center - box.top) / box.height,
    end: scrollY + innerHeight >= document.documentElement.scrollHeight - 1, tracks,
  }
}

export function restoreReading() {
  const saved = pending
  pending = undefined
  if (!saved) return
  const el = document.getElementById(saved.id)
  if (!el) return
  const box = el.getBoundingClientRect()
  const y = saved.end ? document.documentElement.scrollHeight - innerHeight
    : Math.max(0, Math.round(scrollY + box.top + saved.fraction * box.height - innerHeight / 2))
  if (y !== scrollY) {
    if (lenis) {
      lenis.resize()
      lenis.scrollTo(y, { immediate: true, force: true })
    } else window.scrollTo(0, y)
  }
  ScrollTrigger.refresh()
  for (const [id, progress] of saved.tracks) {
    const st = ScrollTrigger.getById(id)
    if (!st?.animation) continue
    if (st.vars.scrub) {
      // Boolean scrub follows the scroll position directly and has no tween.
      if (st.vars.scrub === true) {
        st.animation.totalProgress(st.progress, true)
        continue
      }
      st.animation.totalProgress(progress, true)
      const tween = st.getTween()
      if (tween && Math.abs(st.progress - progress) > .0001) {
        tween.resetTo('totalProgress', st.progress, progress)
      }
    } else if (progress > 0) {
      st.animation.totalProgress(progress, true)
      if (progress < 1) st.animation.play()
    }
  }
}

// During a translation, only rebuild nearby choreography synchronously.
// The film players and preload gate are independent of these text timelines.
export function useScene(setup: () => void, ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const section = ref.current!
    if (!pending || prefersReducedMotion || pending.nearby.has(section.id)) {
      const context = gsap.context(setup, section)
      return () => context.revert()
    }

    // An instant deep link must never expose uninitialized text for a frame.
    section.style.opacity = '0'
    let context: gsap.Context | undefined
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || context || !section.isConnected) return
      observer.disconnect()
      context = gsap.context(setup, section)
      section.style.removeProperty('opacity')
    }, { rootMargin: Math.ceil(innerHeight * 1.2) + 'px 0px' })
    observer.observe(section)
    return () => {
      observer.disconnect()
      context?.revert()
      section.style.removeProperty('opacity')
    }
  }, [ref])
}
