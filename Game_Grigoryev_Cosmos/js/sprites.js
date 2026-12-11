window.CosmosSprites = (function () {
  function toUri(svg) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.trim());
  }

  return {
    sun: toUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <defs>
          <radialGradient id="sg" cx="42%" cy="38%" r="58%">
            <stop offset="0%" stop-color="#fef9c3"/>
            <stop offset="45%" stop-color="#facc15"/>
            <stop offset="85%" stop-color="#ea580c"/>
            <stop offset="100%" stop-color="#9a3412"/>
          </radialGradient>
        </defs>
        <circle cx="40" cy="40" r="36" fill="rgba(250,204,21,0.22)"/>
        <circle cx="40" cy="40" r="29" fill="rgba(249,115,22,0.35)"/>
        <circle cx="40" cy="40" r="23" fill="url(#sg)" stroke="#fde047" stroke-width="1.5"/>
        <circle cx="33" cy="33" r="4" fill="rgba(255,255,255,0.45)"/>
        <circle cx="47" cy="46" r="3" fill="rgba(180,83,9,0.45)"/>
      </svg>
    `),

    earth: toUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <defs>
          <radialGradient id="eg" cx="35%" cy="30%" r="68%">
            <stop offset="0%" stop-color="#60a5fa"/>
            <stop offset="65%" stop-color="#1d4ed8"/>
            <stop offset="100%" stop-color="#172554"/>
          </radialGradient>
          <clipPath id="ec"><circle cx="32" cy="32" r="25"/></clipPath>
        </defs>
        <circle cx="32" cy="32" r="28" fill="rgba(96,165,250,0.25)"/>
        <circle cx="32" cy="32" r="25" fill="url(#eg)"/>
        <g clip-path="url(#ec)">
          <path d="M13 24c4-5 11-6 15-2 3 3 1 8-2 11-4 4-9 6-12 2-3-4-4-7-1-11z" fill="#22c55e"/>
          <path d="M36 16c5-2 12 2 14 7 2 5-2 11-6 13-5 2-9-3-10-8-1-5-2-10 2-12z" fill="#16a34a"/>
          <path d="M27 42c4-2 10-1 13 3 2 3-1 9-6 10-5 1-9-2-10-6 0-3 1-6 3-7z" fill="#22c55e"/>
          <ellipse cx="26" cy="20" rx="10" ry="3" fill="rgba(255,255,255,0.45)"/>
          <ellipse cx="42" cy="39" rx="9" ry="2.5" fill="rgba(255,255,255,0.38)"/>
        </g>
        <circle cx="32" cy="32" r="25" fill="none" stroke="#93c5fd" stroke-width="1.4"/>
      </svg>
    `),

    mars: toUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <defs>
          <radialGradient id="mg" cx="35%" cy="30%" r="68%">
            <stop offset="0%" stop-color="#fb923c"/>
            <stop offset="60%" stop-color="#dc2626"/>
            <stop offset="100%" stop-color="#7f1d1d"/>
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="25" fill="url(#mg)" stroke="#fca5a5" stroke-width="1.2"/>
        <ellipse cx="32" cy="11" rx="8" ry="2.5" fill="rgba(255,255,255,0.65)"/>
        <circle cx="23" cy="29" r="5" fill="rgba(127,29,29,0.45)"/>
        <circle cx="42" cy="24" r="3.5" fill="rgba(127,29,29,0.4)"/>
        <circle cx="37" cy="42" r="6" fill="rgba(127,29,29,0.45)"/>
        <circle cx="22" cy="43" r="2.5" fill="rgba(254,215,170,0.35)"/>
      </svg>
    `),

    jupiter: toUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <defs>
          <radialGradient id="jg" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#fef3c7"/>
            <stop offset="55%" stop-color="#d97706"/>
            <stop offset="100%" stop-color="#78350f"/>
          </radialGradient>
          <clipPath id="jc"><circle cx="32" cy="32" r="25"/></clipPath>
        </defs>
        <circle cx="32" cy="32" r="25" fill="url(#jg)"/>
        <g clip-path="url(#jc)">
          <rect x="6" y="15" width="52" height="5" fill="rgba(254,243,199,0.65)"/>
          <rect x="6" y="24" width="52" height="6" fill="rgba(180,83,9,0.55)"/>
          <rect x="6" y="34" width="52" height="5" fill="rgba(253,230,138,0.6)"/>
          <rect x="6" y="43" width="52" height="6" fill="rgba(146,64,14,0.6)"/>
          <ellipse cx="40" cy="37" rx="6" ry="3.5" fill="#dc2626"/>
        </g>
        <circle cx="32" cy="32" r="25" fill="none" stroke="#fde68a" stroke-width="1.2"/>
      </svg>
    `),

    saturn: toUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 84 64">
        <defs>
          <radialGradient id="satg" cx="35%" cy="32%" r="68%">
            <stop offset="0%" stop-color="#fef08a"/>
            <stop offset="60%" stop-color="#ca8a04"/>
            <stop offset="100%" stop-color="#713f12"/>
          </radialGradient>
        </defs>
        <ellipse cx="42" cy="32" rx="38" ry="12" transform="rotate(-16 42 32)" fill="none" stroke="#fde047" stroke-width="4.5" opacity="0.7"/>
        <circle cx="42" cy="32" r="19" fill="url(#satg)" stroke="#fef08a" stroke-width="1"/>
        <path d="M8 42 A38 12 -16 0 0 76 22" fill="none" stroke="#fef08a" stroke-width="3.5" opacity="0.9"/>
      </svg>
    `),

    neptune: toUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <defs>
          <radialGradient id="ng" cx="34%" cy="28%" r="70%">
            <stop offset="0%" stop-color="#67e8f9"/>
            <stop offset="55%" stop-color="#0284c7"/>
            <stop offset="100%" stop-color="#1e1b4b"/>
          </radialGradient>
          <clipPath id="nc"><circle cx="32" cy="32" r="25"/></clipPath>
        </defs>
        <circle cx="32" cy="32" r="25" fill="url(#ng)"/>
        <g clip-path="url(#nc)">
          <path d="M8 25q12-4 24 0t24 0" fill="none" stroke="rgba(224,242,254,0.55)" stroke-width="3"/>
          <path d="M8 38q12 4 24 0t24 0" fill="none" stroke="rgba(125,211,252,0.45)" stroke-width="3"/>
          <ellipse cx="26" cy="33" rx="6" ry="3.5" fill="rgba(30,27,75,0.55)"/>
        </g>
        <circle cx="32" cy="32" r="25" fill="none" stroke="#7dd3fc" stroke-width="1.3"/>
      </svg>
    `),

    asteroid: toUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <defs>
          <radialGradient id="ag" cx="35%" cy="30%" r="65%">
            <stop offset="0%" stop-color="#d6d3d1"/>
            <stop offset="55%" stop-color="#78716c"/>
            <stop offset="100%" stop-color="#292524"/>
          </radialGradient>
        </defs>
        <polygon points="18,10 40,7 55,19 57,39 45,55 24,57 10,45 8,25" fill="url(#ag)" stroke="#a8a29e" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="24" cy="24" r="6" fill="rgba(41,37,36,0.55)"/>
        <circle cx="42" cy="34" r="5" fill="rgba(41,37,36,0.5)"/>
        <circle cx="30" cy="44" r="4" fill="rgba(41,37,36,0.45)"/>
        <circle cx="38" cy="19" r="3" fill="rgba(231,229,228,0.4)"/>
      </svg>
    `),

    meteor: toUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <path d="M6 32 L38 14 L34 26 L44 32 L34 38 L38 50 Z" fill="#f97316" opacity="0.85"/>
        <path d="M14 32 L38 21 L35 32 L38 43 Z" fill="#fde047"/>
        <circle cx="44" cy="32" r="13" fill="#7c2d12" stroke="#fb923c" stroke-width="2"/>
        <circle cx="41" cy="28" r="3.5" fill="#431407"/>
        <circle cx="49" cy="36" r="2.8" fill="#431407"/>
      </svg>
    `),

    comet: toUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <defs>
          <linearGradient id="ct" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stop-color="rgba(56,189,248,0)"/>
            <stop offset="100%" stop-color="#38bdf8"/>
          </linearGradient>
        </defs>
        <polygon points="4,22 44,24 44,40 4,42 18,32" fill="url(#ct)"/>
        <circle cx="46" cy="32" r="12" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2.5"/>
        <circle cx="49" cy="29" r="4" fill="#ffffff"/>
      </svg>
    `),

    satellite: toUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <rect x="4" y="21" width="17" height="22" rx="2" fill="#2563eb" stroke="#93c5fd" stroke-width="1.5"/>
        <line x1="12.5" y1="21" x2="12.5" y2="43" stroke="#93c5fd" stroke-width="1"/>
        <line x1="4" y1="32" x2="21" y2="32" stroke="#93c5fd" stroke-width="1"/>
        <rect x="43" y="21" width="17" height="22" rx="2" fill="#2563eb" stroke="#93c5fd" stroke-width="1.5"/>
        <line x1="51.5" y1="21" x2="51.5" y2="43" stroke="#93c5fd" stroke-width="1"/>
        <line x1="43" y1="32" x2="60" y2="32" stroke="#93c5fd" stroke-width="1"/>
        <line x1="21" y1="32" x2="43" y2="32" stroke="#cbd5e1" stroke-width="3"/>
        <rect x="24" y="22" width="16" height="20" rx="3" fill="#e2e8f0" stroke="#64748b" stroke-width="1.5"/>
        <circle cx="32" cy="32" r="4" fill="#38bdf8"/>
        <line x1="32" y1="22" x2="32" y2="11" stroke="#cbd5e1" stroke-width="2"/>
        <circle cx="32" cy="9" r="3" fill="#facc15"/>
      </svg>
    `),

    probe: toUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <ellipse cx="32" cy="27" rx="14" ry="11" fill="#38bdf8" stroke="#bae6fd" stroke-width="1.5"/>
        <ellipse cx="32" cy="34" rx="25" ry="9" fill="#94a3b8" stroke="#f8fafc" stroke-width="1.5"/>
        <circle cx="18" cy="34" r="2.5" fill="#fde047"/>
        <circle cx="32" cy="36" r="2.8" fill="#4ade80"/>
        <circle cx="46" cy="34" r="2.5" fill="#fde047"/>
        <ellipse cx="32" cy="43" rx="10" ry="3" fill="rgba(74,222,128,0.55)"/>
      </svg>
    `),

    rocket: toUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <polygon points="4,32 18,24 14,32 18,40" fill="#f97316"/>
        <polygon points="9,32 18,28 16,32 18,36" fill="#fef08a"/>
        <polygon points="22,22 14,13 31,19" fill="#ef4444"/>
        <polygon points="22,42 14,51 31,45" fill="#ef4444"/>
        <path d="M17 24 C28 17, 45 19, 58 32 C45 45, 28 47, 17 40 Z" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5"/>
        <path d="M45 23 C51 25, 55 28, 58 32 C55 36, 51 39, 45 41 Z" fill="#ef4444"/>
        <circle cx="36" cy="32" r="5.5" fill="#38bdf8" stroke="#1e293b" stroke-width="2"/>
        <circle cx="37.5" cy="30.5" r="1.8" fill="#ffffff"/>
      </svg>
    `),

    station: toUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="24" fill="rgba(34,197,94,0.2)" stroke="#4ade80" stroke-width="2.5" stroke-dasharray="6 4"/>
        <circle cx="32" cy="32" r="13" fill="#15803d" stroke="#bbf7d0" stroke-width="2"/>
        <line x1="32" y1="6" x2="32" y2="19" stroke="#86efac" stroke-width="3"/>
        <line x1="32" y1="45" x2="32" y2="58" stroke="#86efac" stroke-width="3"/>
        <line x1="6" y1="32" x2="19" y2="32" stroke="#86efac" stroke-width="3"/>
        <line x1="45" y1="32" x2="58" y2="32" stroke="#86efac" stroke-width="3"/>
        <circle cx="32" cy="32" r="5" fill="#dcfce7"/>
      </svg>
    `),

    beacon: toUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="22" fill="rgba(56,189,248,0.2)" stroke="#38bdf8" stroke-width="2"/>
        <polygon points="32,12 46,32 32,52 18,32" fill="#0ea5e9" stroke="#e0f2fe" stroke-width="2"/>
        <polygon points="32,20 39,32 32,44 25,32" fill="#bae6fd"/>
      </svg>
    `),

    beaconDone: toUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="22" fill="rgba(34,197,94,0.24)" stroke="#22c55e" stroke-width="2"/>
        <polygon points="32,12 46,32 32,52 18,32" fill="#16a34a" stroke="#dcfce7" stroke-width="2"/>
        <polyline points="24,33 30,39 41,26" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `),

    portal: toUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="25" fill="rgba(245,158,11,0.22)" stroke="#fbbf24" stroke-width="3"/>
        <circle cx="32" cy="32" r="18" fill="none" stroke="#a855f7" stroke-width="3" stroke-dasharray="10 5"/>
        <circle cx="32" cy="32" r="11" fill="#f59e0b" stroke="#fef3c7" stroke-width="2"/>
        <circle cx="32" cy="32" r="5" fill="#ffffff"/>
      </svg>
    `),

    blackhole: toUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <defs>
          <radialGradient id="bhg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#000000"/>
            <stop offset="48%" stop-color="#1e1b4b"/>
            <stop offset="72%" stop-color="#ef4444"/>
            <stop offset="100%" stop-color="rgba(239,68,68,0)"/>
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="29" fill="url(#bhg)"/>
        <circle cx="32" cy="32" r="13" fill="#020617" stroke="#f97316" stroke-width="2.5"/>
        <ellipse cx="32" cy="32" rx="24" ry="7" transform="rotate(-22 32 32)" fill="none" stroke="#fca5a5" stroke-width="1.8" opacity="0.8"/>
      </svg>
    `)
  };
})();