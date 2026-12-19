// أيقونات سمرة الخاصة: تحل محل الإيموجي تلقائياً في كل الواجهة (إلا رسائل الشات اللي يكتبها اللاعبين)
const UI = {
  crown: '<path d="M3 18h18M4 16 3 7l5 4 4-7 4 7 5-4-1 9z"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  x: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4a3 3 0 0 0 4 4m8-4h4a3 3 0 0 1-4 4M12 13v4m-4 3h8l-1-3H9z"/>',
  medal: '<circle cx="12" cy="15" r="5"/><path d="M8 3l3 7m5-7-3 7"/>',
  party: '<path d="M4 20 9 7l8 8zM14 3v2m5 0-2 2m4 3h-2M15 9l2-2"/>',
  bot: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M3 13v2m18-2v2"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  unlock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7m2 2.5a6 6 0 0 1 3.5 6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
  shh: '<circle cx="12" cy="12" r="9"/><path d="M8 10h.01M16 10h.01M9 15.5h6M12 12.5v6"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.8M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.6 9.6 0 0 0 4.4-1"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  away: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M3 3l18 18"/>',
  tv: '<rect x="2" y="5" width="20" height="13" rx="2"/><path d="M8 21h8M9 2l3 3 3-3"/>',
  link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
  scroll: '<path d="M7 3h11a2 2 0 0 1 2 2v2h-4M7 3a2 2 0 0 0-2 2v12a2 2 0 0 1-2 2h11a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2M8 8h5m-5 4h5"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>',
  camera: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/>',
  scale: '<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7h6zm14 0-3 7h6z"/>',
  knife: '<path d="M14 3 4 13l3 3L19 6c0-2-1-3-5-3zM7 16l-3 5m5-6 2 2"/>',
  swords: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6m-3 3 4 4M9.5 17.5 21 6V3h-3L6.5 14.5M11 19l-6-6m3 3-4 4"/>',
  brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1zm6 0a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>',
  game: '<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 11v3m-1.5-1.5h3M15.5 12h.01M18 13.5h.01"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M4.9 4.9 7 7m10 10 2.1 2.1M2 12h3m14 0h3M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  flag: '<path d="M5 21V4m0 0h12l-2 4 2 4H5"/>',
  refresh: '<path d="M20 11A8 8 0 0 0 5.5 6.5L3 9m0-5v5h5M4 13a8 8 0 0 0 14.5 4.5L21 15m0 5v-5h-5"/>',
  spy: '<path d="M3 11h18M6 11l1.5-6h9L18 11"/><circle cx="8" cy="16" r="2.5"/><circle cx="16" cy="16" r="2.5"/><path d="M10.5 16h3"/>',
  chair: '<path d="M7 3h10v9H7zM5 12h14M7 12v9m10-9v9"/>',
  vote: '<path d="M4 13h16v8H4zM8 13V7l4-4 4 4v6M10 9l2 2 3-3"/>',
  hand: '<path d="M8 13V5a1.5 1.5 0 0 1 3 0v6m0-1V4a1.5 1.5 0 0 1 3 0v7m0-5a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-3l-2.5-4a1.5 1.5 0 0 1 2.5-1.5L8 15"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  deal: '<path d="M2 12l4-4 4 2 3-2 4 1 5 3M6 8v6l5 5c1 1 2 1 3 0l5-5M10 15l2 2m1-4 2 2"/>',
  mask: '<path d="M3 8c0-2 5-3 9-1 4-2 9-1 9 1 0 6-4 8-6 6-1-1-5-1-6 0-2 2-6 0-6-6z"/><path d="M7 10h2m6 0h2"/>',
  box: '<path d="M12 2 21 7v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5 1-2.5 2s1 1.5 2.5 2 2.5 1 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6v2m0 8v2"/>',
  chart: '<path d="M3 21h18M6 17v-5m5 5V8m5 9v-7m4-6-5 5-4-3-6 5"/>',
  mega: '<path d="M3 10v4h4l8 5V5L7 10zM18 9a4 4 0 0 1 0 6"/>',
  plus: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 8v8m-4-4h8"/>',
  door: '<path d="M5 21V3h11v18M3 21h18M13 12h.01"/>',
  rocket: '<path d="M12 15 9 12c1-5 4-9 11-9 0 7-4 10-9 11zM9 12H5l2-4h4m1 8v4l4-2v-4M6 17c-2 1-2 4-2 4s3 0 4-2"/>',
  pen: '<path d="M4 20h4L20 8l-4-4L4 16zM14 6l4 4"/>',
  arrow: '<path d="M12 20V4m-6 6 6-6 6 6"/>',
  minus: '<path d="M5 12h14"/>',
  ghost: '<path d="M5 21V10a7 7 0 0 1 14 0v11l-2.5-2-2.5 2-2-2-2 2-2.5-2z"/><path d="M9.5 10h.01M14.5 10h.01"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  fire: '<path d="M12 22c4 0 7-3 7-7 0-5-4-6-4-11-3 2-5 5-5 8-1-1-2-2-2-4-2 2-3 4-3 7 0 4 3 7 7 7z"/>',
  heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
  clap: '<path d="M7 11 4 8m6-1L8 4m9 2-1-3M8 21l-4-4c-2-2 0-4 2-2l1 1-3-5c-1-2 1-3 2-1l3 4-1-3c-1-2 1-3 2-1l3 6c2 4 0 8-5 5z"/>',
  laugh: '<circle cx="12" cy="12" r="9"/><path d="M7.5 9.5 9.5 10m7-.5-2 .5M8 14h8a4 4 0 0 1-8 0z"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M9 10h.01M15 10h.01M8.5 14.5a4.5 4.5 0 0 0 7 0"/>',
  shock: '<circle cx="12" cy="12" r="9"/><path d="M9 9.5h.01M15 9.5h.01"/><circle cx="12" cy="15.5" r="2"/>',
  think: '<circle cx="12" cy="12" r="9"/><path d="M9 10h.01M15 9l2-1M9 15h5"/>',
  thumb: '<path d="M7 11v10H3V11zm0 0 4-8c2 0 3 1 2.5 3L13 9h6a2 2 0 0 1 2 2.3l-1.3 7.5A2 2 0 0 1 17.7 21H7"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5S14 15 15 15h2a4 4 0 0 0 4-4c0-4.5-4-8-9-8z"/><path d="M7.5 11h.01M10 7h.01M15 7.5h.01"/>',
  sound: '<path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  share: '<path d="M12 3v12M7 8l5-5 5 5M5 13v7h14v-7"/>',
};
const EMOJI = {
  '👑': 'crown', '✅': 'check', '🟢': 'check', '❌': 'x', '🔴': 'x', '✕': 'x', '🌙': 'moon', '☀': 'sun',
  '🏆': 'trophy', '🥇': 'trophy', '🎖': 'medal', '🥈': 'medal', '🥉': 'medal', '🎉': 'party', '🤖': 'bot',
  '🔒': 'lock', '🔓': 'unlock', '👥': 'users', '🧑': 'user', '🤫': 'shh', '🙈': 'eyeoff', '👀': 'eye', '👁': 'eye',
  '🔍': 'search', '📵': 'away', '📺': 'tv', '🔗': 'link', '📜': 'scroll', '📲': 'phone', '📸': 'camera',
  '⚖': 'scale', '🗡': 'knife', '🔪': 'knife', '☠': 'knife', '💣': 'knife', '😈': 'knife', '⚔': 'swords',
  '🧠': 'brain', '🎮': 'game', '⚙': 'gear', '🏁': 'flag', '🔄': 'refresh', '🔁': 'refresh', '🕵': 'spy',
  '👻': 'ghost', '🪑': 'chair', '🗳': 'vote', '🙋': 'hand', '👆': 'hand', '👇': 'hand', '🎯': 'target',
  '🤝': 'deal', '🤥': 'mask', '📦': 'box', '💰': 'coin', '📈': 'chart', '📊': 'chart', '📢': 'mega',
  '🗣': 'mega', '🎤': 'mega', '📰': 'scroll', '💉': 'plus', '🚪': 'door', '🚀': 'rocket', '✍': 'pen',
  '⬆': 'share', '➖': 'minus', '💬': 'chat', '🔥': 'fire', '❤': 'heart', '👏': 'clap', '😂': 'laugh',
  '😄': 'smile', '😀': 'smile', '🙂': 'smile', '😎': 'smile', '😅': 'smile', '😬': 'shock', '😱': 'shock',
  '🤔': 'think', '🤨': 'think', '👍': 'thumb', '🎨': 'palette', '🔊': 'sound',
};
const uiIcon = (n) => `<svg class="ui-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${UI[n] || ''}</svg>`;
// يطابق أي إيموجي (مع محدد التنويع ولون البشرة) عشان ما يبقى ولا واحد خايس
const EMO_RX = /(?:\p{Extended_Pictographic}|[\u{1F7E0}-\u{1F7EB}])(?:\uFE0F|\u200D|[\u{1F3FB}-\u{1F3FF}]|\p{Extended_Pictographic})*/gu;
const EMO_T = new RegExp(EMO_RX.source, 'u');
function swapEmoji(root) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (EMO_T.test(n.data) && !n.parentElement?.closest('.msg, script, style, textarea, svg, title, option') ? 1 : 2),
  });
  const list = [];
  while (walk.nextNode()) list.push(walk.currentNode);
  for (const n of list) {
    const html = n.data.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
      .replace(EMO_RX, (m) => { const k = EMOJI[m.replace(/[\uFE0F\u200D\u{1F3FB}-\u{1F3FF}]/gu, '')]; return k ? uiIcon(k) : ''; });
    const t = document.createElement('template'); t.innerHTML = html;
    n.replaceWith(t.content);
  }
}
// يراقب الصفحة: أي محتوى جديد (لعبة، تنبيه، تفاعل) يتحول فوراً
new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType === 1) swapEmoji(n); else if (n.nodeType === 3 && n.parentNode) swapEmoji(n.parentNode); } if (ms.some((m) => m.type === 'characterData')) swapEmoji(document.body); })
  .observe(document.documentElement, { childList: true, subtree: true, characterData: true });
addEventListener('DOMContentLoaded', () => swapEmoji(document.body));
