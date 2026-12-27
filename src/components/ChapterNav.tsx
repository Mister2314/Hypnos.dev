

import { useEffect, useRef, useState } from 'react'
import { WORLDS } from '../lib/scroll'
import { scrollToId } from '../lib/lenis'
import { fmt, useCopy } from '../lib/i18n'

const CHAPTERS = WORLDS.filter((w) => w.n !== '')

export default function ChapterNav() {
  const copy = useCopy()
  const [active, setActive] = useState<string>('')
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const chapter = CHAPTERS.find(w => w.id === active)
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const targets = WORLDS.map((w) =>
      document.querySelector<HTMLElement>(`[data-world="${w.id}"]`),
    ).filter((el): el is HTMLElement => el !== null)
    if (!targets.length) return

    // Percentage root margins are relative to width, even on the vertical axis.
    let io: IntersectionObserver
    const observe = () => {
      io?.disconnect()
      const margin = Math.max(0, Math.floor(window.innerHeight / 2) - 1)
      io = new IntersectionObserver(entries => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setActive((e.target as HTMLElement).dataset.world ?? '')
          }
        }
      }, { rootMargin: '-' + margin + 'px 0px' })
      for (const el of targets) io.observe(el)
    }
    observe()
    window.addEventListener('resize', observe)
    return () => {
      io.disconnect()
      window.removeEventListener('resize', observe)
    }
    // v25: `<main key={lang}>` dil dəyişəndə bölmələri YENİDƏN yaradır —
    // observer köhnə (artıq DOM-dan çıxmış) elementlərə baxırdı və
    // fəsil göstəricisi donurdu. `copy` asılılığı yenidən qurur.
  }, [copy])

  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        trigger.current?.focus({ preventScroll: true })
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', key)
    }
  }, [open])

  return (
    <nav className="chapter-nav" ref={ref} aria-label={copy.a11y.chapters} data-open={open}
      onBlur={e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
      <button type="button" className="chapter-nav__toggle" ref={trigger}
        aria-expanded={open} aria-controls="chapter-list"
        aria-label={copy.a11y.chapters + (chapter ? ' · ' + copy.titles[chapter.id] : '')}
        onClick={() => setOpen(value => !value)}>
        <span className="chapter-nav__index" aria-hidden="true">
          {open || !chapter ? (
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeLinecap="round">
              <path d={open ? 'M3 3l10 10M13 3 3 13' : 'M1 3h1m3 0h10M1 8h1m3 0h10M1 13h1m3 0h10'} />
            </svg>
          ) : chapter.n}
        </span>
        <span className="chapter-nav__scale" aria-hidden="true">
          {CHAPTERS.map(w => (
            <i key={w.id} data-current={w.id === active} style={{ color: w.accent }} />
          ))}
        </span>
      </button>
      <ol id="chapter-list" className="chapter-nav__list" data-lenis-prevent="" inert={!open}>
        {CHAPTERS.map((w) => (
          <li key={w.id} className="chapter-nav__item">
            <button
              type="button"
              className="chapter-nav__link"
              style={{ '--accent': w.accent } as React.CSSProperties}
              data-active={active === w.id ? '1' : '0'}
              onClick={() => {
                setOpen(false)
                trigger.current?.focus({ preventScroll: true })
                scrollToId(w.id)
              }}
              aria-current={active === w.id ? 'true' : undefined}
              aria-label={fmt(copy.a11y.chapter, { n: w.n, title: copy.titles[w.id] ?? w.title })}
            >
              <span className="chapter-nav__label">
                <span className="chapter-nav__num">{w.n}</span>
                <span className="chapter-nav__title">{copy.titles[w.id] ?? w.title}</span>
              </span>
              <span className="chapter-nav__dot" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
}
