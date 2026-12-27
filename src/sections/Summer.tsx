import { useScene } from '../lib/reading'
import { useLayoutEffect, useRef } from 'react'
import Orchard from '../components/Orchard'
import Line from '../components/Line'
import { eyebrow, gsap, prefersReducedMotion } from '../lib/scroll'
import { useCopy } from '../lib/i18n'
import { markAssetReady } from '../lib/loader'

let orchard: HTMLCanvasElement | undefined
let previousBlur = 0

export default function Summer() {
  const ref = useRef<HTMLElement>(null)
  const copy = useCopy()

  useLayoutEffect(() => {
    let mounted = true
    const images = ref.current!.querySelectorAll<HTMLImageElement>('img')
    const ready = async (img: HTMLImageElement) => {
      try { await img.decode() } catch { /* Fall back to the painted background. */ }
    }
    const photo = images[0]
    const cache = orchard ??= document.createElement('canvas')
    cache.hidden = !previousBlur
    photo.parentElement!.append(cache)
    if (previousBlur) photo.style.visibility = 'hidden'
    let resizeTimer = 0
    // Rasterize once at source resolution. Keep the CSS version for browsers
    // without canvas filters, and while a new orientation is settling.
    const prepare = () => {
      if (!photo.naturalWidth || !photo.naturalHeight) return
      const scale = Math.max(photo.clientWidth / photo.naturalWidth, photo.clientHeight / photo.naturalHeight)
      if (!scale) return
      const radius = Math.max(1.5, Math.min(3, innerWidth * 0.002)) / scale
      if (Math.abs(radius - previousBlur) < 0.12) return
      const ctx = cache.getContext('2d')
      if (!ctx || !('filter' in ctx)) return
      cache.width = photo.naturalWidth
      cache.height = photo.naturalHeight
      ctx.filter = 'blur(' + radius + 'px)'
      ctx.drawImage(photo, 0, 0)
      previousBlur = radius
      cache.hidden = false
      photo.style.visibility = 'hidden'
    }
    const resize = () => {
      clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(prepare, 300)
    }
    void ready(photo).then(() => {
      if (!mounted) return
      try {
        prepare()
        window.addEventListener('resize', resize)
      } finally {
        markAssetReady('summer-orchard')
      }
    })
    void Promise.all(Array.from(images).slice(1).map(ready)).then(() => {
      if (mounted) markAssetReady('summer-hands')
    })

    return () => {
      mounted = false
      cache.remove()
      clearTimeout(resizeTimer)
      window.removeEventListener('resize', resize)
    }
  }, [])

  useScene(
    () => {
      const q = gsap.utils.selector(ref)

      if (prefersReducedMotion) {
        gsap.set(q('.rv, .summer__caption'), { autoAlpha: 1, y: 0 })
        return
      }

      const story = gsap.timeline({
        scrollTrigger: {
          trigger: ref.current,
          start: 'top top',
          end: 'bottom bottom',
          id: 'summer',
          scrub: 1.15,
        },
      })

      // Keep the original reach, hold and release timing on a diagonal path.
      const hands = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: ref.current,
          start: 'top 55%',
          end: 'bottom bottom',
          id: 'hands',
          scrub: 0.7,
        },
      })
      hands.from(q('.section__line .rv'), {
        yPercent: 24, autoAlpha: 0, stagger: { amount: .068 }, duration: .095, ease: 'power2.out',
      }, .1)
      for (const side of [-1, 1]) {
        const hand = q(side < 0 ? '.summer__reach' : '.summer__open')
        hands.fromTo(hand, { x: side * 28 + 'vw', y: side * 38 + 'vh' },
          { x: '0vw', y: '0vh', duration: 0.28 }, 0)
        hands.to(hand, { x: side * 32 + 'vw', y: side * 44 + 'vh', duration: 0.5 }, 0.38)
      }
      hands.to({}, { duration: 0.12 }, 0.88)

      story.fromTo(q('.summer__image'),
        { scale: 1.13, xPercent: 1.2, yPercent: 0.8 },
        { scale: 1.035, xPercent: -1.2, yPercent: -0.8, ease: 'none' },
        0,
      )
      story.fromTo(q('.summer__light'),
        { xPercent: 16, yPercent: 3, opacity: 0.12 },
        { xPercent: -13, yPercent: -5, opacity: 0.28, ease: 'none' },
        0,
      )
      story.fromTo(q('.orchard__high'),
        { xPercent: 12, yPercent: -12, rotation: 4 },
        { xPercent: -3, yPercent: -4, rotation: -4, duration: .93, ease: 'none' }, 0)
      story.fromTo(q('.orchard__low'),
        { xPercent: -22, yPercent: 23, rotation: -6 },
        { xPercent: -4, yPercent: 6, rotation: 4, duration: .93, ease: 'none' }, 0)
      story.fromTo(q('.orchard__dust'),
        { xPercent: 3, yPercent: 7, opacity: .4 },
        { xPercent: -5, yPercent: -8, opacity: .94, duration: .93, ease: 'none' }, 0)
      story.from(q('.summer__caption'), {
        y: 14,
        autoAlpha: 0,
        duration: 0.18,
        ease: 'power2.out',
      }, 0.58)
      story.to(q('.summer__wash'), { opacity: 0.96, duration: 0.25, ease: 'none' }, 0.68)
    },
    ref,
  )

  return (
    <section className="section section--summer" data-world="summer" id="summer" ref={ref}>
      <div className="summer__stage">
        <div className="summer__image" aria-hidden="true">
          <img src="/images/summer-orchard.webp" alt="" decoding="async" fetchPriority="high" />
        </div>
        <div className="summer__wash" aria-hidden="true" />
        <div className="summer__light" aria-hidden="true" />
        <Orchard />
        <div className="summer__inner">
          <p className="section__eyebrow">{eyebrow('summer', copy.titles.summer)}</p>
          <div className="summer__phrase">
            <div className="summer__hand summer__reach">
              <img src={import.meta.env.BASE_URL + 'hands/hand-reach.webp'} width={1200} height={800} alt={copy.a11y.handsReach} />
            </div>
            <Line className="section__line" text={copy.summerLine} />
            <div className="summer__hand summer__open">
              <img src={import.meta.env.BASE_URL + 'hands/hand-open.webp'} width={1200} height={742} alt={copy.a11y.handsOpen} />
            </div>
          </div>
          <p className="summer__caption">
            <em>{copy.summerCaptionFilm}</em>
            {copy.summerCaptionRest}
          </p>
        </div>
      </div>
    </section>
  )
}

