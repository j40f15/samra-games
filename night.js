// طبقة السهرة: مهمات سرية، ثارات، حكم الخاسر، وملخص السهرة
const crypto = require('crypto');
const pick = (a) => a[crypto.randomInt(a.length)];
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };

const SAY_WORDS = ['كفو', 'يا شيخ', 'خطير', 'تراك', 'بالعكس', 'عز الله', 'سالفة', 'أبشر', 'يا حليلك', 'مستحيل'];
const MAKE_WORDS = [['هه', 'هههه'], ['والله', 'والله'], ['تكفى', 'تكفى'], ['صدق', 'صدق'], ['ليش', 'ليش']];
const EMOJIS = ['😂', '🔥', '👏', '😱', '🤔', '❤️'];
const PENALTIES = [
  'قل نكتة، وإذا ما ضحك أحد تقول ثانية',
  'قلّد صوت واحد من الربع لين يعرفونه',
  'امدح كل واحد بالغرفة بجملة',
  'تكلم بالفصحى لين نهاية الجولة الجاية',
  'سوّ إعلان تجاري لجوالك ٣٠ ثانية',
  'احكِ أحرج موقف صار لك',
  'تكلم بصوت مذيع أخبار لين الجولة الجاية',
  'قل «أنا الخسران» قبل كل جملة لين الجولة الجاية',
  'اعترف بشي ما يعرفه أحد بالغرفة',
  'خلّ الربع يسألونك سؤال وجاوب بصراحة',
  'سوّ وجه غريب وخلّه لين يضحك واحد',
  'اختار واحد من الربع وامدحه دقيقة كاملة',
];
const times = (n) => (n === 1 ? 'مرة وحدة' : n === 2 ? 'مرتين' : ` مرات`);
const MISSION_PTS = 5, FEUD_PTS = 3, VOTE_MS = 30e3;

function reset(room) {
  room.night = { games: 0, wins: {}, losses: {}, beats: {}, chats: {}, reacts: {}, missions: {}, snap: null, feud: null, feudWon: null, penalty: null, pn: 0, recap: null };
}
const N = (room) => room.night || (reset(room), room.night);
const inc = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };

function makeMission(room, p) {
  const others = [...room.players.values()].filter((x) => x.id !== p.id);
  const humans = others.filter((x) => !x.bot);
  const kinds = ['say', 'react', 'win'];
  if (humans.length) kinds.push('make');
  if (others.length >= 2) kinds.push('sink');
  const type = pick(kinds);
  if (type === 'say') return { type, word: pick(SAY_WORDS), need: 3 };
  if (type === 'react') return { type, emoji: pick(EMOJIS), need: 5 };
  if (type === 'win') return { type, need: 1 };
  if (type === 'make') { const [match, word] = pick(MAKE_WORDS); return { type, target: pick(humans).id, match, word, need: 1 }; }
  return { type: 'sink', target: pick(others).id, need: 1 };
}
function missionText(room, m) {
  const name = (id) => room.players.get(id)?.name || 'لاعب طلع';
  switch (m.type) {
    case 'say': return `اكتب «${m.word}» في الشات ${m.need} مرات بدون ما ينتبهون`;
    case 'react': return `أرسل تفاعل ${m.emoji} ${m.need} مرات`;
    case 'win': return 'اطلع الأول في لعبة وحدة على الأقل';
    case 'make': return `خلّ «${name(m.target)}» يكتب «${m.word}» في الشات`;
    default: return `خلّ «${name(m.target)}» يطلع الأخير في لعبة`;
  }
}
function progress(room, ownerId, m, n = 1) {
  if (m.done) return;
  m.have = Math.min(m.need, (m.have || 0) + n);
  if (m.have >= m.need) { m.done = true; room.addScore(ownerId, MISSION_PTS); }
}
const eachMission = (room, fn) => { for (const [owner, m] of Object.entries(N(room).missions)) if (room.players.has(owner)) fn(owner, m); };

function onChat(room, p, text) {
  inc(N(room).chats, p.id);
  eachMission(room, (owner, m) => {
    if (m.type === 'say' && owner === p.id) progress(room, owner, m, text.split(m.word).length - 1);
    if (m.type === 'make' && m.target === p.id && text.includes(m.match)) progress(room, owner, m);
  });
}
function onReact(room, p, e) {
  inc(N(room).reacts, p.id);
  const m = N(room).missions[p.id];
  if (m?.type === 'react' && m.emoji === e) progress(room, p.id, m);
}

function onGameStart(room) {
  const night = N(room);
  for (const p of room.players.values()) if (!p.bot && !night.missions[p.id]) night.missions[p.id] = makeMission(room, p);
  night.snap = Object.fromEntries([...room.players.values()].map((p) => [p.id, p.score]));
  night.penalty = null; night.feudWon = null;
}

// تنحسب نتيجة اللعبة لما تخلص (رجوع للقائمة أو لعبة ثانية)
function onGameStop(room) {
  const night = N(room);
  const snap = night.snap; night.snap = null;
  if (!snap) return;
  const ids = Object.keys(snap).filter((id) => room.players.has(id));
  const d = Object.fromEntries(ids.map((id) => [id, room.players.get(id).score - snap[id]]));
  if (ids.length < 2 || ids.every((id) => d[id] === 0)) return; // لعبة ما كملت
  night.games++;
  const sorted = [...ids].sort((a, b) => d[b] - d[a]);
  const w = sorted[0], l = sorted[sorted.length - 1];
  if (d[w] === d[l]) return;
  inc(night.wins, w); inc(night.losses, l);
  night.beats[w] = night.beats[w] || {}; inc(night.beats[w], l);
  eachMission(room, (owner, m) => {
    if (m.type === 'win' && owner === w) progress(room, owner, m);
    if (m.type === 'sink' && m.target === l) progress(room, owner, m);
  });
  // الثار: إذا اللي يبي ثاره جاب أكثر من خصمه
  const f = night.feud;
  if (f && f.avenger in d && f.target in d && d[f.avenger] > d[f.target]) { room.addScore(f.avenger, FEUD_PTS); night.feudWon = { ...f }; }
  night.feud = null;
  const loserBeatenBy = night.beats[w][l];
  if (room.players.has(w) && room.players.has(l)) night.feud = { avenger: l, target: w, times: loserBeatenBy };
  // حكم الخاسر (إنسان بس، ومع ٣ لاعبين أو أكثر)
  const lp = room.players.get(l);
  if (lp && !lp.bot && room.players.size >= 3) startPenalty(room, l);
}

function startPenalty(room, loser) {
  const night = N(room);
  const pen = { n: ++night.pn, loser, opts: shuffle(PENALTIES).slice(0, 3), votes: {}, until: Date.now() + VOTE_MS, pick: null };
  for (const p of room.players.values()) if (p.bot && p.id !== loser) pen.votes[p.id] = crypto.randomInt(3);
  night.penalty = pen;
  clearTimeout(night.penTimer);
  night.penTimer = setTimeout(() => { if (night.penalty === pen && pen.pick == null) { decide(pen); room.update(); } }, VOTE_MS + 200);
  maybeDecide(room);
}
function decide(pen) {
  const c = [0, 0, 0];
  for (const v of Object.values(pen.votes)) c[v]++;
  const best = Math.max(...c);
  pen.pick = pick([0, 1, 2].filter((i) => c[i] === best));
}
function maybeDecide(room) {
  const pen = N(room).penalty;
  if (!pen || pen.pick != null) return;
  const voters = [...room.players.values()].filter((p) => p.id !== pen.loser);
  if (voters.every((p) => p.id in pen.votes)) decide(pen);
}

function action(room, p, a, isHost) {
  const night = N(room);
  if (a.type === 'pvote') {
    const pen = night.penalty;
    if (!pen || pen.pick != null) return 'التصويت خلص';
    if (pen.loser === p.id) return 'ما تختار حكمك بنفسك 😄';
    const i = Number(a.i);
    if (![0, 1, 2].includes(i)) return 'اختيار غلط';
    pen.votes[p.id] = i; maybeDecide(room); return;
  }
  if (a.type === 'pdone') {
    if (!isHost && night.penalty?.loser !== p.id) return 'بس صاحب الغرفة';
    night.penalty = null; return;
  }
  if (a.type === 'recap') {
    if (!isHost) return 'بس صاحب الغرفة يختم السهرة';
    night.recap = buildRecap(room); return;
  }
  return 'أمر غير معروف';
}

function topOf(o, min = 1) {
  let best = null;
  for (const [id, n] of Object.entries(o)) if (n >= min && (!best || n > best[1])) best = [id, n];
  return best;
}
function buildRecap(room) {
  const night = N(room), name = (id) => room.players.get(id)?.name || 'لاعب طلع';
  const titles = [];
  const king = [...room.players.values()].sort((a, b) => b.score - a.score)[0];
  if (king?.score > 0) titles.push({ e: '👑', t: 'ملك السهرة', who: king.name, why: `${king.score} نقطة` });
  const add = (o, e, t, why, min) => { const b = topOf(o, min); if (b && room.players.has(b[0])) titles.push({ e, t, who: name(b[0]), why: why(b[1]) }); };
  add(night.wins, '🐺', 'الذيب', (n) => `طلع الأول ${times(n)}`, 1);
  add(night.losses, '🎯', 'الضحية', (n) => `طلع الأخير ${times(n)}`, 1);
  add(night.chats, '🗣️', 'الثرثار', (n) => `${n} رسالة بالشات`, 3);
  add(night.reacts, '🎉', 'المتفاعل', (n) => `${n} تفاعل`, 3);
  let feud = null;
  for (const [w, o] of Object.entries(night.beats)) for (const [l, n] of Object.entries(o)) if (n >= 2 && (!feud || n > feud.n)) feud = { w, l, n };
  if (feud) titles.push({ e: '⚔️', t: 'أكبر ثار', who: `${name(feud.w)} ضد ${name(feud.l)}`, why: `غلبه ${times(feud.n)}` });
  const missions = Object.entries(night.missions).filter(([id]) => room.players.has(id))
    .map(([id, m]) => ({ who: name(id), text: missionText(room, m), done: !!m.done }));
  return { n: Date.now(), games: night.games, titles, missions };
}

function view(room, me) {
  const night = N(room), m = night.missions[me.id];
  const pen = night.penalty;
  let penalty = null;
  if (pen && room.players.has(pen.loser)) {
    const counts = [0, 0, 0];
    for (const v of Object.values(pen.votes)) counts[v]++;
    penalty = { n: pen.n, loser: pen.loser, opts: pen.opts, counts, mine: pen.votes[me.id] ?? null, pick: pen.pick, left: Math.max(0, Math.ceil((pen.until - Date.now()) / 1000)) };
  }
  return {
    mission: m ? { text: missionText(room, m), have: m.have || 0, need: m.need, done: !!m.done } : null,
    feud: night.feud && room.players.has(night.feud.avenger) && room.players.has(night.feud.target) ? night.feud : null,
    feudWon: night.feudWon,
    penalty,
    recap: night.recap,
  };
}

module.exports = { reset, onChat, onReact, onGameStart, onGameStop, action, view, MISSION_PTS, FEUD_PTS };
