// بورصة الربع — كل لاعب سهم، والأخبار عنكم، والتصويت يحرّك السعر
const { shuffle, present, later } = require('./util');

const NEWS = [
  'عاجل: مين بيفتح مطعم وبيفلس بعد شهر؟', 'مصادر: مين أول واحد بيتزوج بالقروب؟', 'تسريبات: مين بيصير مشهور بالتيك توك؟',
  'خبر: مين بيضيع جوازه بالمطار؟', 'تحقيق: مين ينام بالعزايم أول واحد؟', 'رسمي: مين بيصير مليونير قبل الأربعين؟',
  'عاجل: مين يتأخر حتى على عرسه؟', 'محللين: مين بيصير رئيس شركة كبيرة؟', 'تقرير: مين يصرف راتبه كله بأول أسبوع؟',
  'فضيحة: مين يرد على الرسايل بعد ثلاث أيام؟', 'توقعات: مين بيعيش برا السعودية؟', 'خبر: مين بيشتري سيارة ما يحتاجها؟',
  'استطلاع: مين أكثر واحد ينسى المواعيد؟', 'عاجل: مين بيفتح قناة طبخ؟', 'مصادر: مين يقدر يعيش أسبوع بالبر لحاله؟',
  'تحليل: مين يفوز لو دخل مسابقة ثقافية؟', 'تسريب: مين يخاف من الصراصير أكثر شي؟', 'رسمي: مين بيكون أحسن أب أو أم؟',
  'خبر: مين يقدر يقنع أي أحد بأي شي؟', 'عاجل: مين يطلب أكل أكثر من مرة باليوم؟', 'تقرير: مين بيكتب كتاب؟',
  'محللين: مين بيصير لاعب أو مدرب مشهور؟', 'فضيحة: مين يتصور مع الأكل قبل لا ياكل؟', 'توقعات: مين بيخترع شي يغيّر العالم؟',
  'عاجل: مين يضيع بالطريق حتى مع الخرائط؟', 'استطلاع: مين أكثر واحد يضحك على نكته؟', 'خبر: مين ينحاش أول ما يجي الحساب؟',
  'مصادر: مين يقدر يمسك سر للأبد؟', 'تحقيق: مين بيترشح يوم من الأيام لمنصب؟', 'رسمي: مين يحب النوم أكثر من أي شي؟',
];
const PCTS = [0, 10, 25, 50];
const ROUND_MS = 60e3;

function newRound(room, s) {
  const live = present(room, s.players);
  if (s.n >= s.total || live.length < 3) { finish(room, s); return; }
  s.n++;
  Object.assign(s, { phase: 'trade', news: s.deck[(s.n - 1) % s.deck.length], picks: {}, report: null });
  later(room, s, ROUND_MS, () => settle(room, s));
}
function settle(room, s) {
  if (s.phase !== 'trade') return;
  clearTimeout(s.timer);
  const live = present(room, s.players);
  const N = Math.max(1, Object.keys(s.picks).length);
  const votes = {};
  for (const pk of Object.values(s.picks)) votes[pk.vote] = (votes[pk.vote] || 0) + 1;
  const old = { ...s.price };
  for (const id of s.players) {
    const ch = 1 + ((votes[id] || 0) / N) * 1.5 - 0.15;
    s.price[id] = Math.max(1, Math.round(old[id] * ch));
    s.hist[id].push(s.price[id]);
  }
  const deals = {};
  for (const id of live) {
    const pk = s.picks[id];
    let profit = 0;
    if (pk && pk.pct && pk.stock !== id) {
      const amount = Math.floor((s.cash[id] * pk.pct) / 100);
      profit = Math.round((amount / old[pk.stock]) * s.price[pk.stock]) - amount;
    }
    const bonus = (votes[id] || 0) * 5;
    s.cash[id] = Math.max(0, s.cash[id] + profit + bonus);
    deals[id] = { profit, bonus, stock: pk?.stock || null, pct: pk?.pct || 0 };
  }
  s.pts = { ...s.cash };
  s.report = { votes, deals, old };
  s.phase = 'report';
}
function finish(room, s) {
  clearTimeout(s.timer);
  s.phase = 'end';
  // أغنى ثلاثة ياخذون نقاط بالترتيب العام
  const top = Object.entries(s.cash).filter(([id]) => room.players.has(id)).sort((a, b) => b[1] - a[1]).slice(0, 3);
  top.forEach(([id], i) => room.addScore(id, 3 - i));
}

module.exports = {
  name: 'بورصة الربع', emoji: '📈', min: 3, max: 16,
  desc: 'كل واحد منكم سهم بالسوق… والأخبار عنكم',
  rules: [
    'كل واحد يبدأ بـ ١٠٠ ريال وهمية، وكل لاعب «سهم» سعره يبدأ ١٠.',
    'كل جولة ينزل خبر عن الربع، مثل: «مين بيفتح مطعم وبيفلس؟».',
    'صوّت سراً على أكثر واحد ينطبق عليه الخبر، واستثمر نسبة من فلوسك بسهم واحد من الربع (مب نفسك).',
    'الأسهم اللي تاخذ أصوات كثيرة ترتفع، واللي ما تاخذ تنزل شوي. وكل صوت ياخذه سهمك = +٥ ريال لك.',
    'الذكي يتوقع مين بيطلع عليه الخبر قبل الكل ويستثمر فيه 😏',
    'سبع جولات، وأغنى ثلاثة ياخذون نقاط بالترتيب العام (٣، ٢، ١).',
  ],
  start(room, s = {}) {
    clearTimeout(s.timer);
    const players = [...room.players.keys()];
    const price = {}, cash = {}, hist = {};
    for (const id of players) { price[id] = 10; cash[id] = 100; hist[id] = [10]; }
    Object.assign(s, { players, n: 0, total: 7, price, cash, hist, pts: { ...cash }, deck: shuffle([...NEWS]) });
    newRound(room, s);
    return s;
  },
  action(room, s, p, a, isHost) {
    const live = present(room, s.players);
    switch (a.type) {
      case 'pick': {
        if (s.phase !== 'trade' || !live.includes(p.id)) return 'السوق مسكّر الحين';
        const pct = Number(a.pct);
        if (!live.includes(a.vote) || a.vote === p.id) return 'صوّت على واحد غيرك';
        if (!PCTS.includes(pct)) return 'نسبة غير صالحة';
        if (pct && (!live.includes(a.stock) || a.stock === p.id)) return 'اختر سهم واحد من الربع';
        s.picks[p.id] = { vote: a.vote, stock: pct ? a.stock : null, pct };
        if (live.every((id) => s.picks[id])) settle(room, s);
        return;
      }
      case 'close':
        if (!isHost) return 'بس صاحب الغرفة';
        settle(room, s); return;
      case 'next':
        if (!isHost) return 'بس صاحب الغرفة';
        if (s.phase !== 'report') return 'استنوا التقرير';
        newRound(room, s); return;
      case 'again':
        if (!isHost) return 'بس صاحب الغرفة';
        module.exports.start(room, s); return;
    }
    return 'حركة غير معروفة';
  },
  view(room, s, { id: me }) {
    const v = {
      phase: s.phase, n: s.n, total: s.total, pts: s.pts, inGame: s.players.includes(me), players: present(room, s.players),
      price: s.price, hist: s.hist, cash: s.cash, news: s.news,
    };
    if (s.phase === 'trade') { v.mine = s.picks[me] || null; v.done = Object.keys(s.picks).length; v.remainMs = Math.max(0, s.deadline - Date.now()); v.totalMs = ROUND_MS; }
    if (s.phase === 'report') v.report = s.report;
    return v;
  },
  stop(s) { clearTimeout(s.timer); },
};
