// مسابقة السرعة — أسئلة ثقافة عامة، الأسرع يكسب أكثر
const { shuffle, present } = require('./util');

const QUESTION_TIME = 20000;
const ROUNDS = 10;
const Q = [
  ['ما عاصمة اليابان؟', ['طوكيو', 'بكين', 'سيول', 'أوساكا']],
  ['كم عدد أيام السنة الكبيسة؟', ['366', '365', '364', '360']],
  ['أكبر كوكب في المجموعة الشمسية؟', ['المشتري', 'زحل', 'الأرض', 'نبتون']],
  ['أطول نهر في العالم حسب أغلب المصادر؟', ['النيل', 'الأمازون', 'الفرات', 'المسيسيبي']],
  ['كم عدد أرجل العنكبوت؟', ['8', '6', '10', '12']],
  ['ما الغاز الذي تمتصه النباتات من الجو؟', ['ثاني أكسيد الكربون', 'الأكسجين', 'النيتروجين', 'الهيليوم']],
  ['في أي قارة تقع مصر؟', ['أفريقيا', 'آسيا', 'أوروبا', 'أستراليا']],
  ['كم عدد لاعبي فريق كرة القدم داخل الملعب؟', ['11', '10', '9', '12']],
  ['أسرع حيوان بري؟', ['الفهد', 'الأسد', 'الحصان', 'الغزال']],
  ['ما أكبر محيط في العالم؟', ['الهادئ', 'الأطلسي', 'الهندي', 'المتجمد الشمالي']],
  ['كم ساعة في يومين؟', ['48', '24', '36', '72']],
  ['ما عاصمة أستراليا؟', ['كانبرا', 'سيدني', 'ملبورن', 'بيرث']],
  ['ما الكوكب الملقّب بالكوكب الأحمر؟', ['المريخ', 'الزهرة', 'عطارد', 'زحل']],
  ['كم عدد ألوان قوس قزح؟', ['7', '5', '6', '8']],
  ['ما أصغر قارة في العالم؟', ['أستراليا', 'أوروبا', 'أنتاركتيكا', 'أمريكا الجنوبية']],
  ['ما المعدن السائل في درجة حرارة الغرفة؟', ['الزئبق', 'الحديد', 'النحاس', 'الألمنيوم']],
  ['كم عدد أضلاع المسدس؟', ['6', '5', '7', '8']],
  ['أي حيوان يُلقّب بسفينة الصحراء؟', ['الجمل', 'الحصان', 'الفيل', 'الحمار']],
  ['ما أعلى جبل في العالم؟', ['إيفرست', 'كليمنجارو', 'الألب', 'K2']],
  ['كم عدد قارات العالم؟', ['7', '5', '6', '8']],
  ['ما عاصمة فرنسا؟', ['باريس', 'ليون', 'روما', 'مدريد']],
  ['ما ناتج 7 × 8؟', ['56', '54', '64', '48']],
  ['ما العضو الذي يضخ الدم في الجسم؟', ['القلب', 'الرئة', 'الكبد', 'الكلية']],
  ['كم عدد الدقائق في الساعة؟', ['60', '100', '50', '30']],
  ['أي كوكب هو الأقرب إلى الشمس؟', ['عطارد', 'الزهرة', 'الأرض', 'المريخ']],
  ['ما عملة اليابان؟', ['الين', 'اليوان', 'الوون', 'الروبية']],
  ['كم عدد أسنان الإنسان البالغ عادةً؟', ['32', '28', '30', '36']],
  ['ما الحيوان الذي يُعدّ أكبر الثدييات؟', ['الحوت الأزرق', 'الفيل', 'الزرافة', 'القرش الحوتي']],
  ['ما لغة البرازيل الرسمية؟', ['البرتغالية', 'الإسبانية', 'الإنجليزية', 'الفرنسية']],
  ['كم درجة غليان الماء عند سطح البحر (مئوية)؟', ['100', '90', '80', '120']],
  ['ما أكبر دولة في العالم مساحةً؟', ['روسيا', 'كندا', 'الصين', 'أمريكا']],
  ['ما عاصمة كندا؟', ['أوتاوا', 'تورونتو', 'فانكوفر', 'مونتريال']],
  ['كم عدد عظام جسم الإنسان البالغ؟', ['206', '186', '226', '300']],
  ['ما الاسم العربي لكلمة «كمبيوتر»؟', ['حاسوب', 'هاتف', 'مذياع', 'تلفاز']],
  ['ما ناتج 144 ÷ 12؟', ['12', '14', '10', '16']],
  ['أي حيوان يستطيع تغيير لونه للتخفي؟', ['الحرباء', 'الضفدع', 'السلحفاة', 'الأرنب']],
];

function startQuestion(room, s) {
  const [q, opts] = s.qs[s.i];
  const order = shuffle([0, 1, 2, 3]);
  s.cur = { q, options: order.map((k) => opts[k]), answer: order.indexOf(0) };
  s.answers = {}; s.phase = 'q'; s.startAt = Date.now(); s.deadline = s.startAt + QUESTION_TIME;
  clearTimeout(s.timer);
  s.timer = setTimeout(() => { reveal(room, s); room.update(); }, QUESTION_TIME);
}

function reveal(room, s) {
  if (s.phase !== 'q') return;
  clearTimeout(s.timer);
  s.phase = 'reveal'; s.gained = {};
  for (const [id, a] of Object.entries(s.answers)) {
    if (a.c !== s.cur.answer) continue;
    const pts = 500 + Math.round(500 * Math.max(0, s.deadline - a.t) / QUESTION_TIME);
    s.gained[id] = pts; s.pts[id] = (s.pts[id] || 0) + pts;
  }
}

function finish(room, s) {
  s.phase = 'end';
  const rank = present(room, s.players).sort((a, b) => (s.pts[b] || 0) - (s.pts[a] || 0));
  rank.slice(0, 3).forEach((id, i) => (s.pts[id] || 0) > 0 && room.addScore(id, 3 - i));
}

module.exports = {
  name: 'مسابقة السرعة', emoji: '⚡', min: 2, max: 20,
  desc: '10 أسئلة ثقافة عامة — جاوب صح وبسرعة',
  rules: [
    'يطلع سؤال على كل الجوالات مع 4 خيارات، وعندك 20 ثانية.',
    'جاوب مرة وحدة بس — ما تقدر تغيّر إجابتك.',
    'الإجابة الصحيحة تعطيك 500 نقطة + لين 500 إضافية حسب سرعتك.',
    'الإجابة الصحيحة ما توصل لأي جوال إلا بعد ما ينتهي الوقت، فمستحيل أحد يعرفها قبل.',
    'بعد 10 أسئلة: الأول يكسب 3 نقاط عامة، الثاني 2، الثالث 1.',
  ],
  start(room, s = {}) {
    Object.assign(s, { players: [...room.players.keys()], qs: shuffle([...Q]).slice(0, ROUNDS), i: 0, pts: {} });
    startQuestion(room, s);
    return s;
  },
  action(room, s, p, a, isHost) {
    switch (a.type) {
      case 'answer': {
        if (s.phase !== 'q' || !s.players.includes(p.id)) return 'ما تقدر تجاوب الحين';
        if (s.answers[p.id]) return 'جاوبت خلاص';
        const c = Number(a.choice);
        if (![0, 1, 2, 3].includes(c)) return 'اختيار غير صالح';
        s.answers[p.id] = { c, t: Date.now() };
        if (present(room, s.players).every((id) => s.answers[id])) reveal(room, s);
        return;
      }
      case 'next':
        if (!isHost) return 'بس صاحب الغرفة';
        if (s.phase !== 'reveal') return 'استنى';
        if (++s.i >= s.qs.length) finish(room, s); else startQuestion(room, s);
        return;
      case 'again':
        if (!isHost) return 'بس صاحب الغرفة';
        clearTimeout(s.timer);
        module.exports.start(room, s); // نفس الكائن عشان المؤقت يشتغل عليه
        return;
      default: return 'أمر غير معروف';
    }
  },
  view(room, s, p) {
    const v = {
      phase: s.phase, n: s.i + 1, total: s.qs.length, inGame: s.players.includes(p.id),
      q: s.cur.q, options: s.cur.options, myAnswer: s.answers[p.id] ? s.answers[p.id].c : null,
      answered: Object.keys(s.answers).length, count: present(room, s.players).length,
      remainMs: Math.max(0, s.deadline - Date.now()),
      pts: s.pts,
    };
    if (s.phase !== 'q') Object.assign(v, { answer: s.cur.answer, gained: s.gained, picks: Object.fromEntries(Object.entries(s.answers).map(([k, x]) => [k, x.c])) });
    return v;
  },
  onLeave(room, s) { if (s.phase === 'q' && present(room, s.players).every((id) => s.answers[id])) reveal(room, s); },
  stop(s) { clearTimeout(s.timer); },
};
module.exports.Q = Q;
