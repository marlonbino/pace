import { memo } from "react"

const PALETTES: [number, ...string[]][] = [
  [0, "101a36", "263d63", "586185", "414b68", "30496b", "182e4b", "394969", "2e4160", "243b56", "1d334d", "192e41", "112637", "0e2031", "f1f0d6"],
  [5, "202a50", "5a567f", "b6828e", "846e8c", "876f8b", "3e506f", "605779", "4a5070", "3c4963", "343f57", "24364c", "172c3d", "13283a", "ffe4bd"],
  [6.5, "627cad", "dd9c8d", "ffe0a0", "d7b389", "efbd98", "7092a4", "9c8d9c", "797f8a", "67787c", "526b6c", "3c5756", "263f43", "20373d", "fff2b4"],
  [8.5, "538aba", "91b8d8", "f9deb0", "d5ceb0", "accbd2", "6d9eaa", "8298ad", "6f8e91", "60867e", "50776c", "3c6658", "2b5247", "224239", "fff5cf"],
  [12.5, "387eb7", "6eb5df", "bddfe8", "b0dce2", "87c6d3", "4b88a4", "7298b2", "608a99", "508384", "43766f", "366358", "234d44", "1d4138", "fff9d9"],
  [16, "467fa9", "86b2ca", "f7d39a", "dcb879", "b0c3ba", "648d99", "8b98a5", "7b8c8d", "6a837b", "5d7967", "4b6b55", "34513f", "273f36", "fff1bd"],
  [17.8, "766b94", "df8d76", "ffd374", "ecad64", "e8af77", "977c80", "a5767c", "8b6972", "715e65", "5d555d", "4a484a", "353d3d", "293437", "ffeb9c"],
  [18.6, "44476e", "b8667d", "ff9f62", "df755e", "cb8c7a", "686184", "815d79", "695672", "554c65", "474459", "353947", "27303b", "202b38", "ffdb91"],
  [19.5, "222c55", "4f4b79", "a36e8a", "806882", "6a668a", "394c72", "5a587d", "454b6c", "394761", "2e3c55", "223448", "192c40", "14273a", "fff0c4"],
  [21, "14203e", "2c4169", "60658c", "4a5373", "3b5276", "203a59", "405274", "354968", "2a405c", "223750", "1b3044", "14283b", "112336", "f4efd5"],
  [24, "101a36", "263d63", "586185", "414b68", "30496b", "182e4b", "394969", "2e4160", "243b56", "1d334d", "192e41", "112637", "0e2031", "f1f0d6"],
]

function clamp(x: number, a = 0, b = 1) {
  return Math.max(a, Math.min(b, x))
}

function mix(a: string, b: string, t: number) {
  let hex = ""
  for (let i = 0; i < 6; i += 2) {
    const av = parseInt(a.slice(i, i + 2), 16)
    const bv = parseInt(b.slice(i, i + 2), 16)
    hex += Math.round(av * (1 - t) + bv * t)
      .toString(16)
      .padStart(2, "0")
  }
  return `#${hex}`
}

function colors(h: number) {
  let i = 0
  while (i < PALETTES.length - 2 && PALETTES[i + 1][0] <= h) i += 1
  const a = PALETTES[i]
  const b = PALETTES[i + 1]
  const f = (h - a[0]) / (b[0] - a[0])
  const from = a.slice(1) as string[]
  const to = b.slice(1) as string[]
  return from.map((v, j) => mix(v, to[j], f))
}

function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

const rand = rng(19)

const stars = Array.from({ length: 93 }, (_, i) => ({
  x: rand() * 380,
  y: rand() * 145,
  r: 0.35 + rand() * 0.8,
  o: 0.3 + rand() * 0.65,
  tw: i % 7 === 0,
  dur: 3 + rand() * 4,
}))

const ripples = Array.from({ length: 100 }, () => ({
  x: rand() * 380,
  y: 195 + rand() * 59,
  w: 3 + rand() * 18,
  o: 0.1 + rand() * 0.35,
}))

const distant = Array.from({ length: 26 }, () => ({
  x: rand() * 380,
  y: 187 + rand() * 7,
  s: 0.06 + rand() * 0.13,
}))

const grasses = Array.from({ length: 100 }, () => {
  const x = rand() * 380
  const y = 249 + rand() * 15
  const c1 = rand() * 6 - 3
  const c2 = rand() * 11 - 5
  const h = 5 + rand() * 15
  return `M${x} ${y}q${c1} -9 ${c2} -${h}`
})

const lights = Array.from({ length: 27 }, () => ({
  x: rand() * 380,
  y: 181 + rand() * 9,
  r: 0.4 + rand() * 0.8,
}))

function visual(minutes: number) {
  const m = ((minutes % 1440) + 1440) % 1440
  const h = m / 60
  const c = colors(h)
  const sunlight = clamp((h - 5.7) / 0.7) * clamp((19 - h) / 0.65)
  const night = 1 - clamp((h - 5) / 1.7) * clamp((20.2 - h) / 1.7)
  const phase = clamp((h - 6) / 12.5)
  const sx = 268 + 54 * phase
  const sy = 147 - 100 * Math.sin(phase * Math.PI)
  const sunR = 28 + 7 * Math.abs(Math.cos(phase * Math.PI))
  return { c, sunlight, night, sx, sy, sunR }
}

function LandscapeInner({ minutes }: { minutes: number }) {
  const { c, sunlight, night, sx, sy, sunR } = visual(minutes)
  const shineX = (night > 0.5 ? 302 : sx) - 296

  return (
    <svg className="sky-svg" viewBox="0 0 380 330" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c[0]} />
          <stop offset="0.39" stopColor={c[1]} />
          <stop offset="0.65" stopColor={c[2]} />
          <stop offset="1" stopColor={c[3]} />
        </linearGradient>
        <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c[4]} />
          <stop offset="1" stopColor={c[5]} />
        </linearGradient>
        <radialGradient id="glow">
          <stop offset="0" stopColor={c[13]} stopOpacity="0.45" />
          <stop offset="1" stopColor={c[13]} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="reflection" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c[13]} stopOpacity="0.85" />
          <stop offset="1" stopColor={c[13]} stopOpacity="0" />
        </linearGradient>
        <clipPath id="waterClip">
          <path d="M0 193Q65 188 130 199T257 194T380 191V330H0Z" />
        </clipPath>
        <mask id="crescent">
          <rect width="380" height="330" fill="white" />
          <circle cx="313" cy="49" r="23" fill="black" />
        </mask>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves={3} stitchTiles="stitch" />
        </filter>
        <g id="tree">
          <path d="M0 0Q2-20 0-33L-10-46-7-48 1-39 6-49 8-48 4-35 6-23 12-37 24-45 25-43 15-34 8-19 6 0Z" />
          <path d="M-8-44Q-20-56-33-49Q-46-52-50-45Q-59-44-58-40Q-42-36-25-40Q-12-39-8-44Z" />
          <path d="M-18-48Q-16-55-7-54Q-3-60 5-57Q11-62 22-56Q33-56 34-51Q43-52 47-47Q33-43 21-45Q8-42-5-45Q-14-44-18-48Z" />
          <path d="M11-39Q22-46 32-43Q45-47 53-41Q64-42 65-36Q59-33 48-35Q32-31 20-35Z" />
          <path d="M-34-38Q-25-44-13-42Q-4-45 0-40Q4-38 3-34Q-12-31-24-35Z" />
        </g>
      </defs>
      <rect width="380" height="330" fill="url(#sky)" />
      <g opacity={night}>
        {stars.map((star, i) => (
          <circle
            key={i}
            className={star.tw ? "star-twinkle" : undefined}
            style={star.tw ? { animationDuration: `${star.dur}s` } : undefined}
            cx={star.x}
            cy={star.y}
            r={star.r}
            fill="#fffce6"
            opacity={star.o}
          />
        ))}
      </g>
      <g opacity={sunlight}>
        <circle cx={sx} cy={sy} r="107" fill="url(#glow)" />
        <circle cx={sx} cy={sy} r={sunR} fill={c[13]} />
      </g>
      <g opacity={night}>
        <circle cx="302" cy="59" r="58" fill="url(#glow)" opacity="0.27" />
        <circle cx="302" cy="59" r="24" fill="#f7f2d7" mask="url(#crescent)" />
      </g>
      <g fill="#fff4e3" opacity={0.1 + 0.25 * sunlight}>
        <path d="M156 71Q165 65 177 66Q182 59 197 62Q207 59 214 66L238 70Q215 73 188 72Z" />
        <path d="M290 111Q303 107 316 108Q324 101 336 105Q348 105 351 109L380 111Z" />
        <path d="M26 42Q45 40 52 35Q65 34 75 37L101 41Q73 44 26 42Z" />
      </g>
      <g fill="none" stroke="#263a4e" strokeWidth="1.4" opacity={sunlight * 0.76}>
        <path d="M238 75q6-4 11 1 4-7 11-6M260 88q5-3 8 1 3-5 8-5M218 60q4-3 8 1 3-5 8-5" />
      </g>
      <path d="M0 163L33 151 60 155 88 135 106 133 118 126 128 129 151 117 169 122 184 112 199 115 213 134 237 141 250 153 286 145 309 132 322 137 333 131 347 137 380 121V220H0Z" fill={c[6]} />
      <path d="M151 117 169 122 184 112 199 115 213 134 237 141 250 153 211 144 194 130 188 138 170 131 156 139 129 143Z" fill="#fff1d6" opacity={0.06 + 0.2 * sunlight} />
      <path d="M0 169Q61 151 120 164T227 166Q267 154 296 164T380 143V218H0Z" fill={c[7]} />
      <path d="M0 183Q56 159 116 174T214 181Q248 172 288 178T380 166V215H0Z" fill={c[8]} />
      <path d="M0 194Q63 190 127 196T275 189Q326 180 380 188V230H0Z" fill={c[9]} />
      <g fill={c[9]}>
        {distant.map((tree, i) => (
          <use key={i} href="#tree" transform={`translate(${tree.x} ${tree.y}) scale(${tree.s})`} />
        ))}
      </g>
      <g clipPath="url(#waterClip)">
        <rect y="187" width="380" height="143" fill="url(#water)" />
        <path d="M285 190H307L326 270H264Z" fill="url(#reflection)" opacity={0.28 + sunlight * 0.55 + night * 0.35} transform={`translate(${shineX} 0)`} />
        <g fill="none" stroke="#ffedcc" strokeWidth="0.85" opacity={0.4 + sunlight * 0.55}>
          {ripples.map((r, i) => (
            <path key={i} d={`M${r.x} ${r.y}h${r.w}`} opacity={r.o} />
          ))}
        </g>
      </g>
      <path d="M0 208Q35 194 92 208T152 218Q185 224 212 221Q183 230 137 229T83 242Q129 259 210 257L380 274V330H0Z" fill={c[10]} />
      <path d="M380 203Q343 206 329 213T274 228Q302 238 325 238T380 250Z" fill={c[10]} />
      <g fill={c[11]}>
        <use href="#tree" transform="translate(340 217) scale(0.89)" />
        <use href="#tree" transform="translate(310 222) scale(0.35)" />
        <use href="#tree" transform="translate(45 207) scale(0.46)" />
        <use href="#tree" transform="translate(71 209) scale(0.28)" />
      </g>
      <path d="M0 226Q43 218 71 238T139 245Q171 244 203 261T295 252Q330 235 380 237V330H0Z" fill={c[12]} />
      <g fill="none" stroke={c[12]} strokeWidth="1">
        {grasses.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <g fill="#ffdb88" opacity={night * 0.92}>
        {lights.map((l, i) => (
          <circle key={i} cx={l.x} cy={l.y} r={l.r} />
        ))}
      </g>
      <rect width="380" height="330" filter="url(#grain)" opacity="0.045" style={{ mixBlendMode: "soft-light" }} />
    </svg>
  )
}

export const Landscape = memo(LandscapeInner)
