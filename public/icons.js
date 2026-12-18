// أيقونات ألعاب سمرة: رسم خطي بنفس أسلوب الشعار، تاخذ لونها من currentColor
const ICONS = {
  // الشيفرة: مفتاح قديم بفتحة معيّن نجدي
  codenames: `<circle cx="19" cy="32" r="11"/><path class="f" d="M19 27 l5 5 l-5 5 l-5 -5 z"/>
    <path d="M30 32 H56 M47 32 V41 M55 32 V43 M39 32 V37"/>`,
  // برّا السالفة: فقاعة كلام فيها علامة استفهام
  spy: `<path d="M14 12 H50 a7 7 0 0 1 7 7 V38 a7 7 0 0 1 -7 7 H30 L19 54 V45 H14 a7 7 0 0 1 -7 -7 V19 a7 7 0 0 1 7 -7 z"/>
    <path d="M26 23 a6 6 0 1 1 8.5 5.5 c-1.8 .9 -2.5 2 -2.5 3.7"/><circle cx="32" cy="39" r="2.6" fill="currentColor" stroke="none"/>`,
  // المافيا: قبعة
  mafia: `<path d="M6 42 C14 48 50 48 58 42"/>
    <path class="f" d="M14 42 C14 30 16 18 24 16 C28 15 30 19 32 19 C34 19 36 15 40 16 C48 18 50 30 50 42"/>
    <path d="M15 34 C24 37 40 37 49 34" stroke-width="5"/>`,
  // مسابقة السرعة: ساعة توقيت فيها برق
  quiz: `<circle cx="32" cy="37" r="19"/><path d="M27 8 H37 M32 8 V18 M48 20 L52 16"/>
    <path class="f" d="M35 24 L25 39 H32 L29 50 L40 34 H33 z" stroke-width="2.5"/>`,
  // بلّفها: قناع
  fibbage: `<path d="M8 26 C8 18 22 16 32 21 C42 16 56 18 56 26 C56 38 44 42 38 35 C35 31.5 29 31.5 26 35 C20 42 8 38 8 26 z"/>
    <path class="f" d="M16 27 c3 -4 9 -4 11 0 c-3 3 -8 3 -11 0 z M37 27 c2 -4 8 -4 11 0 c-3 3 -8 3 -11 0 z" stroke="none"/>
    <path d="M48 38 L55 58"/>`,
  // ارسم وخمّن: قلم
  draw: `<path d="M42 10 L54 22 L24 52 L10 54 L12 40 Z"/><path d="M36 16 L48 28"/><path class="f" d="M12 40 L24 52 L10 54 z" stroke-width="2"/>`,
  // مين أكثر واحد؟: سهم فوق واحد من الربع
  who: `<circle cx="14" cy="40" r="6"/><circle cx="50" cy="40" r="6"/><circle class="f" cx="32" cy="37" r="7"/>
    <path d="M4 58 C6 50 22 50 24 58 M40 58 C42 50 58 50 60 58"/><path d="M32 6 V22 M25 15 L32 22 L39 15"/>`,
  // لو خيّروك: ميزان
  wyr: `<path d="M32 8 V54 M20 55 H44 M10 18 H54"/><path d="M10 18 L4 34 H16 Z"/><path class="f" d="M54 18 L48 34 H60 Z"/><circle cx="32" cy="10" r="3"/>`,
};

function gameIcon(id, cls = '') {
  return `<svg class="gi ${cls}" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[id] || ''}</svg>`;
}
