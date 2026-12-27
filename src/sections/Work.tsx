import { useLayoutEffect, useRef, useState } from 'react'
import { PROJECTS } from '../lib/site'
import { eyebrow, prefersReducedMotion } from '../lib/scroll'
import { useCopy } from '../lib/i18n'

const number = (n: number) => String(n).padStart(2, '0')

export default function Work({ selection }: { selection: { project: number } }) {
  const copy = useCopy()
  const list = useRef<HTMLOListElement>(null)
  const [active, setActive] = useState(selection.project)
  const count = copy.projects.length
  const drag = useRef<{ x: number; left: number; index: number } | null>(null)

  const ruler = useRef<HTMLInputElement>(null)
  const scrubbing = useRef(false)
  const stride = useRef(0)
  const last = useRef(-1)
  const clamp = (n: number) => Math.max(0, Math.min(count - 1, n))

  // Both the ruler and the card treatment follow the actual fractional position.
  // Only the two neighbouring cards change, regardless of catalogue size.
  const paint = (position: number) => {
    const el = list.current!
    const input = ruler.current
    if (!input) return
    const p = clamp(position)
    const i = Math.floor(p)
    const previous = last.current
    if (previous !== i) {
      for (const k of [previous, previous + 1]) {
        if (k >= 0 && (k < i || k > i + 1)) (el.children[k] as HTMLElement)?.style.removeProperty('--focus')
      }
      last.current = i
    }
    for (let k = i; k <= Math.min(i + 1, count - 1); k++) {
      const item = el.children[k] as HTMLElement
      item.style.setProperty('--focus', String(1 - Math.abs(k - p)))
    }
    if (!scrubbing.current) input.value = String(p + 1)
    input.style.setProperty('--played', (100 * p / (count - 1)) + '%')
    const n = Math.round(p)
    if (n !== selection.project) {
      selection.project = n
      setActive(n)
    }
  }

  const move = (index: number, instant = false) => {
    const n = clamp(index)
    const el = list.current!
    const immediate = instant || prefersReducedMotion
    el.scrollTo({ left: n * stride.current, behavior: immediate ? 'instant' : 'smooth' })
    if (immediate) paint(n)
  }

  useLayoutEffect(() => {
    const el = list.current!
    if (count < 2) return
    const restore = () => {
      stride.current = (el.scrollWidth - el.clientWidth) / (count - 1)
      move(selection.project, true)
    }
    restore()
    let timer = 0
    const settle = () => {
      if (drag.current || scrubbing.current) return
      el.removeAttribute('data-drag')
      sync()
    }
    function sync() {
      if (!scrubbing.current && stride.current) paint(el.scrollLeft / stride.current)
    }
    const scroll = () => {
      sync()
      if (el.hasAttribute('data-drag') && !drag.current && !scrubbing.current) {
        clearTimeout(timer)
        timer = window.setTimeout(settle, 120)
      }
    }
    el.addEventListener('scroll', scroll, { passive: true })
    window.addEventListener('resize', restore)
    return () => {
      clearTimeout(timer)
      el.removeEventListener('scroll', scroll)
      window.removeEventListener('resize', restore)
    }
  }, [count])

  const snap = (position: number) => {
    const n = Math.round(clamp(position))
    const el = list.current!
    if (Math.abs(el.scrollLeft - n * stride.current) < 1 || prefersReducedMotion) {
      el.removeAttribute('data-drag')
      move(n, true)
    } else move(n)
  }

  const releaseRuler = () => {
    if (!scrubbing.current) return
    scrubbing.current = false
    snap(ruler.current!.valueAsNumber - 1)
  }

  const endDrag = () => {
    const el = list.current!
    if (!drag.current) return
    const { index } = drag.current
    drag.current = null
    if (!el.hasAttribute('data-drag')) {
      if (index >= 0 && index !== active) move(index)
      return
    }
    snap(el.scrollLeft / (stride.current || 1))
  }

  return (
    <section className="section section--work" data-world="work" id="work" aria-label={copy.titles.work}>
      <p className="section__eyebrow">{eyebrow('work', copy.titles.work)}</p>
      <div className="work__header">
        <h2>{PROJECTS.some(p => p.published) ? copy.titles.work : copy.workLine}</h2>
        {count > 1 && <div className="work__controls">
          {([-1, 1] as const).map(dir => (
            <button key={dir} type="button" aria-label={dir < 0 ? copy.prevProject : copy.nextProject}
              aria-controls="project-list" disabled={active + dir < 0 || active + dir >= count}
              onClick={() => move(active + dir)}>
              <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
                <path d={dir < 0 ? 'M16 5 8 12l8 7' : 'M8 5l8 7-8 7'} fill="none" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </button>
          ))}
        </div>}
      </div>
      <ol ref={list} id="project-list" className="work__list" tabIndex={0} aria-label={copy.titles.work}
        onKeyDown={e => {
          const target = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: count - 1 }[e.key]
          if (target !== undefined) { e.preventDefault(); move(target) }
        }}
        onPointerDown={e => {
          if (count < 2 || e.pointerType !== 'mouse' || e.button !== 0 || (e.target as HTMLElement).closest('a')) return
          const card = (e.target as Element).closest('li')
          const index = Array.prototype.indexOf.call(e.currentTarget.children, card)
          drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft, index }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={e => {
          if (!drag.current || (!e.currentTarget.dataset.drag && Math.abs(drag.current.x - e.clientX) < 4)) return
          if (!e.currentTarget.dataset.drag) e.currentTarget.dataset.drag = 'true'
          e.currentTarget.scrollLeft = drag.current.left + drag.current.x - e.clientX
        }}
        onLostPointerCapture={endDrag}>
        {copy.projects.map((p, i) => {
          const project = PROJECTS[i]
          const href = project?.published && project.href
          return (
            <li key={p.title} className="work__item" data-active={active === i} aria-current={active === i || undefined}>
              <div className="work__cap"><span>{number(i + 1)}</span><span>{p.kind}</span></div>
              <h3 className="work__title">{p.title}</h3>
              <div className="work__foot">
                <span>{p.stack}</span>
                {href ? <a href={href} target="_blank" rel="noopener noreferrer">{copy.projectCode}</a>
                  : <span className="work__status">{copy.workStatus}</span>}
              </div>
            </li>
          )
        })}
      </ol>
      {count > 1 && <div className="work__position">
        <output aria-live="polite">{number(active + 1)} <span>/ {number(count)}</span></output>
        <input ref={ruler} type="range" min={1} max={count} step="any" defaultValue={active + 1}
          aria-label={copy.titles.work} aria-controls="project-list" aria-valuetext={copy.projects[active]?.title}
          onPointerDown={e => {
            if (!e.isPrimary || e.button !== 0) return
            scrubbing.current = true
            list.current!.dataset.drag = 'true'
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onInput={e => {
            const p = e.currentTarget.valueAsNumber - 1
            if (!scrubbing.current) { move(Math.round(p), true); return }
            list.current!.scrollLeft = p * stride.current
            paint(p)
          }}
          onLostPointerCapture={releaseRuler} onPointerCancel={releaseRuler} onBlur={releaseRuler}
          onKeyDown={e => {
            const target = { ArrowLeft: active - 1, ArrowDown: active - 1, ArrowRight: active + 1,
              ArrowUp: active + 1, Home: 0, End: count - 1 }[e.key]
            if (target !== undefined) { e.preventDefault(); move(target, true) }
          }} />
      </div>}
    </section>
  )
}
