/**
 * App — səhifə quruluşu.
 *
 * Sıra **məcburidir** və `WORLDS` ilə 1:1 üst-üstə düşür (`lib/scroll.ts`) — 10 səhnə:
 *   hero · leap · summer · speak · counterweight · sapere ·
 *   work · questions · contact · signature
 *
 * ⚠️ `<Backdrop />` ən sonda: ScrollTrigger-ləri bölmələrdən SONRA yaranır → refresh düzgün.
 * ⚠️ Sıra dəyişsə `WORLDS` massivi də dəyişməlidir — `Backdrop` rəngi bölmələrin
 * `getBoundingClientRect().top`-undan hesablayır, indeks isə `WORLDS`-dən gəlir.
 * İkisi sürüşsə, rəng bir fəsil geri qalır və bunu **gözlə görmək çətindir.**
 */
import { useLayoutEffect, useRef } from 'react'
import { restoreReading } from './lib/reading'
import Backdrop from './components/Backdrop'
import ChapterNav from './components/ChapterNav'
import Cursor from './components/Cursor'
import Preloader from './components/Preloader'
import ScrollHint from './components/ScrollHint'
import PauseHint from './components/PauseHint'
import Progress from './components/Progress'
import TopBar from './components/TopBar'
import Hero from './sections/Hero'
import TheLeap from './sections/TheLeap'
import Summer from './sections/Summer'
import SpeakOrDie from './sections/SpeakOrDie'
import TheCounterweight from './sections/TheCounterweight'
import SapereAude from './sections/SapereAude'
import Work from './sections/Work'
import Questions from './sections/Questions'
import Contact, { useContactState } from './sections/Contact'
import Signature from './sections/Signature'
import { useLang } from './lib/i18n'

export default function App() {
  // v14: key={lang} QAYTARILDI — dil dəyişəndə tam remount GSAP vəziyyətini
  // sıfırdan qurur (stale trigger/text-itməsi sinifi mümkün deyil).
  // useFilm mövcud kanvası saxlayır, restoreReading animasiyanı davam etdirir.
  const lang = useLang()
  const contact = useContactState()
  const selection = useRef({ project: 0, question: 0, intro: 0 })
  useLayoutEffect(restoreReading, [lang])
  return (
    <>
      <Preloader />
      <ScrollHint />
      <PauseHint />
      <TopBar />
      <Progress />
      <ChapterNav />
      <Cursor />

      <main key={lang}>
        <Hero playback={selection.current} />
        <TheLeap />
        <Summer />
        <SpeakOrDie />
        <TheCounterweight />
        <SapereAude />
        <Work selection={selection.current} />
        <Questions selection={selection.current} />
        <Contact state={contact} />
        <Signature />
      </main>

      <Backdrop />
    </>
  )
}
