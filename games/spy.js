// برّا السالفة — الكل يعرف الكلمة إلا واحد
const { shuffle, pick, present, plurality } = require('./util');

const CATS = {
  'أكلات': ['كبسة', 'مندي', 'شاورما', 'بيتزا', 'برجر', 'جريش', 'مطازيز', 'سمبوسة', 'فلافل', 'معكرونة', 'سوشي', 'مقلوبة', 'حنيني', 'كنافة', 'لقيمات'],
  'أماكن': ['مطار', 'مستشفى', 'مدرسة', 'ملعب', 'سينما', 'مطعم', 'شاطئ', 'سوق', 'صيدلية', 'مخيم', 'فندق', 'حديقة حيوانات', 'بنك', 'جيم', 'محطة بنزين'],
  'حيوانات': ['جمل', 'أسد', 'قطة', 'حصان', 'صقر', 'دلفين', 'تمساح', 'زرافة', 'بطريق', 'فيل', 'قرد', 'ثعلب', 'نسر', 'أرنب', 'غزال'],
  'مهن': ['طبيب', 'طيار', 'معلم', 'شرطي', 'طباخ', 'مهندس', 'نجار', 'حلاق', 'صحفي', 'محامي', 'رائد فضاء', 'مصور', 'إطفائي', 'مبرمج', 'خياط'],
  'أشياء بالبيت': ['ثلاجة', 'مكيف', 'غسالة', 'تلفزيون', 'كنب', 'مروحة', 'فرن', 'مرآة', 'سرير', 'دولاب', 'مكنسة', 'سجادة', 'ساعة حائط', 'دلة', 'مكواة'],
  'رياضات': ['كرة قدم', 'سباحة', 'بولينغ', 'تنس', 'ملاكمة', 'تزلج', 'كرة سلة', 'فروسية', 'غوص', 'رماية', 'جري', 'كاراتيه', 'بلياردو', 'جولف', 'دراجات'],
  'مواصلات': ['طيارة', 'قطار', 'سفينة', 'دباب', 'باص', 'تاكسي', 'مترو', 'غواصة', 'هليكوبتر', 'سيكل', 'شاحنة', 'إسعاف', 'قارب', 'تلفريك', 'منطاد'],
};

function newRound(room, s) {
  const players = shuffle([...room.players.keys()]);
  const cat = pick(Object.keys(CATS));
  const word = pick(CATS[cat]);
  Object.assign(s, {
    players, cat, word, spy: pick(players), phase: 'talk', votes: {}, guess: null, result: null,
    first: players[0], options: shuffle([word, ...shuffle(CATS[cat].filter((w) => w !== word)).slice(0, 7)]),
  });
}

function resolveVotes(room, s) {
  const { top, count } = plurality(s.votes);
  s.voteCount = count;
  if (top === s.spy) { s.phase = 'guess'; return; }
  s.phase = 'end';
  s.result = top ? 'wrong' : 'tie';
  room.addScore(s.spy, 2);
}

module.exports = {
  name: 'برّا السالفة', emoji: '🕵️', min: 3, max: 20,
  desc: 'الكل يعرف الكلمة إلا واحد… مين هو؟',
  rules: [
    'كل لاعب يشوف على جواله الكلمة السرية، إلا لاعب واحد يطلع له «أنت برّا السالفة» ويشوف التصنيف بس.',
    'خلّ جوالك مخفي! ولا تقول الكلمة بصوت عالي.',
    'تبادلوا الأسئلة بالدور: كل واحد يسأل اللي بعده سؤال عن الكلمة بدون ما يفضحها.',
    'اللي برّا السالفة يحاول يجاوب بذكاء عشان ما ينكشف، ويحاول يعرف الكلمة من أسئلتكم.',
    'لما يضغط صاحب الغرفة «ابدأ التصويت» كل واحد يصوّت سرًّا على اللي يشك فيه.',
    'إذا انكشف: عنده فرصة أخيرة يخمّن الكلمة من 8 خيارات — إذا صابها يكسب نقطة، وإذا خطأ كل الباقين يكسبون نقطة.',
    'إذا ما انكشف (أو تعادل التصويت): يكسب نقطتين.',
  ],
  start(room) { const s = {}; newRound(room, s); return s; },

  action(room, s, p, a, isHost) {
    const inGame = s.players.includes(p.id);
    switch (a.type) {
      case 'startVote':
        if (!isHost) return 'بس صاحب الغرفة يبدأ التصويت';
        if (s.phase !== 'talk') return 'التصويت بدأ';
        s.phase = 'vote'; return;
      case 'vote': {
        if (s.phase !== 'vote' || !inGame) return 'ما تقدر تصوّت الحين';
        if (a.target === p.id || !present(room, s.players).includes(a.target)) return 'اختيار غير صالح';
        s.votes[p.id] = a.target;
        if (present(room, s.players).every((id) => s.votes[id])) resolveVotes(room, s);
        return;
      }
      case 'guess': {
        if (s.phase !== 'guess' || p.id !== s.spy) return 'مو لك';
        if (!s.options.includes(a.word)) return 'اختيار غير صالح';
        s.guess = a.word; s.phase = 'end';
        if (a.word === s.word) { s.result = 'spyGuessed'; room.addScore(s.spy, 1); }
        else { s.result = 'caught'; present(room, s.players).forEach((id) => id !== s.spy && room.addScore(id, 1)); }
        return;
      }
      case 'again':
        if (!isHost) return 'بس صاحب الغرفة';
        newRound(room, s); return;
      default: return 'أمر غير معروف';
    }
  },

  view(room, s, p) {
    const inGame = s.players.includes(p.id);
    const isSpy = p.id === s.spy;
    const v = {
      phase: s.phase, inGame, cat: s.cat, first: s.first,
      players: present(room, s.players),
      card: !inGame ? null : isSpy ? { spy: true } : { word: s.word },
      myVote: s.votes[p.id] || null,
      voted: Object.keys(s.votes).length,
    };
    if (s.phase === 'guess') v.options = isSpy ? s.options : null;
    if (s.phase === 'guess' || s.phase === 'end') { v.spy = s.spy; v.voteCount = s.voteCount; }
    if (s.phase === 'end') Object.assign(v, { word: s.word, guess: s.guess, result: s.result });
    return v;
  },
  onLeave(room, s, id) {
    if (s.phase === 'end') return;
    if (id === s.spy) { s.phase = 'end'; s.result = 'left'; return; }
    delete s.votes[id];
    for (const [k, t] of Object.entries(s.votes)) if (t === id) delete s.votes[k];
    if (s.phase === 'vote' && present(room, s.players).every((x) => s.votes[x])) resolveVotes(room, s);
  },
};
