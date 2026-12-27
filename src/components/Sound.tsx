import { useEffect, useRef, useState } from 'react'
import { SITE } from '../lib/site'
import { isLoaderDone, markAssetReady, onLoaderProgress } from '../lib/loader'
import { useCopy } from '../lib/i18n'

export default function Sound() {
  const copy = useCopy()
  const toggleRef = useRef(() => {})
  const [on, setOn] = useState(false)
  const [blocked, setBlocked] = useState(false)

  useEffect(() => {
    const audio = new Audio()
    audio.muted = true
    audio.loop = true
    audio.volume = 0.34
    audio.preload = 'auto'
    const controller = new AbortController()
    const { signal } = controller
    let wanted = true
    let url = ''
    let pending = false
    const src = import.meta.env.BASE_URL + SITE.track.src

    // Fetch the complete track even on browsers that ignore preload on mobile.
    const prepare = async () => {
      try {
        const response = await fetch(src, { signal })
        if (!response.ok) throw new Error(String(response.status))
        const blob = await response.blob()
        if (signal.aborted || audio.src) return
        url = URL.createObjectURL(blob)
        audio.src = url
      } catch {
        if (signal.aborted || audio.src) return
        audio.oncanplaythrough = () => markAssetReady('music')
        audio.src = src
        audio.load()
        return
      }
      audio.load()
      markAssetReady('music')
    }
    void prepare()

    audio.onplaying = () => {
      if (audio.muted || audio.paused) return
      setOn(true)
      setBlocked(false)
    }
    audio.onpause = () => { if (audio.paused) setOn(false) }

    const start = async () => {
      if (!wanted || !isLoaderDone() || pending || !audio.paused) return
      if (!audio.src) audio.src = src
      pending = true
      try {
        await audio.play()
      } catch {
        if (!signal.aborted && wanted) {
          setOn(false)
          setBlocked(true)
        }
      } finally {
        pending = false
      }
    }
    let warming = false
    let revealed = false
    const off = onLoaderProgress(pct => {
      if (revealed) return
      if (isLoaderDone()) {
        revealed = true
        audio.pause()
        if (audio.readyState >= 1) audio.currentTime = 0
        audio.muted = false
        void start()
      } else if (pct >= 1 && !warming && audio.src) {
        // Warm the decoder during the curtain fade. Muted playback grants no permission.
        warming = true
        void audio.play().catch(() => { /* Try again after reveal. */ })
      }
    })
    const retry = (event: Event) => {
      if (!event.isTrusted) return
      if (event.target instanceof Element && event.target.closest('.sound-btn')) return
      void start()
    }
    for (const event of ['click', 'touchend', 'keydown']) {
      window.addEventListener(event, retry, { signal, passive: true })
    }
    toggleRef.current = () => {
      if (!revealed) return
      wanted = audio.paused
      if (wanted) void start()
      else audio.pause()
    }
    return () => {
      off()
      controller.abort()
      audio.onplaying = audio.onpause = audio.oncanplaythrough = null
      audio.pause()
      audio.removeAttribute('src')
      if (url) URL.revokeObjectURL(url)
    }
  }, [])

  return (
    <button
      type="button"
      className="sound-btn"
      onClick={() => toggleRef.current()}
      aria-pressed={on}
      data-blocked={blocked ? '1' : '0'}
      aria-label={on ? copy.a11y.soundOff : copy.a11y.soundOn}
      title={SITE.track.title}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9.4h3.3L12 5.5v13L7.3 14.6H4z" />
        {on ? (
          <>
            <path d="M15.3 9.3a4 4 0 0 1 0 5.4" />
            <path d="M17.9 6.7a7.6 7.6 0 0 1 0 10.6" />
          </>
        ) : (
          <>
            <path d="M15.8 9.8l4.6 4.4" />
            <path d="M20.4 9.8l-4.6 4.4" />
          </>
        )}
      </svg>
    </button>
  )
}
