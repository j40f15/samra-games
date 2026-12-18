// عقل واحد — كلمتين، والكل يكتب كلمة تربطهم… هدفكم تتطابقون
const { pick, norm, present, later, award } = require('./util');

const PAIRS = [
  ['بحر', 'صحراء'], ['قهوة', 'ليل'], ['مطار', 'دموع'], ['جوال', 'جدة'], ['عيد', 'فلوس'], ['مدرسة', 'نوم'],
  ['مطر', 'سيارة'], ['شاي', 'جبل'], ['كورة', 'زعل'], ['عرس', 'تعب'], ['رمضان', 'مطبخ'], ['صقر', 'ذهب'],
  ['شتاء', 'خيمة'], ['دوام', 'زحمة'], ['كتاب', 'شمس'], ['حلم', 'طيارة'], ['نخلة', 'بيت'], ['بر', 'نار'],
  ['ثلج', 'أطفال'], ['سوق', 'ليل'], ['جدة', 'رياض'], ['ضحك', 'سفر'], ['قمر', 'بحر'], ['مسلسل', 'عشاء'],
];
const ROUND_MS = 45e3;

function newRound(room, s, pair) {
  if (s.n >= s.total || present(room, s.players).length < 2) { s.phase = 'end'; return; }
  s.n++;
  Object.assign(s, { phase: 'write', pair: pair || pick(PAIRS), words: {}, groups: null, jackpot: false });
  later(room, s, ROUND_MS, () => reveal(room, s));
}
function reveal(room, s) {
  if (s.phase !== 'write') return;
  clearTimeout(s.timer);
  const by = {};
  for (const [id, w] of Object.entries(s.words)) (by[norm(w)] ||= { word: w, ids: [] }).ids.push(id);
  const groups = Object.values(by).sort((a, b) => b.ids.length - a.ids.length);
  const writers = Object.keys(s.words).length;
  s.jackpot = writers >= 2 && groups.length === 1;
  s.gains = {};
  for (const g of groups) for (const id of g.ids) {
    const n = (g.ids.length - 1) + (s.jackpot ? 3 : 0);
    if (n) { s.gains[id] = n; award(room, s, id, n); }
  }
  s.groups = groups;
  // الجولة الجاية: أشهر جوابين
  s.nextPair = groups.length >= 2 ? [groups[0].word, groups[1].word] : null;
  s.phase = 'reveal';
}

module.exports = {
  name: 'عقل واحد', emoji: '🧠', min: 3, max: 16,
  desc: 'كلمتين… وكلكم تكتبون نفس الكلمة؟',
  rules: [
    'تطلع كلمتين، مثل «بحر» و«صحراء».',
    'كل واحد يكتب سراً كلمة وحدة تربط بينهم.',
    'تنكشف الكلمات: كل واحد ياخذ نقطة عن كل شخص كتب نفس كلمته.',
    'الجولة الجاية تكون بين أشهر كلمتين انكتبت — يعني عقولكم تقرّب من بعض جولة بعد جولة.',
    'إذا الكل كتب نفس الكلمة: جاكبوت! +٣ زيادة للكل 🎉 وتنتهي اللعبة.',
  ],
  start(room, s = {}) {
    clearTimeout(s.timer);
    Object.assign(s, { players: [...room.players.keys()], n: 0, total: 6, pts: {}, nextPair: null });
    newRound(room, s);
    return s;
  },
  action(room, s, p, a, isHost) {
    const live = present(room, s.players);
    switch (a.type) {
      case 'word': {
        if (s.phase !== 'write' || !live.includes(p.id)) return 'مب وقت الكتابة';
        const w = String(a.word || '').trim().split(/\s+/)[0]?.slice(0, 20);
        if (!w) return 'اكتب كلمة';
        if (s.pair.some((x) => norm(x) === norm(w))) return 'لا تكتب وحدة من الكلمتين 😄';
        s.words[p.id] = w;
        if (live.every((id) => s.words[id])) reveal(room, s);
        return;
      }
      case 'close':
        if (!isHost) return 'بس صاحب الغرفة';
        reveal(room, s); return;
      case 'next':
        if (!isHost) return 'بس صاحب الغرفة';
        if (s.phase !== 'reveal') return 'استنوا الكشف';
        if (s.jackpot) { s.phase = 'end'; return; }
        newRound(room, s, s.nextPair); return;
      case 'again':
        if (!isHost) return 'بس صاحب الغرفة';
        module.exports.start(room, s); return;
    }
    return 'حركة غير معروفة';
  },
  view(room, s, { id: me }) {
    const v = { phase: s.phase, n: s.n, total: s.total, pts: s.pts, inGame: s.players.includes(me), pair: s.pair, jackpot: s.jackpot };
    if (s.phase === 'write') Object.assign(v, { mine: s.words[me] || null, done: Object.keys(s.words).length, of: present(room, s.players).length, remainMs: Math.max(0, s.deadline - Date.now()), totalMs: ROUND_MS });
    if (s.phase === 'reveal') Object.assign(v, { groups: s.groups, gains: s.gains, nextPair: s.nextPair });
    return v;
  },
  stop(s) { clearTimeout(s.timer); },
};
