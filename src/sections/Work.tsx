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

  const step = () => {
    const el = list.current!
    return count > 1 ? (el.scrollWidth - el.clientWidth) / (count - 1) : 0
  }
  const move = (index: number, instant = false) => {
    const n = Math.max(0, Math.min(count - 1, index))
    selection.project = n
    setActive(n)
    list.current!.scrollTo({ left: n * step(), behavior: instant || prefersReducedMotion ? 'instant' : 'smooth' })
  }

  useLayoutEffect(() => {
    const el = list.current!
    const restore = () => move(selection.project, true)
    restore()
    let timer = 0
    const settle = () => {
      clearTimeout(timer)
      timer = window.setTimeout(() => {
        if (!drag.current && step()) {
          selection.project = Math.max(0, Math.min(count - 1, Math.round(el.scrollLeft / step())))
          setActive(selection.project)
        }
      }, 90)
    }
    el.addEventListener('scroll', settle, { passive: true })
    window.addEventListener('resize', restore)
    return () => {
      clearTimeout(timer)
      el.removeEventListener('scroll', settle)
      window.removeEventListener('resize', restore)
    }
  }, [])

  const endDrag = () => {
    const el = list.current!
    if (!drag.current) return
    const { index } = drag.current
    drag.current = null
    if (!el.hasAttribute('data-drag')) {
      if (index >= 0 && index !== active) move(index)
      return
    }
    const target = Math.round(el.scrollLeft / (step() || 1))
    el.removeAttribute('data-drag')
    move(target)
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
          if (e.pointerType !== 'mouse' || e.button !== 0 || (e.target as HTMLElement).closest('a')) return
          const card = (e.target as Element).closest('li')
          const index = Array.prototype.indexOf.call(e.currentTarget.children, card)
          drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft, index }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={e => {
          if (!drag.current || (!e.currentTarget.dataset.drag && Math.abs(drag.current.x - e.clientX) < 4)) return
          e.currentTarget.dataset.drag = 'true'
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
        <input type="range" min={1} max={count} value={active + 1} aria-label={copy.titles.work}
          aria-valuetext={copy.projects[active]?.title} onChange={e => move(Number(e.target.value) - 1, true)} />
      </div>}
    </section>
  )
}
