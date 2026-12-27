

import { useLayoutEffect, useRef, useState } from 'react'
import { fmt, useCopy } from '../lib/i18n'
import { eyebrow, gsap, prefersReducedMotion } from '../lib/scroll'

const DRAG_K = 0.32

const DRAG_MIN = 6
const CENTER_EPSILON = 0.8

function shortest(from: number, to: number): number {
  let d = (((to - from) % 360) + 540) % 360 - 180
  if (d === -180) d = 180
  return from + d
}

/** v30: fırlanma bucağından ÖN PLANDAKI kartı tap — indeks heç vaxt scroll
 *  riyaziyyatından çıxarılmır, həmişə halqanın real bucağından hesablanır.
 *  Əvvəl scroll p*N düsturu seçilmiş kartla dəyişirdi: "aktiv görünür, önə gəlmir". */
export default function Questions({ selection }: { selection: { question: number; ring?: { value: number; target: number } } }) {
  const copy = useCopy()
  const faq = copy.faq
  // v13: N/STEP copy.faq-dan — cavablar da tərcümə olunur (əvvəl EN FAQ sabitindən idi)
  const N = faq.length
  const STEP = 360 / N
  const stageRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const pickRef = useRef<(i: number) => void>(() => {})
  const stepRef = useRef<(dir: 1 | -1) => void>(() => {})
  const [active, setIndex] = useState(selection.question)
  const setActive = (index: number) => {
    selection.question = index
    setIndex(index)
  }

  useLayoutEffect(() => {
    const stage = stageRef.current
    const ring = ringRef.current
    if (!stage || !ring) return

    const cards = Array.from(ring.querySelectorAll<HTMLElement>('.q-card'))
    const resumed = selection.ring
    const rot = resumed ?? { value: -active * STEP, target: -active * STEP }
    let lockedUntil = 0
    let idx = active

    const size = () => {
      const r = Math.max(185, Math.min(stage.clientWidth * 0.48, 430))
      stage.style.setProperty('--ring-r', `${r}px`)

      stage.style.setProperty('--ring-step', `${STEP}deg`)

      const chord = 2 * r * Math.sin(Math.PI / N)
      const cardW = Math.max(140, Math.min(340, stage.clientWidth, chord - 18))
      stage.style.setProperty('--card-w', `${Math.round(cardW)}px`)
    }
    size()
    window.addEventListener('resize', size)

    const paint = () => {
      ring.style.transform = `translateZ(calc(var(--ring-r) * -1)) rotateY(${rot.value.toFixed(3)}deg)`
      let centered = -1
      for (let i = 0; i < cards.length; i++) {
        const a = (((rot.value + i * STEP) % 360) + 540) % 360 - 180
        const d = Math.abs(a) / 180
        // Fade the side faces before they turn away from the viewer.
        cards[i].style.opacity = String(Math.max(0, 1 - d * 1.75))
        const isCentered = Math.abs(a) <= CENTER_EPSILON
        if (isCentered !== (cards[i].dataset.front === '1')) {
          cards[i].dataset.front = isCentered ? '1' : '0'
        }
        if (isCentered) centered = i
      }
      return centered
    }

    const lock = (ms: number) => {
      lockedUntil = performance.now() + ms
    }

    pickRef.current = (i: number) => {
      rot.target = shortest(rot.value, -i * STEP)
      lock(1200)
    }

    stepRef.current = (dir: 1 | -1) => {
      rot.target = rot.target - dir * STEP
      lock(1400)
    }

    if (prefersReducedMotion) {
      stage.dataset.static = '1'
      pickRef.current = setActive
      stepRef.current = dir => setActive((selection.question + dir + N) % N)
      return () => window.removeEventListener('resize', size)
    }

    let initial = true
    let tickerAttached = false
    const onScroll = () => {
      if (!tickerAttached || performance.now() < lockedUntil) return
      const rect = stage.getBoundingClientRect()
      const vh = window.innerHeight
      const p = gsap.utils.clamp(0, 1, (vh - rect.top) / (vh + rect.height))
      rot.target = shortest(rot.value, -Math.round(p * (N - 1)) * STEP)
    }

    const tick = () => {
      const diff = rot.target - rot.value
      if (!diff) return
      if (Math.abs(diff) < 0.02) {
        rot.value = rot.target
        const f = paint()
        if (f >= 0 && f !== idx) {
          idx = f
          setActive(f)
        }
        return
      }
      rot.value += diff * 0.11
      const f = paint()
      if (f >= 0 && f !== idx) {
        idx = f
        setActive(f)
      }
    }

    const visibility = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !tickerAttached) {
          gsap.ticker.add(tick)
          tickerAttached = true
          if (!initial || !resumed) onScroll()
        } else if (!entry.isIntersecting && tickerAttached) {
          gsap.ticker.remove(tick)
          tickerAttached = false
        }
        initial = false
      },
      { rootMargin: '25% 0px' },
    )
    visibility.observe(stage)

    const drag = { on: false, x0: 0, rot0: 0, moved: 0 }
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      drag.on = true
      drag.x0 = e.clientX
      drag.rot0 = rot.target
      drag.moved = 0
      lock(1e9)
    }
    const onMove = (e: PointerEvent) => {
      if (!drag.on) return
      const dx = e.clientX - drag.x0
      drag.moved = Math.max(drag.moved, Math.abs(dx))
      if (drag.moved >= DRAG_MIN) rot.target = drag.rot0 + dx * DRAG_K
    }
    const onUp = () => {
      if (!drag.on) return
      drag.on = false
      rot.target = Math.round(rot.target / STEP) * STEP
      lock(1200)
    }

    const preventDragClick = (event: MouseEvent) => {
      if (event.detail && drag.moved >= DRAG_MIN) event.stopPropagation()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        stepRef.current(1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        stepRef.current(-1)
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    stage.addEventListener('click', preventDragClick, true)
    stage.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    stage.addEventListener('keydown', onKey)
    onScroll()
    paint()

    return () => {
      selection.ring = { value: rot.value, target: drag.on ? Math.round(rot.target / STEP) * STEP : rot.target }
      if (tickerAttached) gsap.ticker.remove(tick)
      visibility.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', size)
      stage.removeEventListener('click', preventDragClick, true)
      stage.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      stage.removeEventListener('keydown', onKey)
      pickRef.current = () => {}
      stepRef.current = () => {}
    }
  }, [])

  return (
    <section className="section section--questions" data-world="questions" id="questions">
      <p className="section__eyebrow">{eyebrow('questions', copy.titles.questions)}</p>
      <h2 className="questions__head">{copy.questionsHead}</h2>

      <div className="ring-row">
        <button
          type="button"
          className="ring-arrow ring-arrow--prev"
          onClick={() => stepRef.current(-1)}
          aria-label={copy.a11y.prevQuestion}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 4 L7 12 L15 20" />
          </svg>
        </button>

        <div
          className="ring-stage"
          ref={stageRef}
          tabIndex={0}
          role="group"
          aria-label={copy.a11y.ring}
        >
          <div className="ring" ref={ringRef}>
            {faq.map((item, i) => (
              <button
                type="button"
                className="q-card"
                style={{ '--card-index': i } as React.CSSProperties}
                // v14: key = indeks (mətn yox) — dil dəyişəndə elementlər
                // yerində qalır, paint() qoyduğu blur/opacity inline stilləri İTİMİR
                key={i}
                data-front={active === i ? '1' : '0'}
                onClick={() => pickRef.current(i)}
                tabIndex={prefersReducedMotion ? 0 : -1}
                aria-label={fmt(copy.a11y.questionOf, { i: i + 1, total: N, q: item.q })}
              >
                <span className="q-card__num">{String(i + 1).padStart(2, '0')}</span>
                <span className="q-card__q">{item.q}</span>
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="ring-arrow ring-arrow--next"
          onClick={() => stepRef.current(1)}
          aria-label={copy.a11y.nextQuestion}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 4 L17 12 L9 20" />
          </svg>
        </button>
      </div>

      <div className="questions__answer">
        <div className="questions__replies" aria-live="polite">
          {faq.map((item, i) => (
            <p key={i} className="questions__a-text" aria-hidden={active !== i}>{item.a}</p>
          ))}
        </div>
        <div className="questions__controls">
          <span className="questions__count">
            {String(active + 1).padStart(2, '0')}
            <span className="questions__count-sep"> / </span>
            {String(N).padStart(2, '0')}
          </span>
          <div className="questions__dots">
            {faq.map((_, i) => (
              <button
                type="button"
                key={i}
                className="questions__dot"
                data-active={active === i ? '1' : '0'}
                onClick={() => pickRef.current(i)}
                aria-pressed={active === i}
                aria-label={fmt(copy.a11y.goToQuestion, { i: i + 1 })}
              />
            ))}
          </div>
          <span className="questions__hint" aria-hidden="true">
            {copy.questionsHint}
          </span>
        </div>
      </div>
    </section>
  )
}
