// لو خيّروك — اختار، وتوقّع وش يختار أغلب الربع
const { shuffle, present } = require('./util');

const Q = [
  ['تعيش بدون جوال سنة', 'تعيش بدون قهوة سنة'], ['تسافر للمستقبل', 'ترجع للماضي'], ['تاكل كبسة كل يوم', 'ما تاكلها أبد'],
  ['تكون أذكى واحد بالعالم', 'تكون أغنى واحد بالعالم'], ['تطير', 'تختفي'], ['تسكن بالبر', 'تسكن على البحر'],
  ['تصحى الفجر كل يوم', 'تسهر لين الفجر كل يوم'], ['تتكلم كل اللغات', 'تكلم الحيوانات'], ['صيف طول السنة', 'شتا طول السنة'],
  ['تشتغل من البيت للأبد', 'تشتغل بمكتب فخم'], ['يكون عندك سواق خاص', 'يكون عندك طباخ خاص'], ['تقرا أفكار الناس', 'تعرف المستقبل'],
  ['تفوز بكأس العالم مع المنتخب', 'تفوز بمليون ريال'], ['تشوف كل مباراة بالملعب', 'تحضر كل حفلة بموسم الرياض'], ['تنسى كل اللي تعرفه', 'ما تقدر تتعلم شي جديد'],
  ['ما تاكل حلا للأبد', 'ما تاكل مقليات للأبد'], ['تعيش 200 سنة', 'تعيش حياة قصيرة بس كلها وناسة'], ['يكون صوتك حلو بالغناء', 'تكون أقوى واحد بالرياضة'],
  ['تقعد أسبوع بدون نت', 'تقعد أسبوع بدون نوم مريح'], ['تكون مشهور', 'تكون غني بس محد يعرفك'], ['كشتة بالبر', 'رحلة بأوروبا'],
  ['تعرف متى بتموت', 'تعرف كيف بتموت'], ['تطبخ لكل الربع كل جمعة', 'تغسل الصحون كل جمعة'], ['ترجع طالب ثانوي', 'تتقاعد الحين'],
  ['شاي', 'قهوة'], ['تسافر لحالك', 'تسافر مع 10 من ربعك'], ['تصير بطل أنمي', 'تصير بطل فيلم أكشن'], ['جمل', 'حصان'],
];
const ROUNDS = 8;

function newQ(s) { Object.assign(s, { q: s.qs[s.i], picks: {}, phase: 'pick', gained: {} }); }

function reveal(room, s) {
  if (s.phase !== 'pick') return;
  s.phase = 'reveal';
  const n = [0, 0];
  for (const x of Object.values(s.picks)) n[x.me]++;
  s.n = n;
  s.major = n[0] === n[1] ? null : n[0] > n[1] ? 0 : 1;
  if (s.major === null) return; // تعادل: ما أحد ياخذ
  for (const [id, x] of Object.entries(s.picks)) if (x.guess === s.major) { s.gained[id] = 1; s.pts[id] = (s.pts[id] || 0) + 1; room.addScore(id, 1); }
}

module.exports = {
  name: 'لو خيّروك', emoji: '⚖️', min: 3, max: 20,
  desc: 'اختر، وتوقّع وش بيختار أغلب الربع',
  rules: [
    'يطلع لكم سؤال «لو خيّروك» بخيارين.',
    'كل واحد يختار سرًّا وش يفضّل هو.',
    'وبعدها يتوقّع: وش بيختار أغلب الربع؟',
    'لما يجاوب الكل تنكشف الأصوات وكل واحد وش اختار — ويبدأ النقاش 😄',
    'اللي توقّع اختيار الأغلبية صح ياخذ نقطة. وإذا تعادلوا ما أحد ياخذ.',
    `اللعبة ${ROUNDS} أسئلة.`,
  ],
  start(room, s = {}) {
    Object.assign(s, { players: [...room.players.keys()], qs: shuffle(Q.map((x) => shuffle([...x]))).slice(0, ROUNDS), i: 0, pts: {} });
    newQ(s);
    return s;
  },
  action(room, s, p, a, isHost) {
    switch (a.type) {
      case 'pick': {
        if (s.phase !== 'pick' || !s.players.includes(p.id)) return 'ما تقدر تختار الحين';
        const me = Number(a.me), guess = Number(a.guess);
        if (![0, 1].includes(me) || ![0, 1].includes(guess)) return 'اختيار غير صالح';
        s.picks[p.id] = { me, guess };
        if (present(room, s.players).every((id) => s.picks[id])) reveal(room, s);
        return;
      }
      case 'reveal':
        if (!isHost) return 'بس صاحب الغرفة';
        if (!Object.keys(s.picks).length) return 'محد جاوب للحين';
        reveal(room, s); return;
      case 'next':
        if (!isHost) return 'بس صاحب الغرفة';
        if (s.phase !== 'reveal') return 'استنى الكل يجاوب';
        if (++s.i >= s.qs.length) s.phase = 'end'; else newQ(s);
        return;
      case 'again':
        if (!isHost) return 'بس صاحب الغرفة';
        module.exports.start(room, s); return;
      default: return 'أمر غير معروف';
    }
  },
  view(room, s, p) {
    const v = {
      phase: s.phase, n: s.i + 1, total: s.qs.length, q: s.q, inGame: s.players.includes(p.id),
      mine: s.picks[p.id] || null, answered: Object.keys(s.picks).length, count: present(room, s.players).length, pts: s.pts,
    };
    if (s.phase !== 'pick') Object.assign(v, { n2: s.n, major: s.major, gained: s.gained, who: Object.fromEntries(Object.entries(s.picks).map(([k, x]) => [k, x.me])) });
    return v;
  },
  onLeave(room, s) {
    if (s.phase === 'pick' && Object.keys(s.picks).length && present(room, s.players).every((id) => s.picks[id])) reveal(room, s);
  },
};
