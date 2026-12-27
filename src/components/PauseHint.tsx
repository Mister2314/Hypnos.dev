import { useEffect, useState } from 'react'
import { useCopy } from '../lib/i18n'

const VIDEO_WORLDS = ['leap', 'speak', 'counterweight', 'sapere']
const IDLE_MS = 1000
const pointer = () => window.matchMedia('(pointer: coarse)').matches ? 'hintSwipe' : 'hintNotStuck'

export default function PauseHint() {
  const copy = useCopy()
  const [on, setOn] = useState(false)
  const [hint, setHint] = useState<'hintSwipe' | 'hintNotStuck' | 'hintKey'>(pointer)

  useEffect(() => {
    let lastY = window.scrollY
    let timer = 0
    const check = () => {
      const mid = window.innerHeight / 2
      const inVideo = VIDEO_WORLDS.some(id => {
        const rect = document.getElementById(id)?.getBoundingClientRect()
        return rect && rect.top <= mid && rect.bottom > mid
      })
      setOn(inVideo)
    }

    const schedule = () => {
      window.clearTimeout(timer)
      setOn(false)
      timer = window.setTimeout(check, IDLE_MS)
    }
    const scroll = () => {
      if (lastY === window.scrollY) return
      lastY = window.scrollY
      schedule()
    }
    const touch = () => setHint('hintSwipe')
    const wheel = () => setHint('hintNotStuck')
    const key = (event: KeyboardEvent) => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' '].includes(event.key)) setHint('hintKey')
    }
    const controller = new AbortController()
    const options = { passive: true, signal: controller.signal }
    window.addEventListener('scroll', scroll, options)
    window.addEventListener('resize', schedule, options)
    window.addEventListener('touchstart', touch, options)
    window.addEventListener('wheel', wheel, options)
    window.addEventListener('keydown', key, options)
    window.matchMedia('(pointer: coarse)').addEventListener('change', () => setHint(pointer()), options)
    schedule()
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [])

  return (
    <div className="pause-hint" data-visible={on} aria-hidden={!on}>
      <span className="pause-hint__pulse" aria-hidden="true" />
      <span className="pause-hint__copy">{copy[hint]}</span>
      <span className="pause-hint__rule" aria-hidden="true" />
    </div>
  )
}
