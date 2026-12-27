// ─────────────────────────────────────────────────────────────────────────────
// i18n — üç dilli məzmun: EN (orijinal) · AZ · TR.
//
// Qayda: baxılan mətn burada; **sitat mənbələri** orijinal saxlanılır.
// Fəsil başlıqları da tərcümə olunur (v13 — onun istəyi); yalnız
// "Sapere aude" Latin mottodur — hər üç dildə eyni qalır.
// Dil seçimi localStorage-da saxlanılır; yoxdursa **EN** (onun qərarı).
// ─────────────────────────────────────────────────────────────────────────────

import { useSyncExternalStore } from 'react'
import { ScrollTrigger } from './scroll'
import type { MailIssue } from './email'

export type Lang = 'en' | 'az' | 'tr'

export const LANGS: Lang[] = ['en', 'az', 'tr']

const KEY = 'khayal-lang'

function detect(): Lang {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'en' || saved === 'az' || saved === 'tr') return saved
  } catch {
    /* storage bloklanıb — EN ilə davam et */
  }
  return 'en'
}

let lang: Lang = detect()
const listeners = new Set<() => void>()

export function getLang(): Lang {
  return lang
}

export function setLang(l: Lang): void {
  if (l === lang) return
  lang = l
  try {
    localStorage.setItem(KEY, l)
  } catch {
    /* storage yazıla bilmir — sessiya daxilində yenə də işləyir */
  }
  document.documentElement.lang = l
  listeners.forEach((fn) => fn())
  // v14: key={lang} remount VAR — bölmə hündürlükləri dəyişir, ona görə
  // ölçülər yenilənməlidir (Backdrop 'refresh' event-inə qoşuludur).
  requestAnimationFrame(() => ScrollTrigger.refresh())
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/** re-render-ə səbəb olan dil abunəliyi (TopBar-da dil düymələri üçün) */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, getLang, getLang)
}

// ── Məzmun tipləri ───────────────────────────────────────────────────────────

export type SpeakQ = {
  /** söz-söz render olunur; `speak`/`die` — xüsusi vurğu (alt xətt / üst xətt) indeksləri */
  words: string[]
  speak: number
  die: number
  qmark: string
}

export type ProjectCopy = {
  title: string
  kind: string
  stack: string
  blurb: string
}

export type FaqItem = { q: string; a: string }

export type Copy = {
  navHello: string
  heroTitle: [string, string, string]
  heroSub: string
  heroCue: string
  heroWork: string
  projectCode: string
  /** v31: başlanğıc bələdçisi — səs düyməsi + sağ fəsillər (ox + izah) */
  hintSound: string
  hintChapters: string
  /** v31: video fəsillərində duranda — "sayt donmur" bildirişi */
  hintNotStuck: string
  hintSwipe: string
  hintKey: string
  summerLine: string
  summerCaptionFilm: string
  summerCaptionRest: string
  cwQuote: string
  cwPersonal: string
  sapereLine: string
  sapereSubEm: string
  sapereSubRest: string
  sapereCaption: string
  leapQuote: string
  leapNah: string
  speakQ: SpeakQ
  speakAdmission: string
  speakAnswer: string
  speakReflection: string
  workLine: string
  projects: ProjectCopy[]
  questionsHead: string
  faq: FaqItem[]
  questionsHint: string
  contactLine: string
  nameLabel: string
  emailLabel: string
  messageLabel: string
  send: string
  statusInvalid: string
  statusSending: string
  statusError: string
  statusOk: string
  /** mail format səhvləri — hər case üçün saytın səsində cavab ({d}/{fix} yerinə yetirilir) */
  mailErrors: Record<MailIssue, string>
  sideLabel: string
  signatureClose: string
  /** fəsil başlıqları — eyebrow + ChapterNav üçün (v13: tərcümə olunur) */
  titles: Record<string, string>
  /** gözlə görünməyən mətn — aria-label + alt (v25: 3 dilə tərcümə olunur) */
  a11y: A11y
}

export type A11y = {
  chapters: string
  /** `{n}` · `{title}` */
  chapter: string
  backToTop: string
  language: string
  loading: string
  prevQuestion: string
  nextQuestion: string
  ring: string
  /** `{i}` · `{total}` · `{q}` */
  questionOf: string
  /** `{i}` */
  goToQuestion: string
  /** `{name}` */
  signed: string
  replaySignature: string
  handsReach: string
  handsOpen: string
  soundOff: string
  soundOn: string
}

/** şablonu doldurur: `fmt('{a} — {b}', { a: 'x', b: 'y' })` */
export function fmt(t: string, v: Record<string, string | number>): string {
  return t.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ''))
}

// ── EN — orijinal mətn ───────────────────────────────────────────────────────

const EN: Copy = {
  navHello: 'Say hello',
  heroTitle: ['Hi,', "I'm", 'Khayal.'],
  heroSub: 'Want to get to know me? Let’s start with the films I love. Then I’ll show you what I’ve built.',
  heroCue: 'Scroll down',
  heroWork: 'See my work',
  projectCode: 'View on GitHub',
  hintSound: 'Tap to turn music on or off',
  hintChapters: 'Choose a chapter',
  hintNotStuck: 'Scroll down to keep going.',
  hintSwipe: 'Swipe up to continue.',
  hintKey: 'Press ↓ to continue.',
  summerLine: 'I was born in August. Maybe that explains it all.',
  summerCaptionFilm: 'Call Me By Your Name',
  summerCaptionRest: ' — the summer that never really ended.',
  cwQuote: 'You were never broken.',
  cwPersonal: 'I’ve got flaws. We all do. I try to make fewer mistakes each time.',
  sapereLine: 'A teacher I never met taught me to question everything, including myself.',
  sapereSubEm: 'Sapere aude.',
  sapereSubRest: ' I dared. Now I can’t stop asking.',
  sapereCaption: 'Merli · dare to know',
  leapQuote: 'Everyone keeps telling me how my story is supposed to go.',
  leapNah: 'Nah. I’m gonna do my own thing.',
  speakQ: {
    words: ['Is', 'it', 'better', 'to', 'speak', 'or', 'to', 'die'],
    speak: 4,
    die: 7,
    qmark: '?',
  },
  speakAdmission: "I don't believe there will be anyone who could ask a question like that.",
  speakAnswer: 'Better to speak.',
  speakReflection: 'I kept quiet for years. This page is what I couldn’t say back then.',
  workLine: "You can look through the code for the first one. I’m still building the second.",
  projects: [
    {
      title: 'Portfolio',
      kind: 'Web',
      stack: 'React · TypeScript',
      blurb: 'My second portfolio — mostly a design playground while I tested layouts. A template of sorts.',
    },
    {
      title: 'Lunora',
      kind: 'Mobile app',
      stack: 'React Native · TypeScript · Supabase',
      blurb: 'Coming soon.',
    },
  ],
  questionsHead: 'Things people ask me',
  faq: [
    {
      q: 'Who are you, exactly?',
      a: 'Nineteen. Azerbaijani. Second year of an IT degree. I try to build things and I read as much as I can.',
    },
    {
      q: 'What do you actually do?',
      a: 'Interface work mostly — the part where a screen starts feeling like something. Some front-end, some mobile.',
    },
    {
      q: 'Why so many worlds on one page?',
      a: 'Because a single tidy summary of a person is a lie. These are the ones that made me, and I refuse to rank them.',
    },
    {
      q: 'Are you available for work?',
      a: 'Available for remote and part-time work — and open to anything I can learn from.',
    },
    {
      q: 'What are you learning right now?',
      a: 'Front-end properly, working with AI, and vibe coding. AI genuinely pulls me in.',
    },
  ],
  questionsHint: 'drag or ← →',
  contactLine: 'Write me something. We can start there.',
  nameLabel: 'Name',
  emailLabel: 'Email',
  messageLabel: 'Message',
  send: 'Send',
  statusInvalid: 'Fill in all three fields first.',
  statusSending: 'Sending…',
  statusError: 'Something broke on the way — email me directly instead.',
  statusOk: 'Message sent — talk soon.',
  mailErrors: {
    space: 'Spaces don’t live inside email addresses.',
    noAt: 'No @ in there — emails are kind of attached to it.',
    doubleAt: 'Two @ signs? One is plenty.',
    noDomain: 'Everything after the @ went missing.',
    noTld: 'A domain without a dot is just a word.',
    dots: 'Those dots aren’t where dots go.',
    typo: '«{d}»? Pretty sure you meant «{fix}».',
    tempmail: 'A temp mail? I actually want to know you — write a real address.',
  },
  sideLabel: 'Other ways in',
  signatureClose: 'That’s all from me — if you ever want to talk, you know where to find me.',
  a11y: {
    chapters: 'Chapters',
    chapter: 'Chapter {n} — {title}',
    backToTop: 'Back to top',
    language: 'Language',
    loading: 'Loading',
    prevQuestion: 'Previous question',
    nextQuestion: 'Next question',
    ring: 'Question ring — use the left and right arrow keys to turn it',
    questionOf: 'Question {i} of {total}: {q}',
    goToQuestion: 'Go to question {i}',
    signed: 'Signed, {name}',
    replaySignature: 'Replay the signature',
    handsReach: 'A marble hand points down from the upper left.',
    handsOpen: 'A marble hand points up from the lower right.',
    soundOff: 'Turn the sound off',
    soundOn: 'Turn the sound on',
  },
  titles: {
    hero: 'Overture',
    leap: 'The Leap',
    summer: 'Summer',
    counterweight: 'The Counterweight',
    sapere: 'Sapere aude',
    speak: 'Speak or die',
    work: 'Work',
    questions: 'Questions',
    contact: 'Contact',
    signature: 'Signature',
  },
}

// ── AZ ───────────────────────────────────────────────────────────────────────

const AZ: Copy = {
  navHello: 'Salam de',
  heroTitle: ['Salam,', 'mən', 'Xəyalam.'],
  heroSub: 'Məni tanımaq istəyirsənsə, gəl sevdiyim filmlərdən başlayaq. Sonra sənə nə düzəltdiyimi göstərərəm.',
  heroCue: 'sonadək sürüşdür',
  heroWork: 'İşlərimə bax',
  projectCode: 'GitHub-da bax',
  hintSound: 'Musiqini buradan açıb-bağla',
  hintChapters: 'Fəsil seç',
  hintNotStuck: 'Davam etmək üçün səhifəni aşağı sürüşdür.',
  hintSwipe: 'Davam etmək üçün barmağını yuxarı sürüşdür.',
  hintKey: 'Davam etmək üçün ↓ düyməsinə bas.',
  summerLine: 'Avqustda doğulmuşam. Bəlkə də hər şey elə ondandı.',
  summerCaptionFilm: 'Call Me By Your Name',
  summerCaptionRest: ' — heç bitməyən yay.',
  cwQuote: 'Sən heç vaxt qırılmamışdın.',
  cwPersonal: 'Qüsurlarım var. İnsanıq da. Çalışıram hər dəfə daha az səhv eləyim.',
  sapereLine: 'Heç görüşmədiyim bir müəllim mənə hər şeyi — özümü də — sorğulamağı öyrətdi.',
  sapereSubEm: 'Sapere aude.',
  sapereSubRest: ' Cəsarət etdim. Artıq soruşmağı dayandıra bilmirəm.',
  sapereCaption: 'Merli · bilməyə cəsarət et',
  leapQuote: 'Ağzı olan hekayəmin necə olması lazım olduğunu deyir.',
  leapNah: 'Yox. Mən öz bildiyimi eləyəcəm.',
  speakQ: {
    words: ['Danışmaq', 'yaxşıdır,', 'yoxsa', 'ölmək'],
    speak: 0,
    die: 3,
    qmark: '?',
  },
  speakAdmission: 'Belə bir sualı soruşa biləcək birinin olacağına inanmıram.',
  speakAnswer: 'Danışmaq daha yaxşıdır.',
  speakReflection: 'Mən illərlə susmağı seçmişdim. Bu səhifə o vaxt deyə bilmədiklərimdi.',
  workLine: 'Birinin koduna baxa bilərsən. O birini hələ düzəldirəm.',
  projects: [
    {
      title: 'Portfolio',
      kind: 'Veb',
      stack: 'React · TypeScript',
      blurb: 'İkinci portfoliom — əsasən dizayn ideyalarını sınadığım yer. Bir növ şablon.',
    },
    {
      title: 'Lunora',
      kind: 'Mobil tətbiq',
      stack: 'React Native · TypeScript · Supabase',
      blurb: 'Tezliklə.',
    },
  ],
  questionsHead: 'Məndən soruşulanlar',
  faq: [
    {
      q: 'Dəqiq kimsən?',
      a: 'On doqquz yaşım var. Azərbaycanlıyam. İT ixtisası üzrə 2-ci kursda oxuyuram. Bir şeylər etməyə çalışıram və bacardığım qədər çox oxumağa çalışıram.',
    },
    {
      q: 'Əslində nə edirsən?',
      a: 'Əsasən interfeys işləri — ekranın nəsə hiss etdirməyə başladığı hissə. Bir az front-end, bir az mobil.',
    },
    {
      q: 'Bir səhifədə bu qədər dünya nə üçündür?',
      a: 'Çünki insanın tək səliqəli xülasəsi yalandır. Bunlar məni meydana gətirənlərdir və onları dərəcələməkdən imtina edirəm.',
    },
    {
      q: 'İşə müsaitsən?',
      a: 'Remote və yarımştat işlər üçün uyğunam — öyrənə biləcəyim hər şeyə açığam.',
    },
    {
      q: 'İndi nə öyrənirsən?',
      a: 'Front-end-i düzgün öyrənirəm, AI ilə işləməyi və vibe coding-i öyrənirəm — AI-a ciddi marağım var.',
    },
  ],
  questionsHint: 'çək və ya ← →',
  contactLine: 'Nəsə yaz. Elə belə də tanış olarıq.',
  nameLabel: 'Ad',
  emailLabel: 'Email',
  messageLabel: 'Mesaj',
  send: 'Göndər',
  statusInvalid: 'Əvvəl üç sahəni də doldur.',
  statusSending: 'Göndərilir…',
  statusError: 'Yolda bir şey pozuldu — birbaşa poçtla yaz.',
  statusOk: 'Mesaj göndərildi — danışarıq.',
  mailErrors: {
    space: 'Mail ünvanının içinə boşluq sığmır.',
    noAt: 'Burada @ yoxdur — maillər onsuz işləmir.',
    doubleAt: 'İki dənə @? Biri bəs edir.',
    noDomain: '@ işarəsindən sonrası itib gedib.',
    noTld: 'Nöqtəsiz domain sadəcə sözdür.',
    dots: 'Bu nöqtələr öz yerində deyil.',
    typo: '«{d}»? Əminəm ki «{fix}» istəyirdin.',
    tempmail: 'Tempmail? Mən səninlə əsl tanış olmaq istəyirəm — adi ünvan yaz.',
  },
  sideLabel: 'Başqa yollarla',
  signatureClose: 'Məndən bu qədər — danışmaq istəsən, harada olduğumu bilirsən.',
  a11y: {
    chapters: 'Fəsillər',
    chapter: 'Fəsil {n} — {title}',
    backToTop: 'Başa qayıt',
    language: 'Dil',
    loading: 'Yüklənir',
    prevQuestion: 'Əvvəlki sual',
    nextQuestion: 'Növbəti sual',
    ring: 'Sual halqası — çevirmək üçün sola və sağa ox düymələrini işlət',
    questionOf: '{total} sualdan {i}-si: {q}',
    goToQuestion: '{i}-ci suala keç',
    signed: 'İmza: {name}',
    replaySignature: 'İmzanı yenidən çək',
    handsReach: 'Sol yuxarıdan yazıya uzanan mərmər əl.',
    handsOpen: 'Sağ aşağıdan yazıya uzanan mərmər əl.',
    soundOff: 'Səsi söndür',
    soundOn: 'Səsi yandır',
  },
  titles: {
    hero: 'Uvertüra',
    leap: 'Tullanış',
    summer: 'Yay',
    counterweight: 'Əks çəki',
    sapere: 'Sapere aude',
    speak: 'Danış və ya öl',
    work: 'İşlər',
    questions: 'Suallar',
    contact: 'Əlaqə',
    signature: 'İmza',
  },
}

// ── TR ───────────────────────────────────────────────────────────────────────

const TR: Copy = {
  navHello: 'Merhaba de',
  heroTitle: ['Merhaba,', 'ben', 'Khayal.'],
  heroSub: 'Beni tanımak istersen sevdiğim filmlerden başlayalım. Sonra sana neler yaptığımı gösteririm.',
  heroCue: 'sonuna kadar kaydır',
  heroWork: 'İşlerime bak',
  projectCode: 'GitHub’da gör',
  hintSound: 'Müziği buradan açıp kapat',
  hintChapters: 'Bir bölüm seç',
  hintNotStuck: 'Devam etmek için sayfayı aşağı kaydır.',
  hintSwipe: 'Devam etmek için parmağını yukarı kaydır.',
  hintKey: 'Devam etmek için ↓ tuşuna bas.',
  summerLine: 'Ağustosta doğdum. Belki de her şey ondandır.',
  summerCaptionFilm: 'Call Me By Your Name',
  summerCaptionRest: ' — hiç bitmeyen yaz.',
  cwQuote: 'Sen hiçbir zaman kırılmadın.',
  cwPersonal: 'Kusurlarım var. İnsanız sonuçta. Her seferinde daha az hata yapmaya çalışıyorum.',
  sapereLine: 'Hiç tanışmadığım bir öğretmen bana her şeyi — kendimi de — sorgulamayı öğretti.',
  sapereSubEm: 'Sapere aude.',
  sapereSubRest: ' Cesaret ettim. Artık sormayı bırakamıyorum.',
  sapereCaption: 'Merli · bilmeye cesaret et',
  leapQuote: 'Herkes bana hikayemin nasıl olması gerektiğini söyleyip duruyor.',
  leapNah: 'Yok ya. Ben bildiğimi yapıcam.',
  speakQ: {
    words: ['Konuşmak', 'mı', 'iyi,', 'yoksa', 'ölmek', 'mi'],
    speak: 0,
    die: 4,
    qmark: '?',
  },
  speakAdmission: 'Böyle bir soruyu sorabilecek birinin olacağına inanmıyorum.',
  speakAnswer: 'Konuşmak daha iyi.',
  speakReflection: 'Yıllarca susmayı seçtim. Bu sayfa o zaman söyleyemediklerim.',
  workLine: 'İlkinin koduna bakabilirsin. Diğeri üzerinde hâlâ çalışıyorum.',
  projects: [
    {
      title: 'Portfolio',
      kind: 'Web',
      stack: 'React · TypeScript',
      blurb: 'İkinci portfolyom — ağırlıklı olarak tasarım fikirlerini denediğim yer. Bir nevi şablon.',
    },
    {
      title: 'Lunora',
      kind: 'Mobil uygulama',
      stack: 'React Native · TypeScript · Supabase',
      blurb: 'Yakında.',
    },
  ],
  questionsHead: 'Bana sorulanlar',
  faq: [
    {
      q: 'Tam olarak kimsin?',
      a: 'On dokuz yaşındayım. Azerbaycanlıyım. BT bölümünün ikinci yılında okuyorum. Bir şeyler yapmaya çalışıyorum ve yapabildiğim kadar çok okumaya çalışıyorum.',
    },
    {
      q: 'Aslında ne yapıyorsun?',
      a: 'Çoğunlukla arayüz işi — ekranın bir şey hissettirmeye başladığı kısım. Biraz front-end, biraz mobil.',
    },
    {
      q: 'Tek sayfada bu kadar dünya neden?',
      a: 'Çünkü bir insanın tek derli toplu özeti yalandır. Bunlar beni yapan şeyler ve onları sıralamayı reddediyorum.',
    },
    {
      q: 'İşe müsait misin?',
      a: 'Uzaktan ve yarı zamanlı işler için uygunum — öğrenebileceğim her şeye açığım.',
    },
    {
      q: 'Şu anda ne öğreniyorsun?',
      a: 'Front-end’i düzgün öğreniyorum, AI ile çalışmayı ve vibe coding’i öğreniyorum — AI’ya gerçekten ilgi duyuyorum.',
    },
  ],
  questionsHint: 'sürükle ya da ← →',
  contactLine: 'Bir şeyler yaz. Böyle tanışırız işte.',
  nameLabel: 'İsim',
  emailLabel: 'E-posta',
  messageLabel: 'Mesaj',
  send: 'Gönder',
  statusInvalid: 'Önce üç alanı da doldur.',
  statusSending: 'Gönderiliyor…',
  statusError: 'Yolda bir şey bozuldu — doğrudan e-posta yaz.',
  statusOk: 'Mesaj gönderildi — yakında konuşuruz.',
  mailErrors: {
    space: 'E-posta adresinin içine boşluk sığmaz.',
    noAt: 'Burada @ yok — mailler onsuz çalışmaz.',
    doubleAt: 'İki tane @? Biri yeter.',
    noDomain: '@ işaretinden sonrası kayboluyor.',
    noTld: 'Noktasız domain sadece bir kelime.',
    dots: 'Bu noktalar kendi yerinde değil.',
    typo: '«{d}»? Eminim «{fix}» demek istedin.',
    tempmail: 'Temp mail mi? Seninle gerçekten tanışmak istiyorum — normal bir adres yaz.',
  },
  sideLabel: 'Diğer yollarla',
  signatureClose: 'Benden bu kadar — konuşmak istersen nerede olduğumu biliyorsun.',
  a11y: {
    chapters: 'Bölümler',
    chapter: 'Bölüm {n} — {title}',
    backToTop: 'Başa dön',
    language: 'Dil',
    loading: 'Yükleniyor',
    prevQuestion: 'Önceki soru',
    nextQuestion: 'Sonraki soru',
    ring: 'Soru halkası — çevirmek için sol ve sağ ok tuşlarını kullan',
    questionOf: '{total} sorudan {i}.: {q}',
    goToQuestion: '{i}. soruya git',
    signed: 'İmza: {name}',
    replaySignature: 'İmzayı yeniden çiz',
    handsReach: 'Sol üstten yazıya uzanan mermer el.',
    handsOpen: 'Sağ alttan yazıya uzanan mermer el.',
    soundOff: 'Sesi kapat',
    soundOn: 'Sesi aç',
  },
  titles: {
    hero: 'Uvertür',
    leap: 'Sıçrayış',
    summer: 'Yaz',
    counterweight: 'Karşı ağırlık',
    sapere: 'Sapere aude',
    speak: 'Konuş ya da öl',
    work: 'İşler',
    questions: 'Sorular',
    contact: 'İletişim',
    signature: 'İmza',
  },
}

const DICT: Record<Lang, Copy> = { en: EN, az: AZ, tr: TR }

export function getCopy(l: Lang = lang): Copy {
  return DICT[l]
}

/** komponent içində: dil dəyişəndə re-render edən hook */
export function useCopy(): Copy {
  return useSyncExternalStore(subscribe, () => DICT[lang], () => DICT[lang])
}

// başlanğıcda <html lang> düzülür
if (typeof document !== 'undefined') document.documentElement.lang = lang
