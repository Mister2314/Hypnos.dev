

import { useLayoutEffect, useRef } from 'react'
import { gsap, prefersReducedMotion, ScrollTrigger } from './scroll'
import { PERF, isNarrow, pickTierDir } from './perf'
import { registerSequence, setSequenceFraction, markSequenceSkipped, unregisterSequence } from './loader'
import { sizeCanvas } from './webgl'

const BASE = import.meta.env.BASE_URL

type Pack = { file: string; start: number; sizes: number[] }
type Manifest = { n: number; mobile?: { dir: string; packs: Pack[] } }
const manifests = new Map<string, Manifest>()

// v14: blob keşi — dil dəyişimi remount-da kadrlar ŞƏBƏKƏDƏN yenidən
// yüklənmir (keşdən dərhal dekod → video 1-2 kadrda bərpa olunur).
// Blob obyektləri paylaşılır — RAM əlavə yemir.
const blobCache = new Map<string, Blob>()
// v15: uçuşda olan fetch-lərin keşi — sürətli ikiqat dil dəyişimində
// eyni URL iki dəfə çəkilmir (bugbot tapıntı 4)
const inflight = new Map<string, Promise<Blob>>()

function fetchBlob(url: string): Promise<Blob> {
  const existing = inflight.get(url)
  if (existing) return existing
  const request = fetch(url).then(response => {
    if (!response.ok) throw new Error(String(response.status))
    return response.blob()
  }).finally(() => inflight.delete(url))
  inflight.set(url, request)
  return request
}

export type SequenceSpec = {
  canvas: HTMLCanvasElement

  trigger: HTMLElement | null

  highDir: string

  lowDir: string

  poster: string

  ease?: number

  focusX?: number

  /** yalnız dar (mobil) görünüş üçün kadro mərkəzi — üzlərin kəsilməməsi üçün */
  focusXMobile?: number
}

// React replaces the translated tree. Keep each film's surface, in-flight
// decodes and easing state alive across the synchronous unmount/mount pair.
type Film = {
  canvas: HTMLCanvasElement
  attach: (section: HTMLElement) => void
  dispose: () => void
  host: HTMLElement | null
}
const films = new Map<string, Film>()

export function useFilm(className: string, options: Omit<SequenceSpec, 'trigger' | 'canvas'>) {
  const host = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const spec = useRef(options)
  useLayoutEffect(() => {
    const el = host.current!
    const section = el.closest('section')!
    const key = spec.current.highDir
    let film = films.get(key)
    const canvas = film?.canvas ?? document.createElement('canvas')
    canvas.className = className
    canvas.setAttribute('aria-hidden', 'true')
    el.appendChild(canvas)
    canvasRef.current = canvas
    if (!film) {
      film = { canvas, host: el, ...mountSequence({ ...spec.current, trigger: section, canvas }) }
      films.set(key, film)
    } else {
      film.host = el
      film.attach(section)
    }
    return () => {
      film.host = null
      canvasRef.current = null
      queueMicrotask(() => {
        if (film.host) return
        film.dispose()
        films.delete(key)
      })
    }
  }, [className])
  return { host, canvasRef }
}

function mountSequence(spec: SequenceSpec): Pick<Film, 'attach' | 'dispose'> {
  const { canvas, trigger, highDir, lowDir, poster: posterPath, focusXMobile, focusX, ease } = spec
  if (!trigger) throw new Error("Missing film section")
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    canvas.style.display = 'none'
    return { attach() {}, dispose() {} }
  }

  let alive = true
  const dir = pickTierDir(highDir, lowDir)
  const progressRef = { v: 0 }
  // mobil: AHEAD 14 — smoothluq prioritetidir (v16), dekod pəncərəsi geniş
  const AHEAD = isNarrow() ? 14 : PERF.decodeAhead
  // v9: seqsiya pərdəyə qeydiyyatdadır — pərdə onun BÜTÜN kadrları yüklənənə
  // qədər gözləyir (scroll videoyu keçə bilməz, çünki yükləmə pərdədə bitir)
  const seqId = registerSequence()

  const poster = new Image()
  poster.decoding = 'async'
  // M8: poster pərdə arxasında ilk görünən kadrdir — yükləmə prioriteti yüksək
  ;(poster as HTMLImageElement & { fetchPriority?: string }).fetchPriority = 'high'
  poster.src = BASE + posterPath

  const cover = (img: HTMLImageElement | ImageBitmap) => {
    const s = Math.max(canvas.width / img.width, canvas.height / img.height)
    const dw = img.width * s
    const dh = img.height * s
    // v20: mobil üçün ayrıca kadro mərkəzi — portret kəsimində üzlər itməsin
    const fx = (isNarrow() && focusXMobile !== undefined ? focusXMobile : focusX) ?? 0.5
    ctx.drawImage(img, (canvas.width - dw) * fx, (canvas.height - dh) / 2, dw, dh)
  }

  // v13: Image elementləri ƏVƏZLƏNMƏDİ blob ilə — yaddaşda yalnız SIXILMIŞ
  // baytlar qalır (~19 MB hamısı); dekod edilmiş kadr yalnız bitmaps pəncərəsində.
  // 521 HTMLImageElement + onların dekod keşi rendererdə ~1 GB tuturdu.
  const blobs: (Blob | null)[] = []

  const bitmaps = new Map<number, ImageBitmap>()
  const bitmapWip = new Set<number>()
  const failed = new Set<number>()
  let loadedCount = 0
  let firstPaintReady = false

  // loader pərdəsi üçün real progress: seqsiyanın yüklənmiş kadr payı
  const reportProgress = () => {
    if (!n) return
    setSequenceFraction(seqId, (loadedCount + Number(firstPaintReady)) / (n + 1))
  }

  let n = 0
  let idx = 0

  let lastFrame = -1
  let painted = false
  const draw = () => {
    const target = idx

    // ən yaxın hazır bitmap — HƏR İKİ istiqamətdə: yuxarı scroll-da da video
    // davam edir (əvvəl axtarış yalnız geriyə idi → geri gələndə posterə düşürdü)
    let bmp: ImageBitmap | null = null
    let best = Infinity
    let frame = -1
    for (const [k, b] of bitmaps) {
      const d = Math.abs(k - target)
      if (d < best) {
        best = d
        bmp = b
        frame = k
        if (d === 0) break
      }
    }
    if (!bmp) {
      // v13: ekrandan qayıtdıqda bitmaps boşdur — son çəkilmiş kadr DONUR
      // (poster fləşi yoxdur). İlk dəfədirsə (heç nə çəkilməyib) poster.
      if (painted) return
      if (poster.complete && poster.naturalWidth > 0) {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        cover(poster)
      }
      return
    }
    if (painted && lastFrame === frame) return
    lastFrame = frame
    cover(bmp)
    painted = true
  }

  const resize = () => {
    if (sizeCanvas(canvas, PERF.canvasDpr)) {
      painted = false // canvas ölçüsü dəyişdi — məcburi yenidən çək
      draw()
    }
  }

  const decodeOrder = [0, 1, -1, 2, -2, ...Array.from({ length: AHEAD - 1 }, (_, i) => i + 3)]

  // Prioritize the visible frame. Limit actual outstanding decodes, including
  // those started by earlier calls, and preserve direction on completion.
  let prevCenter = 0
  let direction = 1
  const pumpBitmaps = (center: number) => {
    if (!running || !alive || (center === 0 && painted && lastFrame === 0)) return
    if (center !== prevCenter) direction = Math.sign(center - prevCenter)
    prevCenter = center
    // A neighbouring scene only needs its edge frame while the camera
    // is stationary. Grow the decode window when playback actually starts.
    const atEdge = center === 0 || center === n - 1
    const limit = atEdge ? 1 : isNarrow() ? 2 : 3
    for (const delta of decodeOrder) {
      if (bitmapWip.size >= limit || (atEdge && Math.abs(delta) > 2)) break
      const i = center + direction * delta
      const blob = blobs[i]
      if (!blob || bitmaps.has(i) || bitmapWip.has(i) || failed.has(i)) continue
      bitmapWip.add(i)
      createImageBitmap(blob)
        .then(bm => {
          if (!alive || !running || Math.abs(i - idx) > AHEAD + 3) {
            bm.close()
            return
          }
          bitmaps.set(i, bm)
          if (i === idx) draw()
        })
        .catch(() => failed.add(i))
        .finally(() => {
          bitmapWip.delete(i)
          pumpBitmaps(idx)
        })
    }

    if (bitmaps.size > AHEAD + 4) {
      for (const key of [...bitmaps.keys()]) {
        if (key < center - AHEAD - 3 || key > center + AHEAD + 3) {
          bitmaps.get(key)?.close()
          bitmaps.delete(key)
        }
      }
    }
  }

  const frameUrl = (i: number) => BASE + dir + '/s_' + String(i + 1).padStart(3, '0') + '.webp'
  const accept = (i: number, blob: Blob) => {
    if (!alive || blobs[i]) return
    blobs[i] = blob
    blobCache.set(frameUrl(i), blob)
    loadedCount++
    // Prime the actual canvas, not just the network cache. On first entry
    // no shader upload or burst of lookahead decodes is needed at the seam.
    if (i === 0) {
      bitmapWip.add(0)
      createImageBitmap(blob).then(bm => {
        try {
          if (alive && idx === 0 && !painted) {
            cover(bm)
            lastFrame = 0
            painted = true
          }
        } finally {
          bm.close()
        }
      }).catch(() => { /* keep the poster and let the decoder retry */ })
        .finally(() => {
          bitmapWip.delete(0)
          if (!alive) return
          firstPaintReady = true
          reportProgress()
          pumpBitmaps(idx)
        })
    }
  }

  const loadFrame = async (i: number, attempt = 0): Promise<void> => {
    if (!alive) return
    const url = frameUrl(i)
    const b = blobCache.get(url) ?? await fetchBlob(url).catch(() => null)
    if (!alive) return
    if (!b) {
      if (attempt < 2) window.setTimeout(() => {
        if (alive) void loadFrame(i, attempt + 1)
      }, 500 * (attempt + 1))
      return
    }
    accept(i, b)
    reportProgress()
    if (Math.abs(idx - i) <= AHEAD + 1) pumpBitmaps(idx)
  }

  const loadPack = async ({ file, start, sizes }: Pack) => {
    const cached = sizes.map((_, j) => blobCache.get(frameUrl(start + j)))
    if (cached.every(blob => !!blob)) {
      cached.forEach((blob, j) => accept(start + j, blob!))
    } else {
      const data = await fetchBlob(BASE + dir + '/' + file).catch(() => null)
      if (!alive) return
      if (!data || data.size !== sizes.reduce((sum, size) => sum + size, 0)) {
        await Promise.all(sizes.map((_, j) => loadFrame(start + j)))
        return
      }
      let offset = 0
      sizes.forEach((size, j) => {
        accept(start + j, data.slice(offset, offset + size, 'image/webp'))
        offset += size
      })
    }
    reportProgress()
    pumpBitmaps(idx)
  }

  const download = async (manifest: Manifest) => {
    const packs = manifest.mobile?.dir === dir ? manifest.mobile.packs : undefined
    let next = 0
    // Each worker yields even on cache hits. Slow responses don't block the next group.
    const worker = async () => {
      while (alive && next < (packs?.length ?? n)) {
        const i = next++
        if (packs) await loadPack(packs[i])
        else await loadFrame(i)
      }
    }
    await Promise.all(Array.from({ length: packs ? 2 : 8 }, worker))
  }

  const startDownload = async (attempt = 0) => {
    if (!alive) return
    const url = BASE + highDir.split('/')[0] + '/manifest.json'
    try {
      let manifest = manifests.get(url)
      if (!manifest) {
        const response = await fetch(url)
        if (!response.ok) throw new Error(String(response.status))
        manifest = await response.json() as Manifest
        manifests.set(url, manifest)
      }
      if (!alive) return
      n = manifest.n
      blobs.length = n
      idx = Math.round(progressRef.v * (n - 1))
      await download(manifest)
    } catch {
      if (attempt < 2 && alive) setTimeout(() => startDownload(attempt + 1), 1200 * (attempt + 1))
    }
  }

  // v9/v16: bütün seqsiyalar mount-da DƏRHAL yüklənməyə başlayır — İSTƏR
  // desktop, İSTƏR mobil. v14-dəki mobil gecikmə "video donur, scroll gedir"
  // şikayətinə səbəb oldu (TikTok-dan təsdiq) — smoothluq data qənaətindən
  // üstündür (onun qərarı). Blob keşi təkrar ziyarəti pulsuz edir; adaptiv
  // tier zəif şəbəkəni örtür.
  if (prefersReducedMotion) {
    // kadr oynamayacaq — bayt yükləməsini də synchronically keç
    markSequenceSkipped(seqId)
  } else {
    startDownload()
  }

  poster.onload = () => {
    if (!painted) draw()
  }

  resize()
  window.addEventListener('resize', resize)

  const bind = (section: HTMLElement) => ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => {
      progressRef.v = self.progress
    },
  })

  let st = bind(trigger)
  const attach = (section: HTMLElement) => {
    st.kill()
    st = bind(section)
    progressRef.v = st.progress
  }
  let running = false
  let tickerAttached = false
  let smooth = st.progress
  progressRef.v = st.progress
  let tick: (() => void) | null = null
  const io = new IntersectionObserver(
    ([entry]) => {
      if (!alive) return
      const nextRunning = entry.isIntersecting
      if (running === nextRunning) return
      running = nextRunning
      if (!running) {
        // v13: fəsil ekrandan çıxdı — dekod edilmiş bitmaps BURAXILIR (bloblar
        // qalır). RAM yalnız görünən seqsiyalarla miqyaslanır; geri girişdə
        // lokal bloblardan 1-2 tick-ə yenidən dekod olunur (smoothluq eyni).
        for (const bm of bitmaps.values()) bm.close()
        bitmaps.clear()
        if (tick && tickerAttached) {
          gsap.ticker.remove(tick)
          tickerAttached = false
        }
      } else if (!prefersReducedMotion) {
        // Resume at the current scrub position instead of replaying stale frames.
        smooth = st.progress
        progressRef.v = st.progress
        idx = Math.round(smooth * Math.max(1, n - 1))
        direction = idx > n / 2 ? -1 : 1
        prevCenter = idx
        if (tick && !tickerAttached) {
          gsap.ticker.add(tick)
          tickerAttached = true
        }
        pumpBitmaps(idx)
      }
    },
    { rootMargin: '25% 0px' },
  )
  io.observe(canvas)

  // v14: remount (dil dəyişimi) səhifənin MÖVCUD mövqeyində baş verir —
  // smooth hazırki scrub progressindən başlayır ki, video birinci kadrdan
  // oynayıb "geri qayıtmağa çalışmasın" (onun orijinal şikayəti)
  const cleanup = () => {
    alive = false
    poster.onload = null
    if (tick && tickerAttached) gsap.ticker.remove(tick)
    tickerAttached = false
    window.removeEventListener('resize', resize)
    io.disconnect()
    st.kill()
    for (const bm of bitmaps.values()) bm.close()
    bitmaps.clear()
    unregisterSequence(seqId)
  }

  if (prefersReducedMotion) {
    if (poster.complete && poster.naturalWidth > 0) draw()
    else poster.onload = () => draw()
    return { attach, dispose: cleanup }
  }
  tick = () => {
    if (!running) return
    smooth += (progressRef.v - smooth) * (ease ?? 0.08)
    const next = Math.round(smooth * Math.max(1, n - 1))
    if (next !== idx) {
      idx = next
      pumpBitmaps(idx)
      draw()
    }
  }
  if (running) {
    gsap.ticker.add(tick)
    tickerAttached = true
  }

  return { attach, dispose: cleanup }
}
