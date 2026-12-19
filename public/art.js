// رسومات ألعاب سمرة: مشهد خاص لكل لعبة (SVG مرسوم يدوي، خفيف وبدون صور خارجية)
// currentColor = لون اللعبة المميز (--ct)، الأبيض/الأسود الشفاف = ظل وإضاءة فوق خلفية البطاقة
const W = 'rgba(255,255,255,', K = 'rgba(0,0,0,';
const ART = {
  // شيفرة: بطاقات كلمات مقلوبة ومفتاح قديم
  codenames: `<g transform="rotate(-8 160 100)">
      ${[0, 1, 2, 3].map((c) => [0, 1].map((r) => `<rect x="${58 + c * 52}" y="${48 + r * 56}" width="44" height="46" rx="8" fill="${(c + r) % 3 === 0 ? 'currentColor' : W + '.92)'}"/><rect x="${64 + c * 52}" y="${80 + r * 56}" width="32" height="5" rx="2.5" fill="${K}.18)"/>`).join('')).join('')}
    </g>
    <g transform="translate(150 118) rotate(-28)"><circle r="22" fill="none" stroke="${W}1)" stroke-width="9"/><path d="M-6 0 l6 -6 l6 6 l-6 6z" fill="currentColor"/><path d="M22 0 H92 M70 0 V16 M86 0 V20" stroke="${W}1)" stroke-width="9" stroke-linecap="round"/></g>`,

  // دخيل: صف ناس، واحد بينهم غريب
  spy: `${[40, 100, 220, 280].map((x, i) => `<g transform="translate(${x} ${i % 2 ? 70 : 76})"><circle cy="34" r="20" fill="${W}.9)"/><path d="M-34 120 C-34 80 -20 62 0 62 C20 62 34 80 34 120Z" fill="${W}.9)"/></g>`).join('')}
    <g transform="translate(160 56)"><circle cy="40" r="25" fill="${K}.55)"/><path d="M-44 140 C-44 92 -26 72 0 72 C26 72 44 92 44 140Z" fill="${K}.55)"/>
      <path d="M-34 22 H34 M-22 22 C-22 2 22 2 22 22" stroke="${K}.7)" stroke-width="7" fill="${K}.7)" stroke-linecap="round"/>
      <text y="52" text-anchor="middle" font-size="34" font-weight="900" fill="currentColor" font-family="Tajawal,sans-serif">؟</text></g>`,

  // مافيا: مدينة بالليل، هلال، ورجل بقبعة
  mafia: `<circle cx="252" cy="44" r="22" fill="${W}.95)"/><circle cx="262" cy="38" r="20" fill="var(--c1)"/>
    <path d="M0 200 V120 H30 V96 H58 V130 H80 V84 H112 V140 H210 V100 H236 V74 H270 V120 H292 V104 H320 V200Z" fill="${K}.45)"/>
    ${[[38, 104], [88, 96], [88, 116], [244, 86], [254, 104], [300, 116]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="8" height="10" fill="${i === 3 ? 'currentColor' : W + '.55)'}"/>`).join('')}
    <g transform="translate(160 60)" fill="${K}.85)"><path d="M-48 140 C-46 96 -28 82 0 82 C28 82 46 96 48 140Z"/><circle cy="58" r="24"/>
      <path d="M-46 40 C-30 48 30 48 46 40 C40 36 28 34 26 34 C26 18 22 6 12 6 C6 6 4 10 0 10 C-4 10 -6 6 -12 6 C-22 6 -26 18 -26 34 C-28 34 -40 36 -46 40Z"/>
      <path d="M-26 30 C-12 34 12 34 26 30" stroke="currentColor" stroke-width="6" fill="none"/></g>`,

  // بَرق: ساعة توقيت وبرق وأزرار إجابات
  quiz: `<g transform="translate(160 92)"><circle r="58" fill="${W}.95)"/><circle r="46" fill="none" stroke="${K}.12)" stroke-width="8"/>
      <path d="M0 -46 A46 46 0 0 1 40 23" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/>
      <rect x="-12" y="-78" width="24" height="14" rx="5" fill="${W}.95)"/><path d="M8 -36 L-20 8 H0 L-8 40 L22 -6 H2Z" fill="var(--c2)"/></g>
    ${[[24, 40], [24, 120], [250, 40], [250, 120]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="46" height="30" rx="10" fill="${i === 2 ? 'currentColor' : W + '.3)'}"/>`).join('')}`,

  // بلّوف: قناع بأنف طويل وفقاعات كلام
  fibbage: `<g transform="translate(150 100)"><path d="M-70 -20 C-70 -46 -36 -52 0 -36 C36 -52 70 -46 70 -20 C70 22 42 40 20 22 C10 14 -10 14 -20 22 C-42 40 -70 22 -70 -20Z" fill="${W}.95)"/>
      <path d="M-46 -16 c8 -12 26 -12 32 0 c-8 9 -24 9 -32 0z M14 -16 c8 -12 26 -12 32 0 c-8 9 -24 9 -32 0z" fill="var(--c2)"/>
      <path d="M-4 0 L120 10 L-2 18Z" fill="currentColor"/></g>
    <rect x="22" y="26" width="64" height="34" rx="14" fill="${W}.3)"/><rect x="236" y="138" width="66" height="34" rx="14" fill="${W}.3)"/>
    <text x="54" y="51" text-anchor="middle" font-size="20" font-weight="900" fill="#fff" font-family="Tajawal,sans-serif">صدق!</text>`,

  // مهمّة: ظرف سري بختم شمع وعلامة هدف
  mission: `<g transform="translate(160 104) rotate(-6)"><rect x="-90" y="-56" width="180" height="112" rx="10" fill="${W}.95)"/>
      <path d="M-90 -50 L0 12 L90 -50" fill="none" stroke="${K}.15)" stroke-width="6"/>
      <circle cy="10" r="24" fill="currentColor"/><path d="M-9 10 h18 M0 1 v18" stroke="${K}.35)" stroke-width="5" stroke-linecap="round"/>
      <rect x="-80" y="30" width="54" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="3"/>
      <text x="-53" y="43" text-anchor="middle" font-size="13" font-weight="900" fill="currentColor" font-family="Tajawal,sans-serif">سرّي</text></g>
    <g fill="none" stroke="${W}.35)" stroke-width="4"><circle cx="270" cy="44" r="24"/><circle cx="270" cy="44" r="11"/><path d="M270 12 v12 M270 64 v12 M238 44 h12 M290 44 h12"/></g>`,

  // القاضي: مطرقة ومنصة وميزان
  court: `<g fill="${W}.25)">${[40, 70, 250, 280].map((x) => `<rect x="${x - 7}" y="40" width="14" height="120" rx="4"/>`).join('')}<path d="M20 40 H300 L160 8Z"/></g>
    <rect x="90" y="150" width="140" height="26" rx="6" fill="${K}.4)"/>
    <g transform="translate(176 104) rotate(-32)"><rect x="-44" y="-18" width="88" height="36" rx="10" fill="${W}.95)"/><rect x="-44" y="-18" width="16" height="36" rx="5" fill="currentColor"/><rect x="28" y="-18" width="16" height="36" rx="5" fill="currentColor"/><rect x="-6" y="18" width="12" height="78" rx="6" fill="${W}.95)"/></g>
    <path d="M118 150 l-14 -12 M126 140 l-6 -16 M200 152 l16 -8" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>`,

  // زور: عيون تطالع فيك من بين شرايح الستارة
  witness: `<rect x="40" y="16" width="240" height="168" rx="10" fill="#1d1020"/>
    <g fill="currentColor">${[16, 40, 64, 146, 170].map((y) => `<rect x="40" y="${y}" width="240" height="16" rx="3"/>`).join('')}
      <path d="M40 88 H280 V94 C232 104 206 104 160 96 C114 104 88 104 40 94Z"/><path d="M40 146 H280 V138 C232 128 206 128 160 136 C114 128 88 128 40 138Z"/></g>
    <g stroke="${K}.25)" stroke-width="2">${[24, 48, 72, 154, 178].map((y) => `<path d="M40 ${y} H280"/>`).join('')}</g>
    <path d="M104 16 V184 M216 16 V184" stroke="${K}.35)" stroke-width="2"/>
    <g><ellipse cx="128" cy="116" rx="22" ry="11" fill="#fff"/><circle cx="128" cy="116" r="8" fill="#1a0f0a"/><circle cx="125" cy="113" r="2.4" fill="#fff"/>
      <ellipse cx="192" cy="116" rx="22" ry="11" fill="#fff"/><circle cx="192" cy="116" r="8" fill="#1a0f0a"/><circle cx="189" cy="113" r="2.4" fill="#fff"/>
      <path d="M106 102 Q128 96 150 104 M170 104 Q192 96 214 102" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round"/></g>
    <rect x="34" y="8" width="252" height="10" rx="5" fill="currentColor"/><path d="M270 18 V60" stroke="currentColor" stroke-width="3"/><circle cx="270" cy="64" r="5" fill="currentColor"/>`,
  // بورصة: شموع صاعدة ونازلة وسهم
  stocks: `<path d="M20 170 H300" stroke="${W}.35)" stroke-width="4"/>
    ${[[50, 120, 30, 0], [90, 96, 40, 1], [130, 110, 34, 0], [170, 70, 52, 1], [210, 84, 40, 0], [250, 44, 60, 1]].map(([x, y, h, up]) => `<path d="M${x} ${y - 14} V${y + h + 14}" stroke="${W}.7)" stroke-width="3"/><rect x="${x - 12}" y="${y}" width="24" height="${h}" rx="4" fill="${up ? 'currentColor' : W + '.85)'}"/>`).join('')}
    <path d="M30 150 L100 100 L140 120 L200 66 L250 80 L296 30" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M276 28 H298 V50" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,

  // توارد: راسين متقابلين وخيط فكرة واحد بينهم
  mind: `<path d="M20 190 C20 120 40 110 50 100 C40 90 40 50 76 40 C110 32 128 60 120 84 L130 100 L118 104 C120 124 104 128 90 126 L92 190Z" fill="${W}.92)"/>
    <path d="M300 190 C300 120 280 110 270 100 C280 90 280 50 244 40 C210 32 192 60 200 84 L190 100 L202 104 C200 124 216 128 230 126 L228 190Z" fill="${W}.92)"/>
    <path d="M118 70 C140 30 180 30 202 70" fill="none" stroke="currentColor" stroke-width="5" stroke-dasharray="2 10" stroke-linecap="round"/>
    <g transform="translate(160 54)"><circle r="20" fill="currentColor"/><path d="M-7 -4 a7 7 0 1 1 10 6 c-2 1 -3 2 -3 5" fill="none" stroke="var(--c2)" stroke-width="4" stroke-linecap="round"/></g>`,

  // صندوق: صندوق كنز خشبي غطاه منفتح شوي والنور طالع منه
  box: `${[[-46, -4], [-16, 6], [16, 6], [46, -4]].map(([x, r]) => `<path d="M${160 + x * .5} 84 L${160 + x * 1.6} 10 L${160 + x * 1.6 + 26} 10Z" fill="currentColor" opacity=".22" transform="rotate(${r} 160 84)"/>`).join('')}
    <path d="M94 96 H226 V92 L224 86 H96 L94 92Z" fill="currentColor"/>
    <rect x="94" y="98" width="132" height="76" rx="8" fill="#7a4521"/>
    <path d="M94 124 H226 M94 150 H226" stroke="${K}.28)" stroke-width="3"/>
    <rect x="112" y="98" width="12" height="76" fill="currentColor" opacity=".9"/><rect x="196" y="98" width="12" height="76" fill="currentColor" opacity=".9"/>
    <g transform="translate(160 132)"><rect x="-14" y="-6" width="28" height="24" rx="5" fill="currentColor"/><path d="M-8 -6 V-13 a8 8 0 0 1 16 0 V-6" fill="none" stroke="currentColor" stroke-width="4"/><circle cy="5" r="3.5" fill="#3a2010"/></g>
    <g transform="rotate(-9 94 82)"><path d="M92 84 V66 C92 42 228 42 228 66 V84Z" fill="#8f5530"/><path d="M92 70 C110 64 210 64 228 70" stroke="${K}.25)" stroke-width="3" fill="none"/><rect x="112" y="47" width="12" height="37" fill="currentColor" opacity=".9"/><rect x="196" y="47" width="12" height="37" fill="currentColor" opacity=".9"/></g>
    ${[[110, 34, 26, -12], [214, 26, 32, 10], [262, 92, 22, 14], [56, 104, 20, -10]].map(([x, y, s, r]) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="900" fill="currentColor" opacity=".7" text-anchor="middle" transform="rotate(${r} ${x} ${y})" font-family="Tajawal,sans-serif">؟</text>`).join('')}`,};

function gameArt(id, cls = '') {
  return `<svg class="ga ${cls}" viewBox="0 0 320 200" aria-hidden="true">${ART[id] || ''}</svg>`;
}
