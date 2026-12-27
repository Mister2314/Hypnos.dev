import { useScene } from '../lib/reading'
import { useRef } from 'react'
import Line from '../components/Line'
import { ambient, eyebrow, gsap, prefersReducedMotion } from '../lib/scroll'
import { useCopy } from '../lib/i18n'
import { COUNTERWEIGHT } from '../lib/site'
import { useFilm } from '../lib/sequence'

export default function TheCounterweight() {
  const ref = useRef<HTMLElement>(null)
  const copy = useCopy()
  const { host } = useFilm('cw__video', {
    highDir: 'counterweight/frames-1440',
    lowDir: 'counterweight/frames-1280',
    poster: 'counterweight/poster-1920.webp',
    ease: 0.07,
  })

  useScene(
    () => {
      const q = gsap.utils.selector(ref)

      if (prefersReducedMotion) {
        gsap.set(q('.cw__quote .rv, .cw__source, .cw__personal'), { opacity: 1, y: 0, yPercent: 0 })
        return
      }

      const tl = gsap.timeline({
        defaults: { ease: 'none', duration: 1 },
        scrollTrigger: {
          trigger: ref.current,
          start: 'top top',
          end: 'bottom bottom',
          id: 'counterweight',
          scrub: 0.7,
        },
      })

      tl.from(q('.cw__quote .rv'), {
        yPercent: 42, opacity: 0, duration: .115, stagger: { amount: .095 }, ease: 'power2.out',
      }, .012)
      tl.from(q('.cw__source'), { opacity: 0, y: 10, duration: .09 }, .2)
      tl.fromTo(q('.cw__video'), { opacity: 0.4 }, { opacity: 1, duration: 1 }, 0)

      tl.fromTo(q('.cw__bloom'), { opacity: 0.1, scale: 0.82 }, { opacity: 0.28, duration: 0.4 }, 0)
      tl.to(q('.cw__bloom'), { opacity: 0.85, scale: 1.16, duration: 0.28 }, 0.4)
      tl.to(q('.cw__bloom'), { opacity: 0.45, scale: 1.0, duration: 0.32 }, 0.68)

      tl.fromTo(
        q('.cw__personal'),
        { opacity: 0, y: 16, filter: 'blur(6px)' },
        { opacity: 0.85, y: 0, filter: 'blur(0px)', duration: 0.18 },
        0.66,
      )

      ambient(q('.cw__source'), { y: -2 }, 9)
    },
    ref,
  )

  return (
    <section
      className="section section--counterweight"
      data-world="counterweight"
      id="counterweight"
      ref={ref}
    >
      <div className="cw__stage">
        <div ref={host} style={{ display: 'contents' }} />
        <div className="cw__bloom" aria-hidden="true" />
        <div className="cw__scrim" aria-hidden="true" />

        <div className="cw__inner">
          <p className="section__eyebrow">{eyebrow('counterweight', copy.titles.counterweight)}</p>

          <Line tag="h2" className="cw__quote" text={copy.cwQuote} />

          <p className="cw__source">— {COUNTERWEIGHT.source}</p>

          <p className="cw__personal">{copy.cwPersonal}</p>
        </div>
      </div>
    </section>
  )
}
