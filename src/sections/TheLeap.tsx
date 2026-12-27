

import { Fragment, useEffect, useRef } from 'react'
import Line from '../components/Line'
import { ambient, eyebrow, gsap, prefersReducedMotion, useGSAP } from '../lib/scroll'
import { LEAP } from '../lib/site'
import { useCopy } from '../lib/i18n'
import { mountSequence } from '../lib/sequence'

export default function TheLeap() {
  const ref = useRef<HTMLElement>(null)
  const copy = useCopy()
  const nahWords = copy.leapNah.split(' ')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(
    () =>
      mountSequence({
        canvas: canvasRef.current!,
        trigger: ref.current,
        highDir: 'leap/frames-1440',
        lowDir: 'leap/frames-960',
        poster: 'leap/poster-1920.webp',
        // v20: mobil portret kəsimdə Miles-in üzü sağ-mərkəzdədir (~0.68) —
        // kadro onu mərkəzə alır (şəkilə özüm baxıb təyin etdim)
        focusXMobile: 0.72,
        ease: 0.07,
      }),
    [],
  )

  useGSAP(
    () => {
      const q = gsap.utils.selector(ref)
      const echoes = q('.leap__echo')
      const words = q('.leap__nw')

      if (prefersReducedMotion) {
        gsap.set(q('.leap__quote .rv, .leap__source'), { opacity: 1, y: 0, yPercent: 0 })
        gsap.set(words, {
          opacity: 1,
          x: 0,
        })
        return
      }

      // The incoming frame overlaps the receding orchard, then meets the
      // viewport exactly when the existing frame sequence takes control.
      const entry = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'top top', scrub: true },
      })
      entry.from(q('.leap__stage'), {
        scale: 0.66, rotation: -3.5, transformOrigin: '50% 0%', duration: 1,
      }, 0)
      entry.fromTo(q('.leap__stage'), { yPercent: 4 }, { yPercent: -12, duration: .52, ease: 'sine.inOut' }, 0)
        .to(q('.leap__stage'), { yPercent: 0, duration: .48, ease: 'sine.inOut' }, .52)
      entry.from(q('.leap__inner'), { opacity: 0, y: 35, duration: 0.34 }, 0.66)
      entry.to(q('.leap__frame'), { opacity: 0, duration: 0.32 }, 0.68)

      gsap.set(words, {
        opacity: 0,
        x: () => gsap.utils.random(-14, 14),
      })

      const tl = gsap.timeline({
        defaults: { ease: 'none', duration: 1 },
        scrollTrigger: {
          trigger: ref.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.7,
        },
      })

      tl.fromTo(q('.leap__rush'), { scale: 1, opacity: .58 },
        { scale: 1.48, opacity: 0, duration: .19 }, 0)
      tl.fromTo(q('.leap__video'), { opacity: 0.4 }, { opacity: 1, duration: 1 }, 0)

      tl.fromTo(q('.leap__halftone'), { opacity: 0 }, { opacity: 0.4, duration: 0.25 }, 0.05)
      tl.to(q('.leap__halftone'), { opacity: 0.26, duration: 0.2 }, 0.78)

      tl.from(
        q('.leap__quote .rv'),
        { yPercent: 110, duration: 0.06, ease: 'steps(3)', stagger: 0.012 },
        0.02,
      )

      tl.from(q('.leap__source'), { opacity: 0, y: 10, duration: 0.07 }, 0.24)

      tl.to(
        words,
        {
          opacity: 1,
          x: 0,
          duration: 0.08,
          ease: 'power3.out',
          stagger: 0.012,
        },
        0.5,
      )

      // Fade a pre-painted pair of offset inks. Avoid rasterizing a new
      // text shadow for each word on each frame of the jump.
      tl.to(echoes, { opacity: 0, duration: .08, ease: 'power3.out', stagger: .012 }, .5)
      tl.to(echoes, { opacity: .8, duration: .015 }, .73)
      tl.to(echoes, { opacity: 0, duration: .02 }, .745)

      const riseTargets = [canvasRef.current, q('.leap__inner')[0]].filter(Boolean)
      tl.to(riseTargets, { yPercent: -3.5, duration: 0.16, ease: 'power2.inOut' }, 0.8)

      ambient(q('.leap__source'), { y: -2 }, 9)
    },
    { scope: ref, dependencies: [copy] },
  )

  return (
    <section className="section section--leap" data-world="leap" id="leap" ref={ref}>
      <div className="leap__stage">
        <canvas ref={canvasRef} className="leap__video" aria-hidden="true" />
        <div className="leap__halftone" aria-hidden="true" />
        <div className="leap__scrim" aria-hidden="true" />

        {!prefersReducedMotion && (
          <>
            <div className="leap__frame" aria-hidden="true" />
            <svg className="leap__rush" viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true">
              <path fill="currentColor" d="M0 18 258 160 0 24 M50 0 225 117 58 0 M0 78 148 142 0 80 M0 549 178 465 0 556 M0 580 260 441 0 590 M127 620 268 510 132 620 M990 0 784 138 1000 1 M1000 29 688 212 1000 35 M1000 86 868 149 1000 88 M1000 554 722 410 1000 563 M1000 595 838 487 1000 603 M902 620 743 498 909 620" />
              <path fill="#ff5279" d="M0 46 258 175 0 50 M1000 52 746 188 1000 55 M91 620 300 480 99 620 M1000 576 780 452 1000 581" />
            </svg>
          </>
        )}
        <div className="leap__inner">
          <p className="section__eyebrow">{eyebrow('leap', copy.titles.leap)}</p>

          <Line tag="h2" className="leap__quote" text={copy.leapQuote} />

          <p className="leap__source">— {LEAP.source}</p>

          <p className="leap__nah" aria-label={copy.leapNah}>
            {nahWords.map((w, i) => (
              <Fragment key={i}>
                <span className="leap__nw" aria-hidden="true">
                  {!prefersReducedMotion && <span className="leap__echo" data-copy={w} />}
                  {w}
                </span>
                {i < nahWords.length - 1 ? ' ' : ''}
              </Fragment>
            ))}
          </p>
        </div>
      </div>
    </section>
  )
}
