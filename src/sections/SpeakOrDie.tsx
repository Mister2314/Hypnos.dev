

import { useEffect, useRef } from 'react'
import { ambient, eyebrow, gsap, prefersReducedMotion, useGSAP } from '../lib/scroll'
import { SPEAK } from '../lib/site'
import { useCopy } from '../lib/i18n'
import { mountSequence } from '../lib/sequence'

// Paint the soft outline once. Scrubbing only crossfades the two layers.
function FocusText({ text }: { text: string }) {
  return (
    <>
      <span className="speak__soft" aria-hidden="true" data-ink={text} />
      <span className="speak__ink">{text}</span>
    </>
  )
}

export default function SpeakOrDie() {
  const ref = useRef<HTMLElement>(null)
  const copy = useCopy()
  const sq = copy.speakQ
  const pivot = sq.words[sq.speak]
  const [before, after] = copy.speakAnswer.split(pivot)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(
    () =>
      mountSequence({
        canvas: canvasRef.current!,
        trigger: ref.current,
        highDir: 'speak/frames-1280',
        lowDir: 'speak/frames-854',
        poster: 'speak/poster-1280.webp',
        ease: 0.08,
      }),
    [],
  )

  useGSAP(
    () => {
      const q = gsap.utils.selector(ref)

      if (prefersReducedMotion) {
        gsap.set(
          q(
            '.speak__word, .speak__qmark, .speak__source, .speak__admission, .speak__answer, .speak__reflect, .speak__strike, .speak__underline',
          ),
          { opacity: 1, scaleX: 1 },
        )
        return
      }

      // v19: "?" də söz qrupunun giriş effektinə daxildir (əvvəl effektsiz
      // dayanırdı — ambient onun opacity-sini üstələyirdi)
      gsap.from(q('.speak__source span'), {
        opacity: 0,
        y: 10,
        duration: 0.7,
        ease: 'power2.out',
        scrollTrigger: { trigger: q('.speak__source')[0], start: 'top 92%' },
      })

      const tl = gsap.timeline({
        defaults: { ease: 'none', duration: 1 },
        scrollTrigger: {
          trigger: ref.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.6,
          invalidateOnRefresh: true,
        },
      })

      // v28: sual sözləri də SCRUB-a bağlıdır — əvvəl ayrı trigger idi və
      // fəsil ekrana gəlməmiş oynayıb bitirdi (sahibin şikayəti: "effektsiz qalıb").
      tl.from(
        q('.speak__word, .speak__qmark'),
        {
          yPercent: 70,
          opacity: 0,
          duration: 0.16,
          stagger: 0.012,
          ease: 'power3.out',
        },
        0,
      )

      tl.from(q('.speak__question .speak__ink'), {
        opacity: 0, duration: 0.13, stagger: 0.012, ease: 'power2.out',
      }, 0.03)
      tl.from(q('.speak__question .speak__soft'), {
        opacity: 1, duration: 0.14, stagger: 0.012,
      }, 0.02)

      tl.fromTo(q('.speak__strike'), { scaleX: 0 }, { scaleX: 1, duration: 0.14 }, 0.06)

      tl.fromTo(q('.speak__underline'), { scaleX: 0 }, { scaleX: 1, duration: 0.18 }, 0.24)

      tl.fromTo(
        q('.speak__admission'),
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.18 },
        0.38,
      )

      // Read layout offsets only on initialization and refresh. Both positions
      // share .speak__inner as origin, independent of the sticky stage.
      const source = q('.speak__pole--speak')[0] as HTMLElement
      const answer = q('.speak__answer')[0] as HTMLElement
      const word = ref.current!.querySelector<HTMLElement>('.speak__pivot')
      tl.set(answer, { opacity: 1 }, word ? 0 : .69)
      if (word) {
        const centerScale = () => Math.min(1.6, answer.clientWidth * .86 / word.offsetWidth)
        const startY = () => source.offsetTop - answer.offsetTop - word.offsetTop
          + (source.offsetHeight - word.offsetHeight) / 2
        tl.fromTo(word, {
          x: () => source.offsetLeft - answer.offsetLeft - word.offsetLeft,
          y: startY,
          scale: () => source.offsetWidth / word.offsetWidth,
          transformOrigin: 'left center',
        }, {
          x: () => (answer.clientWidth - word.offsetWidth * centerScale()) / 2 - word.offsetLeft,
          y: () => startY() * .5,
          scale: centerScale,
          duration: .095,
          ease: 'power2.inOut',
        }, .52)
        tl.to(word, { x: 0, y: 0, scale: 1, duration: .095, ease: 'power2.inOut' }, .635)
        tl.fromTo(word, { opacity: 0 }, { opacity: 1, duration: .045 }, .51)
      }
      // Briefly clear the path before the word crosses the attribution.
      tl.to(q('.speak__question'), { opacity: 0, duration: .055 }, .51)
      tl.to(q('.speak__source, .speak__admission'), { opacity: 0, duration: .04 }, .54)
      tl.to(q('.speak__question'), { opacity: .72, duration: .11 }, .67)
      tl.to(q('.speak__source'), { opacity: .84, duration: .08 }, .72)
      tl.to(q('.speak__admission'), { opacity: 1, duration: .08 }, .72)
      if (word) tl.from(q('.speak__rest'), { opacity: 0, duration: .10 }, .69)

      tl.fromTo(q('.speak__reflect'), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.18 }, 0.76)

      tl.fromTo(
        q('.speak__rim'),
        { opacity: 0.18, scale: 1.05 },
        { opacity: 0.6, scale: 1.25, duration: 1 },
        0,
      )

      tl.fromTo(q('.speak__video'), { opacity: 0.5 }, { opacity: 1, duration: 1 }, 0)

      // v19: ambient yalnız scale float — opacity giriş effektinə qarışmır
      ambient(q('.speak__qmark'), { scale: 1.14 }, 4.5)
    },
    { scope: ref, dependencies: [copy] },
  )

  return (
    <section className="section section--speak" data-world="speak" id="speak" ref={ref}>
      <div className="speak__stage">
        <canvas ref={canvasRef} className="speak__video" aria-hidden="true" />
        <div className="speak__scrim" aria-hidden="true" />
        <div className="speak__rim" aria-hidden="true" />

        <div className="speak__inner">
          <p className="section__eyebrow">{eyebrow('speak', copy.titles.speak)}</p>

          <h2 className="speak__question">
            {sq.words.map((w, i) => (
              <span key={i}>
                {i > 0 && ' '}
                {i === sq.speak ? (
                  <span className="speak__word speak__pole speak__pole--speak">
                    <FocusText text={w} />
                    <span className="speak__underline" aria-hidden="true" />
                  </span>
                ) : i === sq.die ? (
                  <span className="speak__word speak__pole speak__pole--die">
                    <FocusText text={w} />
                    <span className="speak__strike" aria-hidden="true" />
                  </span>
                ) : (
                  <span className="speak__word"><FocusText text={w} /></span>
                )}
                {i === sq.words.length - 1 && <span className="speak__qmark"><FocusText text={sq.qmark} /></span>}
              </span>
            ))}
          </h2>

          <p className="speak__source"><span>— {SPEAK.source}</span></p>

          <p className="speak__admission">{copy.speakAdmission}</p>

          <p className="speak__answer">
            {after === undefined ? copy.speakAnswer : (
              <>
                {before && <span className="speak__rest">{before}</span>}
                <span className="speak__pivot">{pivot}</span>
                <span className="speak__rest">{after}</span>
              </>
            )}
          </p>
          <p className="speak__reflect">{copy.speakReflection}</p>
        </div>
      </div>
    </section>
  )
}
