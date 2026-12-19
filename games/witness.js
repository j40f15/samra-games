// شاهد الزور — مشهد يظهر ثواني للكل إلا واحد، والأسئلة تفضحه أو ما تفضحه
const { shuffle, pick, present, plurality, later, award } = require('./util');

const EMOJI = ['🐪', '🌴', '☕', '🦅', '⭐', '🔑', '🍉', '🚗', '🎁', '🌙', '🐱', '⚽', '📱', '🕌', '🧸', '🍩'];
const COLORS = [{ id: 'red', n: 'أحمر' }, { id: 'green', n: 'أخضر' }, { id: 'blue', n: 'أزرق' }, { id: 'gold', n: 'ذهبي' }];
const WATCH_MS = 12e3, ANSWER_MS = 45e3;
const POS = ['فوق يمين', 'فوق بالنص', 'فوق يسار', 'بالنص يمين', 'بالنص تماماً', 'بالنص يسار', 'تحت يمين', 'تحت بالنص', 'تحت يسار'];

function makeScene() {
  const kinds = shuffle([...EMOJI]).slice(0, 5);
  // أول ٥ خانات كل نوع مرة، والباقي مكرر عشوائي
  const cells = shuffle([...kinds, ...Array.from({ length: 4 }, () => pick(kinds))])
    .map((e) => ({ e, c: pick(COLORS).id }));
  return { kinds, cells };
}
function makeQuestions({ kinds, cells }) {
  const opts4 = (right, pool) => shuffle([right, ...shuffle([...new Set(pool)].filter((x) => x !== right)).slice(0, 3)]);
  const i = Math.floor(Math.random() * 9);
  const q1 = { q: `وش كان بالخانة اللي ${POS[i]}؟`, opts: opts4(cells[i].e, [...kinds, ...EMOJI.slice(0, 6)]), a: cells[i].e };
  const e2 = pick(kinds), n2 = cells.filter((c) => c.e === e2).length;
  const q2 = { q: `كم مرة طلع ${e2}؟`, opts: ['1', '2', '3', '4'], a: String(Math.min(n2, 4)) };
  const once = kinds.filter((k) => cells.filter((c) => c.e === k).length === 1);
  const e3 = pick(once.length ? once : kinds), c3 = cells.find((c) => c.e === e3).c;
  const q3 = { q: `وش كان لون الخلفية ورا ${e3}؟`, opts: COLORS.map((c) => c.n), a: COLORS.find((c) => c.id === c3).n };
  return [q1, q2, q3];
}

function newRound(room, s) {
  const live = present(room, s.players);
  if (s.n >= s.total || live.length < 3) { s.phase = 'end'; return; }
  s.n++;
  const scene = makeScene();
  Object.assign(s, { phase: 'watch', scene, qs: makeQuestions(scene), liar: pick(live), answers: {}, votes: {}, caught: null, gains: {} });
  later(room, s, WATCH_MS, () => toAnswer(room, s));
}
function toAnswer(room, s) {
  s.phase = 'answer';
  later(room, s, ANSWER_MS, () => toVote(s));
}
function toVote(s) {
  if (s.phase !== 'answer') return;
  clearTimeout(s.timer);
  s.phase = 'vote';
}
function close(room, s) {
  if (s.phase !== 'vote') return;
  const add = (id, n) => { s.gains[id] = (s.gains[id] || 0) + n; award(room, s, id, n); };
  for (const [id, ans] of Object.entries(s.answers)) ans.forEach((x, i) => { if (x === s.qs[i].a) add(id, 1); });
  const { top } = plurality(s.votes);
  s.caught = top === s.liar;
  if (s.caught) { for (const [id, t] of Object.entries(s.votes)) if (t === s.liar) add(id, 2); }
  else add(s.liar, 3);
  s.phase = 'result';
}

module.exports = {
  name: 'شاهد الزور', emoji: '👁️', min: 3, max: 16,
  desc: 'مشهد يطلع ١٢ ثانية للكل… إلا واحد ما شاف شي',
  rules: [
    'يطلع مشهد ٣×٣ فيه رموز وألوان لمدة ١٢ ثانية — ركّز واحفظ!',
    'واحد منكم «شاهد الزور»: ما يشوف المشهد أبداً، ولازم يجاوب ويمثّل إنه شاف.',
    'بعدها ثلاث أسئلة عن المشهد. كل جواب صح = +١.',
    'تنكشف أجوبة الكل، وتصوتون: مين شاهد الزور؟ اللي يصوت صح ياخذ +٢.',
    'إذا ما انكشف، شاهد الزور ياخذ +٣. خمس جولات.',
  ],
  start(room, s = {}) {
    clearTimeout(s.timer);
    const players = [...room.players.keys()];
    Object.assign(s, { players, n: 0, total: 5, pts: {} });
    newRound(room, s);
    return s;
  },
  action(room, s, p, a, isHost) {
    const live = present(room, s.players);
    switch (a.type) {
      case 'answer': {
        if (s.phase !== 'answer' || !live.includes(p.id)) return 'مب وقت الأجوبة';
        if (!Array.isArray(a.ans) || a.ans.length !== 3) return 'جاوب الثلاث';
        if (s.answers[p.id]) return 'جاوبت خلاص';
        s.answers[p.id] = a.ans.map((x, i) => (s.qs[i].opts.includes(x) ? x : null));
        if (live.every((id) => s.answers[id])) toVote(s);
        return;
      }
      case 'vote':
        if (s.phase !== 'vote' || !live.includes(p.id)) return 'مب وقت التصويت';
        if (a.target === p.id || !live.includes(a.target)) return 'اختيار غير صالح';
        s.votes[p.id] = a.target;
        if (live.every((id) => s.votes[id])) close(room, s);
        return;
      case 'skip':
        if (!isHost) return 'بس صاحب الغرفة';
        if (s.phase === 'answer') toVote(s); else if (s.phase === 'vote') close(room, s);
        return;
      case 'next':
        if (!isHost) return 'بس صاحب الغرفة';
        if (s.phase !== 'result') return 'خلّصوا الجولة أول';
        newRound(room, s); return;
      case 'again':
        if (!isHost) return 'بس صاحب الغرفة';
        module.exports.start(room, s); return;
    }
    return 'حركة غير معروفة';
  },
  view(room, s, { id: me }) {
    const v = { phase: s.phase, n: s.n, total: s.total, pts: s.pts, inGame: s.players.includes(me), players: present(room, s.players) };
    if (s.phase === 'end') return v;
    v.isLiar = me === s.liar;
    v.remainMs = Math.max(0, (s.deadline || 0) - Date.now());
    v.totalMs = s.phase === 'watch' ? WATCH_MS : ANSWER_MS;
    // المشهد ما ينرسل إلا وقت المشاهدة، ولا ينرسل لشاهد الزور أبداً
    if (s.phase === 'watch' && !v.isLiar && me !== '__tv') v.scene = s.scene.cells;
    if (s.phase === 'answer') { v.qs = s.qs.map(({ q, opts }) => ({ q, opts })); v.mine = s.answers[me] || null; v.done = Object.keys(s.answers).length; }
    if (s.phase === 'vote' || s.phase === 'result') {
      v.qs = s.qs; v.answers = s.answers; v.myVote = s.votes[me] || null; v.voted = Object.keys(s.votes).length;
    }
    if (s.phase === 'result') Object.assign(v, { scene: s.scene.cells, liar: s.liar, caught: s.caught, votes: s.votes, gains: s.gains });
    return v;
  },
  stop(s) { clearTimeout(s.timer); },
};
