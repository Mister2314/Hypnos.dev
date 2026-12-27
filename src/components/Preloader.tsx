

import { useEffect, useRef, useState } from 'react'
import { ScrollTrigger, prefersReducedMotion } from '../lib/scroll'
import { displayProgress, isLoaderDone, markLoaderDone, onLoaderProgress, setLoaderFontsReady } from '../lib/loader'
import { useCopy } from '../lib/i18n'

const MIN_SHOW_MS = 700
// v9: pərdə videolar BÜTÜN kadrları yüklənənə qədər qalır. Failsafe artıq
// "3 saniyədə burax" deyil — yalnız ölü şəbəkə üçün son çıxışdır (20s).
const FAILSAFE_MS = 20000

export default function Preloader() {
  const ref = useRef<HTMLDivElement>(null)
  const [gone, setGone] = useState(isLoaderDone())
  const copy = useCopy()

  useEffect(() => {
    const root = document.documentElement
    root.classList.add('is-loading')

    let finished = false
    const startedAt = performance.now()

    let revealTimer = 0
    let removeTimer = 0
    const finish = () => {
      if (finished) return
      finished = true
      const wait = Math.max(0, MIN_SHOW_MS - (performance.now() - startedAt))
      revealTimer = window.setTimeout(() => {
        ref.current?.classList.add('is-done')
        root.classList.remove('is-loading')
        removeTimer = window.setTimeout(() => setGone(true), prefersReducedMotion ? 200 : 950)
        // v28: pərdə qalxanda ölçülər sabitləşir. Refresh olmasa gecikmiş layout
        // dəyişimi triggerləri köhnə mövqedə saxlayır → scrub animasiyaları səhv
        // progressdə ilişib qalır (real şikayət: speak mətninin rəngi/effekti).
        requestAnimationFrame(() => ScrollTrigger.refresh())
        window.setTimeout(() => ScrollTrigger.refresh(), 700)
      }, wait)
    }

    let target = 0
    let shown = 0
    let raf = 0

    let lastChange = startedAt
    const render = () => {
      const next = displayProgress(target, performance.now() - lastChange)
      shown = target >= 1 ? 1 : shown + Math.max(0, next - shown) * 0.09
      const el = ref.current
      const bar = el?.querySelector<HTMLElement>('.preloader__bar i')
      const num = el?.querySelector<HTMLElement>('.preloader__pct b')
      if (bar) bar.style.transform = `scaleX(${shown})`
      if (num) num.textContent = `${Math.round(shown * 100)}%`
      if (target >= 1 && shown >= 1) {
        finish()
        return
      }
      raf = requestAnimationFrame(render)
    }

    const off = onLoaderProgress((pct) => {
      if (pct > target) lastChange = performance.now()
      target = pct
    })

    raf = requestAnimationFrame(render)

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => setLoaderFontsReady())
    } else {
      setLoaderFontsReady()
    }

    const failsafe = setTimeout(() => {
      if (finished) return
      cancelAnimationFrame(raf)
      target = 1
      render()
    }, FAILSAFE_MS)

    return () => {
      finished = true
      off()
      cancelAnimationFrame(raf)
      clearTimeout(failsafe)
      clearTimeout(revealTimer)
      clearTimeout(removeTimer)
      root.classList.remove('is-loading')
    }
  }, [])

  useEffect(() => {
    if (gone) markLoaderDone()
  }, [gone])

  if (gone) return null

  return (
    <div className="preloader" ref={ref} role="status" aria-label={copy.a11y.loading}>
      {/* Compile the film gradients during loading, before the first scroll. */}
      <div className="preloader__palette" aria-hidden="true">
        <i className="leap__scrim" />
        <i className="leap__halftone" />
        <i className="summer__wash" />
        <i className="summer__light" />
        <i className="speak__scrim" />
        <i className="speak__rim" />
        <i className="cw__scrim" />
        <i className="cw__bloom" />
        <i className="sapere__scrim" />
        {/* Warm the same rounded light and shadow layers used by the contact panel. */}
        <div className="glass"><i className="glass__sheen" /></div>
      </div>
      <p className="preloader__name">Khayal</p>
      <div className="preloader__bar" aria-hidden="true">
        <i />
      </div>
      <p className="preloader__pct">
        <b>0%</b>
      </p>
    </div>
  )
}
