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
  // المهمة السرية: هدف بمركز معبّى
  mission: `<circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="13"/><circle class="f" cx="32" cy="32" r="5"/>
    <path d="M32 4 V14 M32 50 V60 M4 32 H14 M50 32 H60"/>`,
  // المحكمة: ميزان
  court: `<path d="M32 10 V52 M20 54 H44 M14 18 H50"/><circle class="f" cx="32" cy="12" r="3.5"/>
    <path d="M14 18 L7 34 H21 Z M50 18 L43 34 H57 Z"/><path class="f" d="M7 34 a7 5 0 0 0 14 0 z M43 34 a7 5 0 0 0 14 0 z"/>`,
  // شاهد الزور: عين بنص مخفي
  witness: `<path d="M5 32 C14 18 24 13 32 13 C40 13 50 18 59 32 C50 46 40 51 32 51 C24 51 14 46 5 32 Z"/>
    <circle cx="32" cy="32" r="10"/><path class="f" d="M32 22 a10 10 0 0 1 0 20 z"/>`,
  // بورصة الربع: أعمدة وخط صاعد
  stocks: `<path d="M8 56 H58"/><path class="f" d="M12 44 h8 v12 h-8 z M28 36 h8 v20 h-8 z M44 26 h8 v30 h-8 z"/>
    <path d="M10 34 L24 22 L34 28 L54 9 M44 9 H54 V19"/>`,
  // عقل واحد: دايرتين متداخلة
  mind: `<circle cx="24" cy="32" r="16"/><circle cx="40" cy="32" r="16"/>
    <path class="f" d="M32 18.1 a16 16 0 0 1 0 27.8 a16 16 0 0 1 0 -27.8 z"/>`,
  // الصندوق الأسود: صندوق بعلامة استفهام
  box: `<path d="M32 6 L56 18 V46 L32 58 L8 46 V18 Z M8 18 L32 30 L56 18 M32 30 V58"/>
    <path class="f" d="M32 6 L56 18 L32 30 L8 18 Z"/>`,
};

function gameIcon(id, cls = '') {
  return `<svg class="gi ${cls}" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[id] || ''}</svg>`;
}
