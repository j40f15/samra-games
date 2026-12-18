// بلّفها — اكتب إجابة كذب تقنع فيها الباقين، ودوّر على الصح
const { shuffle, present, norm } = require('./util');

const ROUNDS = 6;
const Q = [
  ['عدد قلوب الأخطبوط هو ___', '3'],
  ['لون دم الأخطبوط ___', 'أزرق'],
  ['الطعام اللي لقوه صالح للأكل في مقابر الفراعنة بعد آلاف السنين هو ___', 'العسل'],
  ['عدد عيون النحلة ___', '5'],
  ['الحيوان اللي بصمات أصابعه تشبه بصمات الإنسان هو ___', 'الكوالا'],
  ['الفاكهة اللي بذورها على قشرتها من برّا هي ___', 'الفراولة'],
  ['الطائر الوحيد اللي يقدر يطير لورا هو ___', 'الطائر الطنان'],
  ['أصغر عظمة في جسم الإنسان موجودة في ___', 'الأذن'],
  ['عاصمة أستراليا هي ___', 'كانبرا'],
  ['اليوم على كوكب الزهرة أطول من ___ حقته', 'السنة'],
  ['الكوكب اللي يدور وهو نايم على جنبه هو ___', 'أورانوس'],
  ['الدولة اللي فيها أكثر عدد بحيرات في العالم هي ___', 'كندا'],
  ['الحيوان اللي عنده أكبر عيون في عالم الحيوان هو ___', 'الحبار العملاق'],
  ['عدد الدقائق في اليوم الكامل ___', '1440'],
  ['أكبر صحراء حارة في العالم هي ___', 'الصحراء الكبرى'],
  ['الحيوان اللي ينام وهو واقف هو ___', 'الحصان'],
  ['عدد أرجل الحشرة ___', '6'],
  ['المعدن الوحيد السائل في حرارة الغرفة هو ___', 'الزئبق'],
  ['عدد أسنان الإنسان البالغ عادةً ___', '32'],
  ['أكبر عضو في جسم الإنسان هو ___', 'الجلد'],
  ['الحيوان اللي يشرب بأنفه هو ___', 'الفيل'],
  ['البلد اللي اخترع لعبة الشطرنج حسب أغلب المؤرخين هو ___', 'الهند'],
];

function startRound(s) {
  const [q, truth] = s.qs[s.i];
  Object.assign(s, { q, truth, phase: 'write', fakes: {}, options: [], votes: {}, gained: {} });
}

function buildOptions(room, s) {
  const opts = [{ text: s.truth, truth: true, owners: [] }];
  for (const [id, text] of Object.entries(s.fakes)) {
    if (!room.players.has(id)) continue;
    const same = opts.find((o) => norm(o.text) === norm(text));
    if (same) same.owners.push(id); else opts.push({ text, truth: false, owners: [id] });
  }
  s.options = shuffle(opts);
  s.phase = 'vote';
}

function score(room, s) {
  s.phase = 'reveal';
  const add = (id, n) => { s.gained[id] = (s.gained[id] || 0) + n; s.pts[id] = (s.pts[id] || 0) + n; };
  for (const [id, i] of Object.entries(s.votes)) {
    const o = s.options[i];
    if (o.truth) add(id, 2);
    else o.owners.forEach((owner) => add(owner, 1));
  }
}

function advance(room, s) {
  const ids = present(room, s.players);
  if (s.phase === 'write' && ids.every((id) => s.fakes[id])) buildOptions(room, s);
  if (s.phase === 'vote' && ids.every((id) => s.votes[id] !== undefined)) score(room, s);
}

module.exports = {
  name: 'بلّفها', emoji: '🤥', min: 3, max: 12,
  desc: 'اكتب كذبة مقنعة ودوّر على الحقيقة بين أكاذيب أصحابك',
  rules: [
    'يطلع سؤال فيه فراغ عن معلومة غريبة وحقيقية.',
    'كل واحد يكتب سرًّا إجابة كذب تبان مقنعة، عشان يصدّقها الباقين.',
    'بعدها تطلع كل الإجابات (الكذب + الصح) مخلوطة، وكل واحد يختار اللي يظنها الصح. ما تقدر تختار كذبتك.',
    'إذا لقيت الإجابة الصحيحة: +2 نقطة. وكل شخص ينخدع بكذبتك: +1 نقطة لك.',
    'إذا كتبت الإجابة الصحيحة بالغلط، اللعبة ترفضها وتطلب منك كذبة ثانية.',
    'محد يعرف مين كتب إيش إلا بعد التصويت.',
    'بعد 6 جولات: الأول يكسب 3 نقاط عامة، الثاني 2، الثالث 1.',
  ],
  start(room) {
    const s = { players: [...room.players.keys()], qs: shuffle([...Q]).slice(0, ROUNDS), i: 0, pts: {} };
    startRound(s);
    return s;
  },
  action(room, s, p, a, isHost) {
    const inGame = s.players.includes(p.id);
    switch (a.type) {
      case 'write': {
        if (s.phase !== 'write' || !inGame) return 'ما تقدر تكتب الحين';
        const text = String(a.text || '').replace(/\s+/g, ' ').trim().slice(0, 40);
        if (!text) return 'اكتب إجابة';
        if (norm(text) === norm(s.truth)) return 'كتبت الإجابة الصحيحة 😅 اكتب كذبة ثانية';
        s.fakes[p.id] = text;
        advance(room, s);
        return;
      }
      case 'vote': {
        if (s.phase !== 'vote' || !inGame) return 'ما تقدر تصوّت الحين';
        if (s.votes[p.id] !== undefined) return 'صوّتت خلاص';
        const o = s.options[a.index];
        if (!o) return 'اختيار غير صالح';
        if (o.owners.includes(p.id)) return 'هذي كذبتك! اختر غيرها';
        s.votes[p.id] = a.index;
        advance(room, s);
        return;
      }
      case 'next': {
        if (!isHost) return 'بس صاحب الغرفة';
        if (s.phase !== 'reveal') return 'استنى';
        if (++s.i < s.qs.length) return startRound(s);
        s.phase = 'end';
        present(room, s.players).sort((x, y) => (s.pts[y] || 0) - (s.pts[x] || 0))
          .slice(0, 3).forEach((id, i) => (s.pts[id] || 0) > 0 && room.addScore(id, 3 - i));
        return;
      }
      case 'again':
        if (!isHost) return 'بس صاحب الغرفة';
        Object.assign(s, module.exports.start(room));
        return;
      default: return 'أمر غير معروف';
    }
  },
  view(room, s, p) {
    const v = {
      phase: s.phase, n: s.i + 1, total: s.qs.length, q: s.q, inGame: s.players.includes(p.id),
      players: present(room, s.players), pts: s.pts,
      wrote: Object.keys(s.fakes), myFake: s.fakes[p.id] || null,
      voted: Object.keys(s.votes), myVote: s.votes[p.id] ?? null,
    };
    if (s.phase === 'vote') v.options = s.options.map((o) => ({ text: o.text, mine: o.owners.includes(p.id) }));
    if (s.phase === 'reveal' || s.phase === 'end') {
      v.truth = s.truth; v.gained = s.gained;
      v.options = s.options.map((o, i) => ({ ...o, voters: Object.keys(s.votes).filter((id) => s.votes[id] === i) }));
    }
    return v;
  },
  onLeave(room, s) { advance(room, s); },
};
module.exports.Q = Q;
