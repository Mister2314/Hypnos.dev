// A pair of framing branches. Only the outer SVGs move during scrubbing.
export default function Orchard() {
  return (
    <div className="orchard" aria-hidden="true">
      <svg className="orchard__high" viewBox="0 0 520 370" focusable="false">
        <defs>
          <linearGradient id="leaf-face" x2=".35" y2="1">
            <stop stopColor="#10150a" />
            <stop offset=".55" stopColor="#242910" />
            <stop offset="1" stopColor="#515024" />
          </linearGradient>
          <g id="leaf">
            <path fill="url(#leaf-face)" d="M0 0C23 -27 54 -28 85 -11Q93 -7 110 -8C90 -1 87 13 59 19Q26 25 0 0"/>
            <path fill="#111708" opacity=".48" d="M0 0Q60 5 110 -8C86 1 80 21 44 20Q18 17 0 0"/>
            <path stroke="#bca05b" strokeWidth=".8" opacity=".45" fill="none" d="M-9 -2Q45 6 103 -7M25 1Q33 -4 37 -14M43 0Q55 9 65 11M56 -1Q68 -6 71 -13"/>
          </g>
          <g id="sprig">
            <path d="M0 0Q66 21 139 5Q84 25 0 5" fill="#211a0a"/>
            <use href="#leaf" transform="translate(17 5) rotate(54) scale(1.03 .94)" />
            <use href="#leaf" transform="translate(47 10) rotate(-34) scale(.94 1.17)" />
            <use href="#leaf" transform="translate(73 11) rotate(36) scale(.9 1.08)" />
            <use href="#leaf" transform="translate(109 9) rotate(-31) scale(.69 .61)" />
            <use href="#leaf" transform="translate(133 6) rotate(12) scale(.86 .74)" />
          </g>
        </defs>
        <path fill="#171609" d="M520 0V28C441 59 353 87 257 78L149 65Q316 75 392 47L489 0Z"/>
        <use href="#sprig" transform="translate(390 53) rotate(152) scale(1.22 1.13)" />
        <use href="#sprig" transform="translate(227 74) rotate(171) scale(.97 .87)" />
        <use href="#sprig" transform="translate(484 35) rotate(92) scale(1.35 1.34)" />
        <use href="#sprig" transform="translate(523 92) rotate(135) scale(.92 1.08)" />
        <use href="#sprig" transform="translate(327 5) rotate(155) scale(1.26 1.3)" />
      </svg>
      <svg className="orchard__low" viewBox="0 0 400 370" focusable="false">
        <use href="#sprig" transform="translate(-15 350) rotate(-50) scale(1.6 1.55)" />
        <use href="#sprig" transform="translate(-30 266) rotate(-72) scale(1.18 1.23)" />
        <use href="#sprig" transform="translate(72 367) rotate(-13) scale(1.34 1.37)" />
      </svg>
      <svg className="orchard__dust" viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid slice" focusable="false">
        <g fill="#ffe3a4">
          {Array.from({ length: 46 }, (_, i) => (
            <circle key={i} cx={(i * 673) % 980} cy={(i * i * 79 + 120) % 695}
              opacity={0.28 + (i % 6) * 0.1} r={0.65 + (i % 5) * 0.29} />
          ))}
        </g>
      </svg>
    </div>
  )
}
