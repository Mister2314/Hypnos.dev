import { useScene } from '../lib/reading'
import { useRef } from 'react'
import { ambient, eyebrow, gsap, prefersReducedMotion } from '../lib/scroll'
import { SPEAK } from '../lib/site'
import { useCopy } from '../lib/i18n'
import { useFilm } from '../lib/sequence'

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
  const { host } = useFilm('speak__video', {
    highDir: 'speak/frames-1280',
    lowDir: 'speak/frames-854',
    poster: 'speak/poster-1280.webp',
    ease: 0.08,
  })

  useScene(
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

      const tl = gsap.timeline({
        defaults: { ease: 'none', duration: 1 },
        scrollTrigger: {
          trigger: ref.current,
          start: 'top top',
          end: 'bottom bottom',
          id: 'speak',
          scrub: .42,
          invalidateOnRefresh: true,
        },
      })

      const source = q('.speak__pole--speak')[0] as HTMLElement
      const answer = q('.speak__answer')[0] as HTMLElement
      const word = ref.current!.querySelector<HTMLElement>('.speak__pivot')
      const ink = q('.speak__question .speak__ink')
      const intro = q('.speak__source, .speak__admission')
      // Explicit start states also apply when seeking back through the seam.
      gsap.set(q('.speak__word, .speak__qmark, .speak__ink, .speak__inner'), { opacity: 0 })
      gsap.set(q('.speak__rest, .speak__pivot, .speak__travel'), { opacity: 0 })
      gsap.set(answer, { opacity: word ? 1 : 0 })
      tl.to(q('.speak__inner'), { opacity: 1, duration: .045 }, 0)
      tl.fromTo(q('.speak__word, .speak__qmark'), { opacity: 0, yPercent: 46 },
        { opacity: 1, yPercent: 0, duration: .10, stagger: { amount: .07 }, ease: 'power2.out' }, .024)
      tl.fromTo(ink, { opacity: 0 }, { opacity: 1, duration: .09, stagger: { amount: .07 } }, .038)
      tl.fromTo(q('.speak__question .speak__soft'), { opacity: 1 },
        { opacity: 0, duration: .10, stagger: { amount: .07 } }, .034)
      tl.fromTo(q('.speak__source'), { opacity: 0, y: 8 }, { opacity: .84, y: 0, duration: .065 }, .19)
      tl.fromTo(q('.speak__strike'), { scaleX: 0 }, { scaleX: 1, duration: .074 }, .235)
      tl.fromTo(q('.speak__underline'), { scaleX: 0 }, { scaleX: 1, duration: .085 }, .305)
      tl.fromTo(q('.speak__admission'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .075 }, .375)

      if (word) {
        // Measure untransformed layout, not a word already in flight. A single
        // span carries the gold ink all the way into the translated answer.
        const scale = () => Math.min(1.65, answer.clientWidth * .86 / word.offsetWidth)
        const startY = () => source.offsetTop - answer.offsetTop - word.offsetTop
          + (source.offsetHeight - word.offsetHeight) / 2
        tl.fromTo(word, {
          x: () => source.offsetLeft - answer.offsetLeft - word.offsetLeft,
          y: startY,
          scale: () => source.offsetWidth / word.offsetWidth,
          transformOrigin: 'left center',
        }, {
          x: () => (answer.clientWidth - word.offsetWidth * scale()) / 2 - word.offsetLeft,
          y: () => answer.parentElement!.clientHeight / 2 - answer.offsetTop - word.offsetTop - word.offsetHeight / 2,
          scale, duration: .125, ease: 'power2.inOut',
        }, .515)
        tl.to(word, { opacity: 1, duration: .035 }, .486)
        tl.to(q('.speak__question'), { opacity: .18, y: -12, duration: .08 }, .49)
        tl.to(intro, { opacity: 0, y: -10, duration: .048 }, .49)
        tl.fromTo(q('.speak__travel'), { scaleX: 0, opacity: 0 },
          { scaleX: 1, opacity: .86, duration: .085, ease: 'power2.out' }, .56)
        tl.to(word, { x: 0, y: 0, scale: 1, duration: .112, ease: 'power2.inOut' }, .664)
        tl.to(q('.speak__travel'), { scaleX: 0, opacity: 0, transformOrigin: 'right center', duration: .065 }, .752)
        tl.to(q('.speak__rest'), { opacity: 1, duration: .057, stagger: { amount: .012 } }, .782)
        tl.to(q('.speak__question'), { opacity: .72, y: 0, duration: .058 }, .847)
        tl.to(q('.speak__source'), { opacity: .84, y: 0, duration: .05 }, .876)
        tl.to(q('.speak__admission'), { opacity: 1, y: 0, duration: .05 }, .90)
      } else {
        tl.to(answer, { opacity: 1, duration: .11 }, .67)
      }
      tl.fromTo(q('.speak__reflect'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .06 }, .94)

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
    ref,
  )

  return (
    <section className="section section--speak" data-world="speak" id="speak" ref={ref}>
      <div className="speak__stage">
        <div ref={host} style={{ display: 'contents' }} />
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
                <span className="speak__pivot">{pivot}<span className="speak__travel" aria-hidden="true" /></span>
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
