// المحكمة — متهم بتهمة سخيفة، أدوار وأدلة سرية، والمحلّفين يحكمون
const { shuffle, pick, present, later, award } = require('./util');

const CRIMES = [
  'أكل آخر حبة سمبوسة بدون ما يستأذن', 'نام وقت المكالمة المهمة', 'ردّ على رسالة القروب بعد أسبوع', 'لبس ثوب أخوه الجديد قبله',
  'قال «جاي بالطريق» وهو ما طلع من البيت', 'خلّص شحن جوال غيره', 'حط ملح بدل السكر بالشاي', 'خبّى الريموت ثلاث أيام',
  'أخذ أحسن مكان بالمجلس وما قام', 'نسي الثلج بالكشتة', 'طلب أكل ولا قسم على أحد', 'حرق الكبسة وقال «كذا طعمها»',
  'صوّر الربع وهم نايمين ونشرها', 'طلع من القروب فجأة بدون سبب', 'رجّع سيارة صاحبه بدون بنزين', 'حرق نهاية المسلسل للكل',
  'تأخر ساعتين على العزيمة', 'اختفى وقت دفع الحساب', 'سرق فكرة الرحلة ونسبها لنفسه', 'شغّل شيلة بصوت عالي الساعة ٤ الفجر',
];
const EVIDENCE = [
  'شاهد شافه الساعة ٣ الفجر قريب من مكان الجريمة', 'بصمة واضحة على الصحن', 'سناب منشور بنفس الوقت من حسابه', 'ريحة هيل قوية على ثوبه',
  'كاميرا البقالة صورته', 'رسالة محذوفة بالقروب', 'مخالفة موقف باسمه بنفس الشارع', 'كيس فاضي لقيناه بسيارته',
  'وصل متأخر وعرقان ومرتبك', 'قال «ما سويت شي» قبل لا أحد يسأله', 'جواله كان على وضع الطيران بالضبط وقتها', 'فيه شاهد سمع ضحكته',
];
const ALIBI = [
  'كنت نايم — والدليل الشخير مسجّل', 'جوالي كان مطفي من الصبح', 'كنت عند الوالدة وتقدر تسألها', 'عندي توأم محد يعرف عنه',
  'سيارتي خربانة من أسبوع', 'أنا أصلاً ما أحب هالشي', 'كنت بالنادي أتمرن', 'القطو هو اللي سواها',
  'كنت أساعد واحد كبير بالسن يقطع الشارع', 'كنت بالدوام وعندي بصمة الحضور', 'كنت أصوّر سنابات بمكان ثاني', 'أحد قلّد صوتي وشكلي',
];
const TESTIMONY = [
  'شفته لابس نظارة شمسية بالليل', 'سمعته يقول «محد بيدري»', 'كان ماسك كيس أسود', 'شفته يركض وهو يضحك',
  'كان معه واحد ما أعرفه', 'شميت ريحة عود قوية', 'كان يتلفت يمين ويسار', 'سمعت صوت باب ينقفل بقوة',
  'كان لابس شماغ أحمر', 'شفت سيارته واقفة غلط', 'كان يكلم أحد ويقول «تم»', 'شفته يمسح يده بثوبه',
];
const TRIAL_MS = 150e3;

function newCase(room, s) {
  const live = present(room, s.players);
  const def = s.order.find((id, i) => i >= s.turn && live.includes(id));
  if (!def || s.n >= s.total) { s.phase = 'end'; return; }
  s.turn = s.order.indexOf(def) + 1;
  s.n++;
  const rest = shuffle(live.filter((id) => id !== def));
  const nWit = live.length >= 7 ? 2 : 1;
  const wits = rest.slice(1, 1 + nWit);
  Object.assign(s, {
    phase: 'trial', crime: pick(CRIMES), def, pros: rest[0], wits, jury: rest.slice(1 + nWit),
    cards: {
      [def]: shuffle([...ALIBI]).slice(0, 2),
      [rest[0]]: shuffle([...EVIDENCE]).slice(0, 2),
    },
    side: {}, votes: {}, result: null,
  });
  const tes = shuffle([...TESTIMONY]);
  wits.forEach((w, i) => { s.side[w] = pick(['guilty', 'innocent']); s.cards[w] = [tes[i]]; });
  later(room, s, TRIAL_MS, () => toVerdict(s));
}
function toVerdict(s) { if (s.phase === 'trial') { s.phase = 'verdict'; clearTimeout(s.timer); } }
function close(room, s) {
  if (s.phase !== 'verdict') return;
  const g = Object.values(s.votes).filter((v) => v === 'guilty').length;
  const i = Object.values(s.votes).length - g;
  const guilty = g > i; // التعادل لصالح المتهم
  const win = guilty ? 'guilty' : 'innocent';
  s.gains = {};
  const add = (id, n) => { s.gains[id] = (s.gains[id] || 0) + n; award(room, s, id, n); };
  add(guilty ? s.pros : s.def, 2);
  for (const w of s.wits) if (s.side[w] === win) add(w, 2);
  for (const [id, v] of Object.entries(s.votes)) if (v === win) add(id, 1);
  s.result = { guilty, g, i };
  s.phase = 'result';
}

module.exports = {
  name: 'المحكمة', emoji: '⚖️', min: 4, max: 12,
  desc: 'واحد متهم بتهمة سخيفة، والكل له دور وأدلة سرية',
  rules: [
    'كل جولة فيه متهم بتهمة سخيفة، مثل: «أكل آخر حبة سمبوسة».',
    'الأدوار تطلع بالجوال: 🧑‍⚖️ المدعي العام معه أدلة سرية، 🙋 المتهم معه أعذار، 👁️ الشاهد معه شهادة وجهة سرية: يا يساعد المتهم يا يورّطه — بس محد يدري!',
    'الباقين محلّفين. المحاكمة بالكلام بينكم: المدعي يتهم، المتهم يدافع، والشاهد يشهد بأسلوبه.',
    'بعدها المحلّفين يصوتون: مذنب أو بريء (التعادل لصالح المتهم).',
    'النقاط: الطرف الفايز (المدعي أو المتهم) +٢، الشاهد +٢ إذا فازت جهته السرية، والمحلّف +١ إذا صوّت مع الحكم.',
    'كل واحد يصير متهم مرة، لين خمس قضايا.',
  ],
  start(room, s = {}) {
    clearTimeout(s.timer);
    const players = [...room.players.keys()];
    Object.assign(s, { players, order: shuffle([...players]), turn: 0, n: 0, total: Math.min(players.length, 5), pts: {} });
    newCase(room, s);
    return s;
  },
  action(room, s, p, a, isHost) {
    switch (a.type) {
      case 'verdict':
        if (!isHost && p.id !== s.pros && p.id !== s.def) return 'بس صاحب الغرفة أو أطراف القضية';
        toVerdict(s); return;
      case 'vote':
        if (s.phase !== 'verdict' || !s.jury.includes(p.id)) return 'بس المحلّفين يصوتون الحين';
        if (!['guilty', 'innocent'].includes(a.v)) return 'اختيار غير صالح';
        s.votes[p.id] = a.v;
        if (present(room, s.jury).every((id) => s.votes[id])) close(room, s);
        return;
      case 'close':
        if (!isHost) return 'بس صاحب الغرفة';
        close(room, s); return;
      case 'next':
        if (!isHost) return 'بس صاحب الغرفة';
        if (s.phase !== 'result') return 'خلّصوا القضية أول';
        newCase(room, s); return;
      case 'again':
        if (!isHost) return 'بس صاحب الغرفة';
        module.exports.start(room, s); return;
    }
    return 'حركة غير معروفة';
  },
  view(room, s, { id: me }) {
    const v = { phase: s.phase, n: s.n, total: s.total, pts: s.pts, inGame: s.players.includes(me) };
    if (s.phase === 'end') return v;
    Object.assign(v, {
      crime: s.crime, def: s.def, pros: s.pros, wits: s.wits, jury: s.jury,
      cards: s.cards[me] || null, mySide: s.side[me] || null,
      remainMs: s.phase === 'trial' ? Math.max(0, s.deadline - Date.now()) : 0,
      voted: Object.keys(s.votes).length, myVote: s.votes[me] || null,
    });
    if (s.phase === 'result') Object.assign(v, { result: s.result, side: s.side, votes: s.votes, gains: s.gains });
    return v;
  },
  stop(s) { clearTimeout(s.timer); },
  onLeave(room, s, id) {
    if (s.phase === 'verdict' && s.jury.includes(id)) {
      delete s.votes[id];
      const rest = present(room, s.jury).filter((x) => x !== id);
      if (rest.length && rest.every((x) => s.votes[x])) close(room, s);
    }
  },
};
