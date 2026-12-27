import { Fragment, useRef } from 'react'
import { scrollToId } from '../lib/lenis'
import { isLoaderDone, onLoaderProgress } from '../lib/loader'
import { SITE } from '../lib/site'
import { ambient, getWorld, gsap, prefersReducedMotion, useGSAP } from '../lib/scroll'
import { fmt, useCopy } from '../lib/i18n'

export default function Hero({ playback }: { playback: { intro: number } }) {
  const ref = useRef<HTMLElement>(null)
  const copy = useCopy()

  useGSAP(
    () => {
      const q = gsap.utils.selector(ref)

      if (prefersReducedMotion) return

      let off: (() => void) | undefined
      if (playback.intro < 1) {
        const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
        tl.from(q('.hero__eyebrow'), { y: 20, opacity: 0, duration: 0.7 })
          .from(
            q('.hero__word'),
            { yPercent: 60, opacity: 0, filter: 'blur(10px)', duration: 1.1, stagger: 0.09 },
            '-=0.35',
          )
          .from(q('.hero__sub, .hero__work'), { y: 18, opacity: 0, duration: 0.8 }, '-=0.6')
          .from(q('.hero__cue'), { opacity: 0, duration: 0.6 }, '-=0.35')
        tl.eventCallback('onUpdate', () => { playback.intro = tl.progress() })
        if (isLoaderDone()) tl.progress(playback.intro).play()
        else off = onLoaderProgress(() => {
          if (isLoaderDone() && tl.paused()) tl.play()
        })
      }

      gsap.fromTo(q('.hero__still'), { scale: 1.13 }, {
        scale: 1.22,
        yPercent: 30,
        opacity: 0,
        ease: 'none',
        scrollTrigger: { id: 'hero-still', trigger: ref.current, start: 'top top', end: 'bottom top', scrub: 0.5 },
      })

      gsap.timeline({
        scrollTrigger: { id: 'hero-exit', trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true },
      })
        .to(q('.hero__footer'), { autoAlpha: 0, duration: .14, ease: 'none' }, 0)
        .to(q('.hero__inner'), { yPercent: -12, scale: .94, autoAlpha: 0, duration: .46, ease: 'none' }, 0)
        .to({}, { duration: .54 }, .46)

      ambient(q('.hero__sign'), { y: -6, rotate: -0.9 }, 7)

      ambient(q('.hero__cue-text'), { y: 3, opacity: 0.55 }, 4.5)
      return off
    },
    // v14: dil dəyişəndə animasiyalar yeni elementlərə qurulur — köhnələrinə yox
    { scope: ref, dependencies: [copy] },
  )

  return (
    <section className="section section--hero" data-world="hero" id="hero" ref={ref}>
      <div className="hero__still" aria-hidden="true" />
      <div className="hero__inner">
        <p className="section__eyebrow hero__eyebrow">Portfolio · 2026</p>
        <h1 className="hero__title">
          {copy.heroTitle.map((w, i) => (
            <Fragment key={i}>
              {i > 0 && ' '}
              <span className={i === copy.heroTitle.length - 1 ? 'hero__word hero__word--name' : 'hero__word'}>
                {w}
              </span>
            </Fragment>
          ))}
        </h1>
        <p className="hero__sub">{copy.heroSub}</p>
        <button type="button" className="hero__work" onClick={() => scrollToId('work')}>
          <span aria-hidden="true">{getWorld('work')?.n}</span>{copy.heroWork}
        </button>
      </div>

      <div className="hero__footer">
        <p className="hero__sign" aria-label={fmt(copy.a11y.signed, { name: SITE.name })}>
          {SITE.name}
        </p>

        <button className="hero__cue" type="button" onClick={() => scrollToId('leap')}>
          <span className="hero__cue-line" />
          <span className="hero__cue-text">{copy.heroCue}</span>
        </button>
      </div>
    </section>
  )
}
