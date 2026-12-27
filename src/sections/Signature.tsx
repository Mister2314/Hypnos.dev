import { useScene } from '../lib/reading'
import { useRef } from 'react'
import Line from '../components/Line'
import SocialLinks from '../components/SocialLinks'
import { PROJECTS, SITE } from '../lib/site'
import { eyebrow, gsap, prefersReducedMotion } from '../lib/scroll'
import { useCopy } from '../lib/i18n'

export default function Signature() {
  const ref = useRef<HTMLElement>(null)
  const copy = useCopy()
  const pen = useRef<gsap.core.Timeline | null>(null)

  useScene(
    () => {
      const q = gsap.utils.selector(ref)

      if (prefersReducedMotion) {
        gsap.set(
          q('.signature__close .rv, .signature__work li, .signature__ink'),
          { opacity: 1, y: 0, yPercent: 0 },
        )
        return
      }

      gsap.from(q('.signature__close .rv'), {
        yPercent: 70,
        opacity: 0,
        filter: 'blur(8px)',
        duration: 0.9,
        stagger: 0.045,
        ease: 'power3.out',
        scrollTrigger: { id: 'signature__close', trigger: q('.signature__close')[0], start: 'top 82%' },
      })

      gsap.from(q('.signature__social li, .signature__work li'), {
        y: 20,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power3.out',
        scrollTrigger: { id: 'signature__social', trigger: q('.signature__social')[0], start: 'top 92%' },
      })

      gsap.from(q('.signature__rule'), {
        scaleX: 0,
        transformOrigin: 'left center',
        duration: 1.2,
        ease: 'power3.inOut',
        scrollTrigger: { id: 'signature__rule', trigger: q('.signature__rule')[0], start: 'top 96%' },
      })

      const writing = gsap.timeline({
        scrollTrigger: { id: 'signature__title-mask', trigger: q('.signature__title-mask')[0], start: 'top 91%' },
      })
      pen.current = writing
      for (const stroke of ref.current!.querySelectorAll<SVGPathElement>('.signature__ink path')) {
        const length = stroke.getTotalLength()
        writing.fromTo(stroke, { strokeDasharray: length + 1, strokeDashoffset: length + 1 },
          { strokeDashoffset: 0, duration: length / 930, ease: 'power1.inOut' })
      }
      writing.to(q('.signature__replay'), { opacity: .85, duration: .28 })

      gsap.from(q('.signature__mark'), {
        opacity: 0,
        y: 14,
        duration: 0.8,
        ease: 'power3.out',
        scrollTrigger: { id: 'signature__mark', trigger: q('.signature__mark')[0], start: 'top 96%' },
      })
    },
    ref,
  )

  return (
    <section className="section section--signature" data-world="signature" id="signature" ref={ref}>
      <p className="section__eyebrow">{eyebrow('signature', copy.titles.signature)}</p>

      <Line tag="h2" className="signature__close" text={copy.signatureClose} />

      <SocialLinks signature />

      <ul className="signature__work">
        {PROJECTS.slice(0, 2).map((p) => (
          <li key={p.title}>
            {p.published && p.href ? (
              <a href={p.href} target="_blank" rel="noreferrer noopener">
                {p.title}
              </a>
            ) : (
              <span>{p.title} · {copy.workLine}</span>
            )}
          </li>
        ))}
      </ul>

      <span className="signature__rule" aria-hidden="true" />

      <div className="signature__title-mask">
        <svg className="signature__ink" viewBox="0 0 620 242" role="img" aria-label={SITE.name}>
          <path d="M32 116C6 89 98 40 158 40C197 40 124 100 90 173C108 125 149 75 178 28" />
          <path d="M274 32C271 10 219 59 136 103C118 113 122 96 146 106C180 121 164 185 236 165" />
          <path d="M157 145C213 106 274 27 245 38C224 45 182 129 175 147C203 109 227 100 218 119C198 154 213 154 247 122" />
          <path d="M289 114C286 91 230 126 241 143C250 155 284 118 295 103C264 154 290 150 324 110" />
          <path d="M327 102C302 146 318 160 367 98C344 156 298 233 272 211C255 196 345 151 383 132" />
          <path d="M429 107C428 88 380 118 383 135C386 154 417 119 434 97C402 157 439 128 474 88C518 38 502 19 478 53C454 86 421 170 502 115L549 84" />
          <path strokeWidth="1.7" d="M58 200Q237 153 558 140Q612 138 562 144L464 154" />
        </svg>
        {!prefersReducedMotion && (
          <button className="signature__replay" type="button" aria-label={copy.a11y.replaySignature}
            onClick={() => pen.current?.restart()}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.45" aria-hidden="true">
              <path d="M4 10a8 8 0 1 1 .8 6M4 4v6h6" />
            </svg>
          </button>
        )}
      </div>

      <p className="signature__mark" aria-hidden="true">
        Sapere aude
      </p>
    </section>
  )
}
