/**
 * verify-v5.mjs — v5/v6 dəyişikliklərinin yoxlanması (CDP, headless).
 *
 * Nə yoxlanır:
 *   1. `03 The Berm` — köhnə sitat getdi, yeni sətir gəldi, səhv mənbə getdi
 *   2. `05 Speak or die` — düzgün mənbə + Elio-nun qeydi render olunur
 *   3. Scroll büdcəsi — berm 190svh, speak 320svh
 *   4. Hərəkət lüğəti — üç easing ailəsi + üç müddət tieri `:root`-da
 *   5. Ambient — boş vəziyyətdə hərəkət VAR (əvvəl yox idi)
 *   6. v6: `06 The Pond` — ağac GETDİ, gölmə GƏLDİ, təlimat var, büdcə 380svh
 *   7. v6: iki qat — `quality` nəzarəti render olunur, `data-tier` qoyulur
 *   8. v6: `12 Contact` — sağ panel («Other ways in») var
 *
 * İşlədilməsi:  node tools/verify-v5.mjs [URL]
 */
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const URL = process.argv[2] || 'http://localhost:5174/'
const PORT = 9333

const profile = mkdtempSync(join(tmpdir(), 'khayal-verify-'))
const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    '--hide-scrollbars',
    '--window-size=1440,900',
    'about:blank',
  ],
  { stdio: 'ignore' },
)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function wsUrl() {
  for (let i = 0; i < 40; i++) {
    try {
      // ⚠️ `/json/version` **brauzer** səviyyəsidir — orada `Page.enable` YOXDUR.
      // Lazım olan **səhifə** hədəfidir → `/json/list`.
      const r = await fetch(`http://127.0.0.1:${PORT}/json/list`)
      const list = await r.json()
      const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl)
      if (page) return page.webSocketDebuggerUrl
    } catch {
      /* hələ açılmır */
    }
    await sleep(250)
  }
  throw new Error('CDP səhifə hədəfi tapılmadı')
}

const ws = new WebSocket(await wsUrl())
await new Promise((res, rej) => {
  ws.onopen = res
  ws.onerror = rej
})

let id = 0
const pending = new Map()
const pageErrors = []
ws.onmessage = (e) => {
  const m = JSON.parse(e.data)
  if (m.method === 'Runtime.exceptionThrown') {
    const d = m.params.exceptionDetails
    pageErrors.push(`${d.text} ${d.exception?.description ?? ''}`.slice(0, 600))
  }
  if (m.id && pending.has(m.id)) {
    const { res, rej } = pending.get(m.id)
    pending.delete(m.id)
    m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result)
  }
}
function send(method, params = {}) {
  const n = ++id
  return new Promise((res, rej) => {
    pending.set(n, { res, rej })
    ws.send(JSON.stringify({ id: n, method, params }))
  })
}

async function evalJs(expr) {
  const r = await send('Runtime.evaluate', {
    expression: expr,
    returnByValue: true,
    awaitPromise: true,
  })
  if (r.exceptionDetails) {
    const d = r.exceptionDetails
    const where = d.lineNumber != null ? ` @${d.lineNumber}:${d.columnNumber}` : ''
    throw new Error(
      `${d.text}${where} ${d.exception?.description ?? ''}${d.exception?.value != null ? ' :: ' + JSON.stringify(d.exception.value) : ''}`.slice(0, 800),
    )
  }
  return r.result.value
}

await send('Page.enable')
await send('Runtime.enable')
await send('Page.navigate', { url: URL })
await sleep(4500)

if (pageErrors.length) {
  console.log('SƏHİFƏ XƏTALARI:')
  for (const err of pageErrors) console.log('  ', err)
}

const results = []
const check = (name, ok, detail) => {
  results.push({ name, ok, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  — ${detail}` : ''}`)
}

// ── 1. Yüklə ────────────────────────────────────────────────────────────────
await send('Page.navigate', { url: URL })
await sleep(4500)

const probe = await evalJs(`(() => {
  const css = getComputedStyle(document.documentElement)
  const berm = document.querySelector('.section--berm')
  const speak = document.querySelector('.section--speak')
  const svh = window.innerHeight / 100

  return {
    title: document.title,
    worlds: document.querySelectorAll('[data-world]').length,

    // 04 — counterweight
    cwQuote: document.querySelector('.cw__quote')?.textContent?.trim() ?? null,
    cwSource: document.querySelector('.cw__source')?.textContent?.trim() ?? null,
    cwPersonal: document.querySelector('.cw__personal')?.textContent?.trim() ?? null,
    bermGone: !document.querySelector('.section--berm'),

    // 05 — mətn
    speakQuestion: document.querySelector('.speak__question')?.textContent?.replace(/\\s+/g,' ').trim() ?? null,
    speakSource: document.querySelector('.speak__source')?.textContent?.trim() ?? null,
    speakAdmission: document.querySelector('.speak__admission')?.textContent?.trim() ?? null,
    speakAnswer: document.querySelector('.speak__answer')?.textContent?.trim() ?? null,

    glassSide: !!document.querySelector('.glass__side'),
    interludeGone: !document.querySelector('[data-world="interlude"]'),
    worldsGone: !document.querySelector('[data-world="worlds"]'),
    speakVideo: !!document.querySelector('.speak__video'),
    speakScrim: !!document.querySelector('.speak__scrim'),
    sapereVideo: !!document.querySelector('.sapere__video'),
    sapereSpark: !!document.querySelector('.sapere__rule-spark'),
    leapNah: document.querySelector('.leap__nah')?.textContent?.replace(/\\s+/g, ' ').trim() ?? null,
    leapSvh: (() => {
      const e = document.querySelector('.section--leap')
      return e ? +(e.getBoundingClientRect().height / svh).toFixed(0) : null
    })(),

    // scroll büdcəsi (px → svh)
    cwSvh: (() => {
      const e = document.querySelector('.section--counterweight')
      return e ? +(e.getBoundingClientRect().height / svh).toFixed(0) : null
    })(),
    speakSvh: speak ? +(speak.getBoundingClientRect().height / svh).toFixed(0) : null,

    // hərəkət lüğəti
    easeSnap: css.getPropertyValue('--ease-snap').trim(),
    easeOut: css.getPropertyValue('--ease-out').trim(),
    easeOver: css.getPropertyValue('--ease-over').trim(),
    tSnap: css.getPropertyValue('--t-snap').trim(),
    tBase: css.getPropertyValue('--t-base').trim(),
    tSettle: css.getPropertyValue('--t-settle').trim(),

    // ambient — animasiya sayı
    animated: document.getAnimations().length,
  }
})()`)

check('10 səhnə, əllər yalnız 02-də', probe.worlds === 10 &&
  await evalJs(`!document.querySelector('#hands') && document.querySelectorAll('#summer .summer__hand img').length === 2 && document.querySelectorAll('.chapter-nav__link').length === 9`), `${probe.worlds} dünya`)
check('interlude tamamilə GETDİ', probe.interludeGone === true, `interlude: ${probe.interludeGone}`)
check('worlds bölməsi tamamilə GETDİ', probe.worldsGone === true, `worlds: ${probe.worldsGone}`)
check(
  '03 — köhnə berm GETDİ',
  probe.bermGone === true,
  `section--berm: ${probe.bermGone}`,
)
check(
  '03 — sitat Jayce-dəndir',
  /never broken/i.test(probe.cwQuote || ''),
  JSON.stringify(probe.cwQuote),
)
check(
  '03 — şəxsi sətir yerindədir',
  /flaws/i.test(probe.cwPersonal || ''),
  JSON.stringify(probe.cwPersonal),
)
check(
  '05 — düzgün mənbə (Heptaméron)',
  /heptam[eé]ron/i.test(probe.speakSource || ''),
  JSON.stringify(probe.speakSource),
)
check(
  '05 — Elio-nun qeydi render olunur',
  /anyone who could ask/i.test(probe.speakAdmission || ''),
  JSON.stringify(probe.speakAdmission),
)
check('06 — sual yerindədir', /speak/i.test(probe.speakQuestion || '') && /die/i.test(probe.speakQuestion || ''))
check('06 — cavab yerindədir', /better to speak/i.test(probe.speakAnswer || ''))

check('01 — büdcə 540svh', probe.leapSvh === 540, `${probe.leapSvh}svh`)
check('09 Contact — sağ panel var', probe.glassSide === true)
check('01 — üsyan sətri yerindədir', /own thing/i.test(probe.leapNah || ''), JSON.stringify(probe.leapNah))

check('büdcə — counterweight 360svh', probe.cwSvh === 360, `${probe.cwSvh}svh`)
check('büdcə — speak 320svh', probe.speakSvh === 320, `${probe.speakSvh}svh`)

check('easing — üç ailə var', !!(probe.easeSnap && probe.easeOut && probe.easeOver),
  `${probe.easeSnap} | ${probe.easeOut} | ${probe.easeOver}`)
check('easing — ailələr fərqlidir',
  new Set([probe.easeSnap, probe.easeOut, probe.easeOver]).size === 3)
check('müddət — üç tier var', !!(probe.tSnap && probe.tBase && probe.tSettle),
  `${probe.tSnap} / ${probe.tBase} / ${probe.tSettle}`)

check('ambient — boş vəziyyətdə animasiya var', probe.animated > 0, `${probe.animated} animasiya`)

const seekSpeak = async fraction => {
  await evalJs("(e=>scrollTo(0,scrollY+e.getBoundingClientRect().top+(e.offsetHeight-innerHeight)*" + fraction + "))(document.querySelector('#speak'))")
  await sleep(800)
}
await evalJs(`(async () => {
  scrollTo(0, innerHeight * .38)
  document.querySelectorAll('.lang-switch__btn')[1].click()
  await new Promise(requestAnimationFrame)
  document.querySelectorAll('.lang-switch__btn')[0].click()
})()`)
await sleep(600)
check('Giriş animasiyasında iki dil dəyişikliyi', await evalJs("document.querySelectorAll('main [data-world]').length === 10") && !pageErrors.length)
await seekSpeak(-.08)
check('03 girişdən əvvəl mətn gizlidir', await evalJs("getComputedStyle(document.querySelector('.speak__inner')).opacity === '0'"))
await seekSpeak(.475)
const wordAt = selector => evalJs(`(() => {
  const word = document.querySelector('.speak__pivot')
  const anchor = document.querySelector('${selector}')
  if (!anchor || getComputedStyle(word).opacity !== '1') return false
  const a = anchor.getBoundingClientRect(), b = word.getBoundingClientRect()
  return Math.abs(a.x + a.width/2 - b.x - b.width/2) < 2 &&
    Math.abs(a.y + a.height/2 - b.y - b.height/2) < 2
})()`)
check('03 söz sualın özündən başlayır', await wordAt('.speak__pole--speak'))
await seekSpeak(.65)
await evalJs("(async()=>{for(const d of [1,1,-1,-1]) {scrollTo(0,scrollY+d); await new Promise(requestAnimationFrame)}})()")
await sleep(500)
const isolated = () => evalJs(`(() => {
  const pivot = document.querySelector('.speak__pivot')
  const box = pivot.getBoundingClientRect()
  return Math.abs(box.left + box.width / 2 - innerWidth / 2) < 4 &&
    getComputedStyle(pivot).opacity === '1' &&
    [...document.querySelectorAll('.speak__rest,.speak__reflect,.speak__admission')].every(e => getComputedStyle(e).opacity === '0')
})()`)
check('03 mərkəzdə yalnız əsas söz, cavab gözləyir', await isolated())
await evalJs("window.filmBefore = document.querySelector('.speak__video'); document.querySelectorAll('.lang-switch__btn')[1].click()")
await sleep(600)
check('03 dil dəyişəndə kadr və söz yerindədir', await isolated() && await evalJs("window.filmBefore === document.querySelector('.speak__video')"))
await evalJs("document.querySelectorAll('.lang-switch__btn')[0].click()")
await seekSpeak(.775)
check('03 eyni söz cavabın boş yerinə çatır', await wordAt('.speak__slot'))
await seekSpeak(.96)
check('03 cavab sonradan tamamlanır', await evalJs("[...document.querySelectorAll('.speak__rest')].every(e => getComputedStyle(e).opacity === '1')"))
await seekSpeak(.46)
check('03 geriyə sürüşəndə söz sualdakı yerinə qayıdır', await wordAt('.speak__pole--speak'))
// ── 2b. v6 — qatar ardıcıllığı speak fəslində çəkilirmi? ───────────────────
await evalJs(`document.querySelector('#speak').scrollIntoView({behavior:'instant'}); window.scrollBy(0, window.innerHeight * 1.6); true`)
await sleep(2800) // manifest + ilk kadr-lar + scrub
const hintVisible = () => evalJs("document.querySelector('.pause-hint')?.dataset.visible === 'true'")
const firstIdle = await hintVisible()
await evalJs("window.scrollTo(0, window.scrollY + 30)")
await sleep(250)
const moving = await hintVisible()
await sleep(1200)
check('Fasilə ipucu 30px hərəkətdən sonra yenidən görünür', firstIdle && !moving && await hintVisible())
const vid = await evalJs(`(() => {
  const c = document.querySelector('.speak__video')
  if (!c || !c.width) return { drawn: 0 }
  let luma = 0
  try {
    const ctx = c.getContext('2d')
    const d = ctx.getImageData(c.width >> 1, c.height >> 1, 64, 16).data
    for (let i = 0; i < d.length; i += 4) luma += d[i] + d[i + 1] + d[i + 2]
  } catch { return { drawn: -1 } }
  return { drawn: luma > 0 ? 1 : 0 }
})()`)
check('06 — qatar kadrı canvas-da ÇƏKİLİB', vid.drawn === 1, JSON.stringify(vid))

// v6.2 — sapere həyəti eyni player ilə çəkilirmi?
await evalJs(`document.querySelector('#sapere').scrollIntoView({behavior:'instant'}); window.scrollBy(0, window.innerHeight * 1.2); true`)
await sleep(2800)
const vid2 = await evalJs(`(() => {
  const c = document.querySelector('.sapere__video')
  if (!c || !c.width) return { drawn: 0 }
  let luma = 0
  try {
    const ctx = c.getContext('2d')
    const d = ctx.getImageData(c.width >> 1, c.height >> 1, 64, 16).data
    for (let i = 0; i < d.length; i += 4) luma += d[i] + d[i + 1] + d[i + 2]
  } catch { return { drawn: -1 } }
  return { drawn: luma > 0 ? 1 : 0 }
})()`)
check('05 — həyət kadrı canvas-da ÇƏKİLİB', vid2.drawn === 1, JSON.stringify(vid2))
check('05 — işıq kometası (spark) var', probe.sapereSpark === true)

// ── 2. Ambient həqiqətən tərpənir? (vaxt keçdikcə dəyər dəyişir) ─────────────
const before = await evalJs(
  `(() => { const e = document.querySelector('.hero__sign'); return e ? getComputedStyle(e).transform : null })()`,
)
await sleep(1200)
const after = await evalJs(
  `(() => { const e = document.querySelector('.hero__sign'); return e ? getComputedStyle(e).transform : null })()`,
)
check(
  'ambient — dəyər vaxtla DƏYİŞİR (scroll olmadan)',
  before !== null && after !== null && before !== after,
  `${before} → ${after}`,
)

// ── 3. Mobil ────────────────────────────────────────────────────────────────
await send('Emulation.setDeviceMetricsOverride', {
  width: 390,
  height: 844,
  deviceScaleFactor: 2,
  mobile: true,
})
await sleep(1200)

const mob = await evalJs(`(() => ({
  scrollWidth: document.documentElement.scrollWidth,
  innerWidth: window.innerWidth,
  admissionSize: (() => {
    const e = document.querySelector('.speak__admission')
    return e ? getComputedStyle(e).fontSize : null
  })(),
}))()`)

check('mobil — üfüqi sürüşmə yoxdur', mob.scrollWidth <= mob.innerWidth,
  `${mob.scrollWidth} ≤ ${mob.innerWidth}`)
check('mobil — admission oxunaqlıdır (≥15px)',
  parseFloat(mob.admissionSize || '0') >= 15, mob.admissionSize)

// ── v16 — mobil: bütün seqsiyalar DƏRHAL yüklənməlidir (defer qadağandır) ──
// Tarix: mobildə yalnız leap pərdədə yüklənirdi, qalanları arxa planda —
// scroll videoyu keçirdi ("TikTok-da video donur"). Bütün seqsiyalar mount-da
// başlamalıdır.
await send('Page.addScriptToEvaluateOnNewDocument', { source: `
  window.__plays = []
  const play = HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play = function () {
    window.__plays.push({ muted: this.muted, at: performance.now(), curtain: !!document.querySelector('.preloader'), src: this.src.slice(0, 5) })
    window.__audio = this
    const result = play.call(this)
    result.catch(e => { window.__lastError = e.message })
    return result
  }
` })
await send('Page.navigate', { url: URL })
await sleep(6000)
const mobSeq = await evalJs(`(() => {
  const rs = performance.getEntriesByType('resource').map((r) => r.name)
  const dirs = [...new Set(rs.filter((n) => n.includes('/frames-')).map((n) => n.split('/frames-')[0]))]
  return { dirs, frames: rs.filter((n) => n.includes('/frames-')).length }
})()`)
check(
  'mobil — bütün seqsiyalar dərhal yüklənir (defer yoxdur)',
  mobSeq.dirs.length >= 4 && mobSeq.frames > 40,
  JSON.stringify(mobSeq),
)

// ── v6.11 — preloader bağlanmalıdır (yükləmə bitib) ─────────────────────────
// v14: 30s-ə qədər gözlə + hansı seqsiyanın yüklənmədiyini göstər (diaqnoz)
let pre = await evalJs(`({
  el: !!document.querySelector('.preloader'),
  loading: document.documentElement.classList.contains('is-loading'),
})`)
let waitedMs = 0
while ((pre.loading || pre.el) && waitedMs < 30000) {
  await sleep(1000)
  waitedMs += 1000
  pre = await evalJs(`({
    el: !!document.querySelector('.preloader'),
    loading: document.documentElement.classList.contains('is-loading'),
  })`)
}
const preDiag = await evalJs(`(() => {
  performance.setResourceTimingBufferSize(2000) // 521 kadr — default 250 çatmır
  const rs = performance.getEntriesByType('resource').map((r) => r.name)
  const count = (s) => rs.filter((n) => n.includes(s)).length
  return {
    leap: count('leap/frames-'),
    sapere: count('sapere/frames-'),
    cw: count('counterweight/frames-'),
    speak: count('speak/frames-'),
    manifests: count('manifest'),
  }
})()`)
check(
  'preloader bağlanıb (yükləmə bitib)',
  !pre.el && !pre.loading,
  `${JSON.stringify(pre)} · gözlədi ${waitedMs}ms · kadrlar ${JSON.stringify(preDiag)}`,
)

// ── İşlər + Threads ─────────────────────────────────────────────
const audioProbe = await evalJs(`({
  plays: window.__plays,
  on: document.querySelector('.sound-btn').ariaPressed === 'true'
})`)
const [warm, audible] = audioProbe.plays
check('Pərdə arxasında səssiz play, sonra səsli cəhd', warm?.muted && warm.curtain &&
  audible && !audible.muted && !audible.curtain && audible.at - warm.at >= 780 &&
  audioProbe.plays.every(p => (!p.curtain || p.muted) && p.src === 'blob:'), JSON.stringify(audioProbe))
if (!audioProbe.on) {
  const point = await evalJs(`(() => {
    const r = document.querySelector('.sound-btn').getBoundingClientRect()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  })()`)
  for (const type of ['mousePressed', 'mouseReleased']) {
    await send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 })
  }
  for (let i = 0; i < 20; i++) {
    await sleep(150)
    if (await evalJs("document.querySelector('.sound-btn').ariaPressed === 'true'")) break
  }
}
const playback = await evalJs(`({
  on: document.querySelector('.sound-btn').ariaPressed,
  paused: window.__audio?.paused, time: window.__audio?.currentTime,
  attempts: window.__plays.length, lastError: window.__lastError,
  active: navigator.userActivation.hasBeenActive
})`)
check('Səs avtomatik və ya bir kliklə açılır', playback.on === 'true' && playback.paused === false, JSON.stringify(playback))
const v26 = await evalJs(`(() => ({
  projects: [...document.querySelectorAll('.work__title')].map(el => el.textContent.trim()),
  portfolio: document.querySelector('.work__title a')?.href,
  now: !!document.querySelector('.work__now'),
  socials: [...document.querySelectorAll('.glass__direct a')].map(a => a.href),
  signature: [...document.querySelectorAll('.signature__social a')].map(a => a.href),
  questions: document.querySelectorAll('.q-card').length,
  sound: document.querySelector('.sound-btn')?.getAttribute('aria-pressed') ?? null,
}))()`)
check('06 iki layihəni saxlayır, dərc olunmamış keçid və Now yoxdur', !v26.now && v26.projects.join('|') === 'Portfolio|Lunora' && !v26.portfolio, JSON.stringify(v26))
check('08 və 09 eyni beş keçidi göstərir', v26.socials.some(url => url.includes('threads.com')) &&
  new Set(v26.socials).size === 5 && v26.socials.length === 5 && v26.signature.join() === v26.socials.join())
check('Beş sual qalıb', v26.questions === 5)
check('09 imzada layihələr yoxdur', await evalJs("!(/Portfolio|Lunora/i.test(document.querySelector('#signature').textContent))"))

check('v27 — səs düyməsi var', v26.sound === 'true' || v26.sound === 'false', JSON.stringify(v26.sound))

// ── v25 — OG şəkli: WhatsApp / X / Facebook / LinkedIn WebP GÖSTƏRMİR ───────
// Tarix: og:image `.webp` idi → link atılanda önizləmə kartı boş qalırdı.
const ogMeta = await evalJs(`(() => {
  const c = (p) => document.querySelector('meta[property="' + p + '"], meta[name="' + p + '"]')?.getAttribute('content') ?? null
  return { image: c('og:image'), tw: c('twitter:image'), w: c('og:image:width'), h: c('og:image:height') }
})()`)
check(
  'OG — og:image .webp DEYİL (JPEG)',
  !!ogMeta.image && /\.jpe?g($|\?)/i.test(ogMeta.image) && ogMeta.tw === ogMeta.image,
  `${JSON.stringify(ogMeta.image)} · twitter: ${JSON.stringify(ogMeta.tw)} · meta ${ogMeta.w}×${ogMeta.h}`,
)
const ogDims = await evalJs(`(async () => {
  const img = new Image()
  img.src = '/og.jpg'
  try { await img.decode() } catch { return null }
  return { w: img.naturalWidth, h: img.naturalHeight }
})()`)
check('OG — şəkil 1200×630 yüklənir', ogDims?.w === 1200 && ogDims?.h === 630, JSON.stringify(ogDims))

// ── v15 — dil dəyişimi saytı ÇÖKDÜRMƏMƏLİDİR (blob-keş rekursiya regresiyası)
// Tarix: keşlənmiş kadr settle()-i sinxron çağırırdı → dil dəyişimi (hamısı
// keşli) eksponensial rekursiya ilə əsas thread-i kilidləyirdi.
const errsBeforeLang = pageErrors.length
// v15 (bugbot tapıntı 2): əsas thread kilidlənərsə evalJs SONSUZ gözləyir —
// race + timeout ilə donma = FAIL (dondurulmuş CI yox)
const evalHardened = async (expr) =>
  Promise.race([
    evalJs(expr),
    sleep(8000).then(() => {
      throw new Error('MAIN THREAD BLOCKED (> 8s) — dil dəyişimi dondurur')
    }),
  ])
await evalHardened(`(() => {
  window.__v15errs = [];
  window.addEventListener('error', (e) => window.__v15errs.push(String(e.message)));
  window.addEventListener('unhandledrejection', (e) => window.__v15errs.push('rej: ' + String(e.reason)));
  const btns = [...document.querySelectorAll('.lang-switch__btn')];
  const az = btns.find((b) => b.textContent.trim() === 'AZ');
  az.click();
  return true;
})()`)
await sleep(3000)

// v25 — P1: `<main key={lang}>` dil dəyişəndə bütün bölmələri YENİDƏN yaradır.
// ChapterNav observer-i `[]` ilə bağlananda köhnə (DOM-dan çıxmış) elementlərə
// baxırdı → fəsil göstəricisi donurdu. Bu yoxlama həmin regressiyanı tutur:
// AZ-da signature-a scroll → nav "09" göstərməlidir.
await evalHardened(`(() => {
  const el = document.getElementById('signature')
  window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + 200)
  return true
})()`)
await sleep(1600)
const navAfterLang = await evalHardened(`(() => ({
  active: document.querySelector('.chapter-nav__link[data-active="1"]')?.closest('li')?.querySelector('.chapter-nav__num')?.textContent ?? null,
  navLabel: document.querySelector('.chapter-nav')?.getAttribute('aria-label') ?? null,
}))()`)
check(
  'dil dəyişimi — ChapterNav göstəricisi İZLƏYİR (v25 P1)',
  navAfterLang.active === '09' && navAfterLang.navLabel === 'Fəsillər',
  `aktiv: ${JSON.stringify(navAfterLang.active)} · nav: ${JSON.stringify(navAfterLang.navLabel)}`,
)

const langCheck = await evalHardened(`(() => {
  const btns = [...document.querySelectorAll('.lang-switch__btn')];
  const en = btns.find((b) => b.textContent.trim() === 'EN');
  if (en) en.click();
  return {
    worlds: document.querySelectorAll('[data-world]').length,
    v15errs: window.__v15errs,
    h1: document.querySelector('h1')?.textContent ?? null,
  };
})()`)
await sleep(1500)
const langCheck2 = await evalJs(`(() => ({
  worlds: document.querySelectorAll('[data-world]').length,
  v15errs: window.__v15errs,
  h1: document.querySelector('h1')?.textContent ?? null,
}))()`)
check(
  'dil dəyişimi — səhifə canlı, xətasız (regressiya yoxlaması)',
  langCheck.worlds === 10 &&
    langCheck2.worlds === 10 &&
    (langCheck2.v15errs || []).length === 0 &&
    pageErrors.length === errsBeforeLang &&
    !!langCheck2.h1,
  JSON.stringify({ worlds: langCheck2.worlds, errs: langCheck2.v15errs, pageErrs: pageErrors.length - errsBeforeLang, h1: (langCheck2.h1 || '').slice(0, 40) }),
)

await send('Emulation.setDeviceMetricsOverride', {width: 320, height: 700, deviceScaleFactor: 1, mobile: true})
for (const lang of ['EN', 'AZ', 'TR']) {
  await evalJs(`[...document.querySelectorAll('.lang-switch__btn')].find(el => el.textContent === '${lang}').click()`)
  await sleep(600)
  const header = await evalJs(`(() => {
    const el = document.querySelector('.topbar__cta')
    const r = el.getBoundingClientRect()
    return { label: el.textContent, right: r.right, height: r.height, fits: el.scrollWidth <= el.clientWidth }
  })()`)
  const centered = await evalJs(`['.section__eyebrow','.section__line','.summer__caption'].every(selector => {
    const el = document.querySelector('#summer ' + selector)
    const box = el.getBoundingClientRect()
    return getComputedStyle(el).textAlign === 'center' && Math.abs(box.left + box.width / 2 - innerWidth / 2) < 1
  })`)
  check('02 başlıq, mətn və film adı mərkəzdə ' + lang, centered)
  check('03 sualdakı söz cavaba keçir ' + lang, await evalJs(`document.querySelector('.speak__pole--speak').textContent.trim() === document.querySelector('.speak__slot')?.textContent`))
  check('320px ' + lang, header.right <= 320 && header.height < 40 && header.fits, JSON.stringify(header))
}
await evalJs(`document.querySelector('.chapter-nav__toggle').click()`)
await sleep(350)
check('Fəsil menyusu açılır', await evalJs(`document.querySelector('.chapter-nav__toggle').ariaExpanded === 'true' && document.querySelector('.chapter-nav__list').inert === false`))
await evalJs(`document.querySelectorAll('.chapter-nav__link')[6].click()`)
await sleep(2200)
await evalJs(`document.querySelectorAll('.questions__dot')[2].click()`)
await sleep(1600)
const card = await evalJs(`(() => {
  const el = document.querySelectorAll('.q-card')[2]
  const r = el.getBoundingClientRect()
  return { front: el.dataset.front, center: r.left + r.width / 2, width: innerWidth }
})()`)
check('07 ox fəsil düyməsinin altında qalmır', await evalJs("document.querySelector('.ring-arrow--next').getBoundingClientRect().right < document.querySelector('.chapter-nav__toggle').getBoundingClientRect().left"))
check('03 kartı mərkəzdədir', card.front === '1' && Math.abs(card.center - card.width / 2) < 2, JSON.stringify(card))

await evalJs("document.querySelector('.hero__work').click()")
await sleep(2400)
check('Girişdən işlərə keçid', await evalJs("Math.abs(document.querySelector('#work').getBoundingClientRect().top) < 3"))
check('Geri keçiddən sonra aktiv fəsil 06', await evalJs("document.querySelector('.chapter-nav__index').textContent.trim() === '06'"))
check('02 fotonun yumşaq fonu hazırdır', await evalJs("document.querySelector('.summer__image canvas:not([hidden])')?.width === document.querySelector('.summer__image img').naturalWidth"))
check('07 kartların tərs üzü gizlidir və seçim sahəsi böyüdülüb', await evalJs("getComputedStyle(document.querySelector('.q-card')).backfaceVisibility === 'hidden' && document.querySelector('.questions__dot').offsetHeight >= 44"))
check('06 şəkilsiz və keçidsiz, tezliklə', await evalJs("!document.querySelector('#work img,#work a,.work__art') && document.querySelectorAll('.work__status').length === 2 && document.querySelector('.work__header h2').textContent === 'Yakında.'"))
await send('Emulation.setTouchEmulationEnabled', { enabled: true })
const rail = await evalJs(`(() => {
  const box = document.querySelector('.work__position input').getBoundingClientRect()
  return { x: box.left + 11, y: box.top + box.height / 2, width: box.width - 22 }
})()`)
for (const f of [0, .18, .37]) {
  await send('Input.dispatchTouchEvent', { type: f ? 'touchMove' : 'touchStart',
    touchPoints: [{ x: rail.x + f * rail.width, y: rail.y }] })
  await sleep(90)
}
const scrub = await evalJs("((el) => el.scrollLeft / (el.scrollWidth - el.clientWidth))(document.querySelector('#project-list'))")
await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
await send('Emulation.setTouchEmulationEnabled', { enabled: false })
check('06 şkala 37% mövqeyində kartı izləyir', Math.abs(scrub - .37) < .005, String(scrub))
await sleep(700)
await evalJs("document.querySelector('.work__controls button:last-child').click()")
await sleep(850)
await evalJs("document.querySelectorAll('.lang-switch__btn')[1].click()")
await sleep(650)
check('06 dil dəyişəndə ikinci kart mərkəzdə qalır', await evalJs("Math.abs(document.querySelector('.work__item:last-child').getBoundingClientRect().left + document.querySelector('.work__item:last-child').offsetWidth/2 - innerWidth/2)<2 && document.querySelector('.work__position input').value === '2'"))
await evalJs("document.querySelector('.hero__cue').click()")
await sleep(2400)
check('Girişdən ilk filmə keçid', await evalJs("Math.abs(document.querySelector('#leap').getBoundingClientRect().top) < 3"))

check('01 kadr tam açılır', await evalJs("Math.abs(document.querySelector('.leap__stage').getBoundingClientRect().width - innerWidth) < 1"))
check('02 budaqlar və işıq qatı', await evalJs("document.querySelectorAll('#summer .orchard > svg').length === 3"))
await evalJs("document.querySelectorAll('.chapter-nav__link')[8].click()")
await sleep(5200)
const signed = await evalJs(`[...document.querySelectorAll('.signature__ink path')].every(p => parseFloat(p.style.strokeDashoffset) === 0)`)
await evalJs("document.querySelector('.signature__replay').click()")
await sleep(160)
check('09 imza çəkilir və təkrar işləyir', signed && await evalJs("parseFloat(document.querySelector('.signature__ink path:last-child').style.strokeDashoffset) > 0"))

check('Sonda brauzer xətası yoxdur', !pageErrors.length && await evalJs("!(window.__v15errs || []).length"), JSON.stringify(pageErrors))
// ── Nəticə ──────────────────────────────────────────────────────────────────
const failed = results.filter((r) => !r.ok)
console.log('')
console.log(`VERDICT: ${failed.length === 0 ? 'PASS' : 'FAIL'}  (${results.length - failed.length}/${results.length})`)
if (failed.length) {
  console.log('Uğursuz:')
  for (const f of failed) console.log(`  - ${f.name}  ${f.detail ?? ''}`)
}

ws.close()
chrome.kill()
await sleep(400)
try {
  rmSync(profile, { recursive: true, force: true })
} catch {
  /* profil silinmədi — vacib deyil */
}
process.exit(failed.length === 0 ? 0 : 1)
