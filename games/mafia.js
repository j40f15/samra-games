// المافيا — ليل ونهار، أدوار سرية، وتصويت
const { shuffle, pick, present, plurality } = require('./util');

const ROLE = {
  mafia: { name: 'مافيا', emoji: '🔪', night: 'اختر ضحية الليلة' },
  doctor: { name: 'الطبيب', emoji: '💉', night: 'اختر شخص تحميه الليلة (تقدر تحمي نفسك)' },
  detective: { name: 'المحقق', emoji: '🔍', night: 'اختر شخص تحقق فيه' },
  citizen: { name: 'مواطن', emoji: '🙂', night: 'اختر شخص تشك فيه' },
};

function deal(room, s) {
  const ids = shuffle([...room.players.keys()]);
  const n = ids.length;
  const roles = Array(Math.max(1, Math.floor(n / 4))).fill('mafia');
  roles.push('doctor');
  if (n >= 5) roles.push('detective');
  while (roles.length < n) roles.push('citizen');
  Object.assign(s, {
    players: ids, roles: Object.fromEntries(ids.map((id, i) => [id, roles[i]])),
    alive: Object.fromEntries(ids.map((id) => [id, true])),
    phase: 'night', round: 1, acts: {}, votes: {}, checks: {}, log: ['🌙 الليلة الأولى بدأت'], winner: null, news: null,
  });
}

const living = (room, s) => present(room, s.players).filter((id) => s.alive[id]);
const nm = (room, id) => room.players.get(id)?.name || 'لاعب طلع';

function checkWin(room, s) {
  const alive = living(room, s);
  const m = alive.filter((id) => s.roles[id] === 'mafia').length;
  if (m === 0) s.winner = 'town';
  else if (m >= alive.length - m) s.winner = 'mafia';
  if (!s.winner) return false;
  s.phase = 'end';
  s.log.push(s.winner === 'town' ? '🎉 فاز أهل البلد!' : '🔪 فازت المافيا!');
  for (const id of s.players) if ((s.roles[id] === 'mafia') === (s.winner === 'mafia')) room.addScore(id, 2);
  return true;
}

function endNight(room, s) {
  const mVotes = Object.fromEntries(Object.entries(s.acts).filter(([id]) => s.roles[id] === 'mafia'));
  let { top: victim, count } = plurality(mVotes);
  if (!victim && Object.keys(count).length) {
    const max = Math.max(...Object.values(count));
    victim = pick(Object.keys(count).filter((k) => count[k] === max));
  }
  const doc = living(room, s).find((id) => s.roles[id] === 'doctor');
  const saved = victim && doc && s.acts[doc] === victim;
  if (victim && !saved) {
    s.alive[victim] = false;
    s.news = `☠️ قتلت المافيا ${nm(room, victim)} الليلة`;
  } else s.news = victim ? '💉 المافيا حاولت تقتل أحد… بس الطبيب أنقذه!' : '😌 الليلة مرّت بسلام';
  s.log.push(s.news);
  s.acts = {};
  if (checkWin(room, s)) return;
  s.phase = 'day'; s.votes = {};
}

function endDay(room, s) {
  const real = Object.fromEntries(Object.entries(s.votes).filter(([, t]) => t !== 'skip'));
  const { top } = plurality(s.votes);
  if (top && top !== 'skip' && Object.keys(real).length) {
    s.alive[top] = false;
    s.log.push(`⚖️ البلد طردت ${nm(room, top)} — وكان ${ROLE[s.roles[top]].name} ${ROLE[s.roles[top]].emoji}`);
  } else s.log.push('⚖️ ما اتفقتوا على أحد، محد انطرد');
  s.votes = {};
  if (checkWin(room, s)) return;
  s.round++; s.phase = 'night'; s.news = null;
  s.log.push(`🌙 الليلة ${s.round}`);
}

function advance(room, s) {
  const alive = living(room, s);
  if (s.phase === 'night' && alive.every((id) => s.acts[id])) endNight(room, s);
  else if (s.phase === 'day' && alive.every((id) => s.votes[id])) endDay(room, s);
}

module.exports = {
  name: 'المافيا', emoji: '🔪', min: 4, max: 20,
  desc: 'أدوار سرية: مافيا، طبيب، محقق ومواطنين',
  rules: [
    'كل لاعب يطلع له دور سري على جواله: 🔪 مافيا، 💉 طبيب، 🔍 محقق، أو 🙂 مواطن. (مافيا وحدة لكل 4 لاعبين)',
    'المافيا يعرفون بعض، والباقين ما يعرفون أحد.',
    '🌙 بالليل: الكل يمسك جواله ويختار شخص — المافيا تختار ضحية، الطبيب يحمي أحد، المحقق يكشف هل الشخص مافيا ولا لا، والمواطن يختار عشوائي (للتمويه عشان محد يعرف مين يسوي إيش).',
    '☀️ بالنهار: ينعلن مين مات، وتتناقشون بصوت عالي مين المافيا.',
    'بعدها كل واحد يصوّت سرًّا على جواله يطرد مين (أو «تخطي»). الأكثر أصوات ينطرد ويبان دوره. التعادل = محد ينطرد.',
    'الميت ما يتكلم ولا يصوّت.',
    'أهل البلد يفوزون إذا طردوا كل المافيا، والمافيا تفوز إذا صار عددهم يساوي الباقين. الفريق الفايز يكسب نقطتين لكل لاعب.',
  ],
  start(room) { const s = {}; deal(room, s); return s; },

  action(room, s, p, a, isHost) {
    const alive = living(room, s);
    const meAlive = alive.includes(p.id);
    const role = s.roles[p.id];
    switch (a.type) {
      case 'night': {
        if (s.phase !== 'night' || !meAlive) return 'ما تقدر الحين';
        if (s.acts[p.id]) return 'اخترت خلاص';
        const t = a.target;
        if (!alive.includes(t)) return 'اختيار غير صالح';
        if (role === 'mafia' && s.roles[t] === 'mafia') return 'ما تقدر تختار زميلك';
        if (role !== 'doctor' && t === p.id) return 'ما تقدر تختار نفسك';
        s.acts[p.id] = t;
        if (role === 'detective') s.checks[t] = s.roles[t] === 'mafia';
        advance(room, s);
        return;
      }
      case 'vote': {
        if (s.phase !== 'day' || !meAlive) return 'ما تقدر تصوّت';
        if (a.target !== 'skip' && (!alive.includes(a.target) || a.target === p.id)) return 'اختيار غير صالح';
        s.votes[p.id] = a.target;
        advance(room, s);
        return;
      }
      case 'again':
        if (!isHost) return 'بس صاحب الغرفة';
        deal(room, s); return;
      default: return 'أمر غير معروف';
    }
  },

  view(room, s, p) {
    const inGame = s.players.includes(p.id);
    const role = s.roles[p.id];
    const alive = living(room, s);
    const v = {
      phase: s.phase, round: s.round, inGame, alive, news: s.news, log: s.log.slice(-8), winner: s.winner,
      dead: present(room, s.players).filter((id) => !s.alive[id]),
      me: inGame ? { role, ...ROLE[role], alive: !!s.alive[p.id] } : null,
      done: s.phase === 'night' ? Object.keys(s.acts).length : Object.keys(s.votes).length,
      myChoice: s.phase === 'night' ? s.acts[p.id] || null : s.votes[p.id] || null,
    };
    if (role === 'mafia') v.mates = s.players.filter((id) => id !== p.id && s.roles[id] === 'mafia');
    if (role === 'detective') v.checks = s.checks;
    if (s.phase === 'end') v.roles = s.roles;
    return v;
  },
  onLeave(room, s) { if (s.phase !== 'end' && !checkWin(room, s)) advance(room, s); },
};
