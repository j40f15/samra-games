// مين أكثر واحد…؟ — تصويت سري على الربع
const { shuffle, present } = require('./util');

const Q = [
  'ينام بالطلعات والسهرات', 'يتأخر عن المواعيد', 'يصير مليونير', 'ياكل أكثر شي', 'يضحك على أي شي', 'يسافر بدون ما يقول لأحد',
  'ينسى جواله بأي مكان', 'يصرف راتبه بأول أسبوع', 'يطبخ أحلى كبسة', 'يقعد على الجوال وهو معنا', 'يزعل بسرعة', 'يرد على الرسايل بعد يومين',
  'يصير مشهور بالسناب', 'يتزوج قبل الكل', 'يضيع بالطريق حتى مع الخرائط', 'يقول «بجي» وما يجي', 'يعرف أسرار الكل', 'يطلع بفكرة مجنونة',
  'يدفع الحساب عن الكل', 'يهايط بالسوالف', 'يصحى بدري', 'يحب النوم أكثر من أي شي', 'يتهاوش مع الحكم بالمباراة', 'يحفظ الشعر',
  'يكون رئيس شركة', 'يخاف من الصراصير', 'يشتري أشياء ما يحتاجها', 'يرقص بالعرضة', 'يعطيك نصيحة ما طلبتها', 'يكشت كل ويكند',
  'ينسى عيد ميلاد أحد', 'يكون أول واحد يوصل', 'يتحمس للسالفة ويرفع صوته', 'يقدر يعيش بالبر أسبوع', 'يفوز بمسابقة طبخ', 'يقول نكتة بايخة ويضحك عليها لحاله',
];
const ROUNDS = 8;

function newQ(room, s) { Object.assign(s, { q: s.qs[s.i], votes: {}, phase: 'vote', gained: {} }); }

function reveal(room, s) {
  if (s.phase !== 'vote') return;
  s.phase = 'reveal';
  const count = {};
  for (const t of Object.values(s.votes)) count[t] = (count[t] || 0) + 1;
  const max = Math.max(0, ...Object.values(count));
  s.top = Object.keys(count).filter((id) => count[id] === max); // ممكن أكثر من واحد بالتعادل
  s.count = count;
  // اللي صوّت مع أغلب الربع ياخذ نقطة
  for (const [voter, t] of Object.entries(s.votes)) if (s.top.includes(t)) { s.gained[voter] = 1; s.pts[voter] = (s.pts[voter] || 0) + 1; room.addScore(voter, 1); }
}

module.exports = {
  name: 'مين أكثر واحد؟', emoji: '👉', min: 3, max: 20,
  desc: 'سؤال عن الربع وكل واحد يصوّت سرًّا',
  rules: [
    'يطلع سؤال مثل: «مين أكثر واحد يتأخر عن المواعيد؟»',
    'كل واحد يصوّت سرًّا على واحد من الربع (تقدر تصوّت على نفسك إذا كنت صادق 😄).',
    'بعد ما يصوّت الكل تنكشف النتيجة: مين أخذ أكثر أصوات ومين صوّت لمين.',
    'اللي صوّت مع الأغلبية ياخذ نقطة — يعني اللعبة إنك تعرف وش يفكر فيه ربعك!',
    `اللعبة ${ROUNDS} أسئلة.`,
  ],
  start(room, s = {}) {
    Object.assign(s, { players: [...room.players.keys()], qs: shuffle([...Q]).slice(0, ROUNDS), i: 0, pts: {} });
    newQ(room, s);
    return s;
  },
  action(room, s, p, a, isHost) {
    switch (a.type) {
      case 'vote': {
        if (s.phase !== 'vote' || !s.players.includes(p.id)) return 'ما تقدر تصوّت الحين';
        if (!present(room, s.players).includes(a.target)) return 'اختيار غير صالح';
        s.votes[p.id] = a.target;
        if (present(room, s.players).every((id) => s.votes[id])) reveal(room, s);
        return;
      }
      case 'reveal':
        if (!isHost) return 'بس صاحب الغرفة';
        if (!Object.keys(s.votes).length) return 'محد صوّت للحين';
        reveal(room, s); return;
      case 'next':
        if (!isHost) return 'بس صاحب الغرفة';
        if (s.phase !== 'reveal') return 'استنى التصويت';
        if (++s.i >= s.qs.length) s.phase = 'end'; else newQ(room, s);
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
      players: present(room, s.players), myVote: s.votes[p.id] || null, voted: Object.keys(s.votes).length, pts: s.pts,
    };
    if (s.phase !== 'vote') Object.assign(v, { votes: s.votes, count: s.count, top: s.top, gained: s.gained });
    return v;
  },
  onLeave(room, s, id) {
    if (s.phase !== 'vote') return;
    delete s.votes[id];
    for (const [k, t] of Object.entries(s.votes)) if (t === id) delete s.votes[k];
    if (Object.keys(s.votes).length && present(room, s.players).every((x) => s.votes[x])) reveal(room, s);
  },
};
