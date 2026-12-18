const crypto = require('crypto');

const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a) => a[crypto.randomInt(a.length)];

// توحيد الكتابة العربية للمقارنة (همزات، تاء مربوطة، تشكيل، "ال")
const norm = (s) => String(s || '').toLowerCase()
  .replace(/[\u064B-\u0652\u0640]/g, '')
  .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
  .replace(/\s+/g, ' ').trim()
  .split(' ').map((w) => w.replace(/^ال(?=..)/, '')).join(' ');

// اللاعبين المشاركين اللي لسا موجودين بالغرفة
const present = (room, ids) => ids.filter((id) => room.players.has(id));

// أكثر اختيار عليه أصوات (تعادل = null)
function plurality(votes) {
  const count = {};
  for (const v of Object.values(votes)) count[v] = (count[v] || 0) + 1;
  const sorted = Object.entries(count).sort((a, b) => b[1] - a[1]);
  if (!sorted.length || (sorted[1] && sorted[1][1] === sorted[0][1])) return { top: null, count };
  return { top: sorted[0][0], count };
}

// مؤقت للعبة: ينفّذ fn بعد ms ثم يحدّث الشاشات
function later(room, s, ms, fn) {
  clearTimeout(s.timer);
  s.deadline = Date.now() + ms;
  s.timer = setTimeout(() => { fn(); room.update(); }, ms);
}
// يضيف نقاط داخل اللعبة وللترتيب العام (الموجب بس)
function award(room, s, id, n) {
  s.pts[id] = (s.pts[id] || 0) + n;
  if (n > 0) room.addScore(id, n);
}

module.exports = { shuffle, pick, norm, present, plurality, later, award };
