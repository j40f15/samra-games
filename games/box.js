// الصندوق الأسود — شي مخفي، كل واحد يعرف معلومة وحدة عنه، والتحالفات تقرر مين يعرفه
const { shuffle, pick, norm, present, later, award } = require('./util');

const THINGS = [
  { n: 'دلة', al: ['دله القهوة', 'دلة قهوة'], at: ['لها خشم طويل', 'تحبها المجالس', 'تنمسك بيد وحدة', 'غالباً لونها ذهبي أو فضي', 'تسخن على النار', 'تجي مع فناجيل'] },
  { n: 'خيمة', al: ['بيت شعر', 'مخيم'], at: ['تنصب وتنشال', 'لها أوتاد', 'ينام فيها ناس', 'تكثر بالشتاء', 'تحتاج حبال', 'مكانها البر غالباً'] },
  { n: 'مكيف', al: ['مكيفات', 'سبليت'], at: ['يشتغل بالكهرباء', 'الكل يتهاوش على ريموته', 'بالصيف ما نستغني عنه', 'يطلع صوت خفيف', 'ينركب على الجدار أو الشباك', 'يطلع منه هوا'] },
  { n: 'جمل', al: ['بعير', 'ناقة'], at: ['له سنام', 'يصبر على العطش', 'يمشي بالصحراء', 'فيه مزايين له', 'حليبه مفيد', 'رقبته طويلة'] },
  { n: 'مسواك', al: ['سواك', 'اراك'], at: ['ينحط بالجيب', 'طعمه حار شوي', 'من شجرة', 'يستخدم للأسنان', 'طوله قريب من القلم', 'يكثر قبل الصلاة'] },
  { n: 'نظارة', al: ['نظاره شمسية', 'نظارات'], at: ['فيها عدستين', 'تنحط على الوجه', 'فيه منها شمسية', 'تنكسر بسهولة', 'لها علبة', 'تساعد على الشوف'] },
  { n: 'ساعة', al: ['ساعه يد', 'ساعة يد'], at: ['فيها عقارب أو أرقام', 'تنلبس باليد', 'تذكّرك بالمواعيد', 'تشتغل ببطارية', 'فيه منها ذكية', 'تنهدى كثير'] },
  { n: 'بطيخ', al: ['حبحب', 'جح', 'بطيخة'], at: ['أخضر من برا', 'أحمر من داخل', 'فيه بذور سودا', 'ثقيل', 'يكثر بالصيف', 'ينقسم شرايح'] },
  { n: 'مفتاح', al: ['مفاتيح'], at: ['صغير وينضاع بسهولة', 'من حديد غالباً', 'له أسنان', 'ينحط بميدالية', 'يفتح أشياء', 'ينسخ عند المحلات'] },
  { n: 'شماغ', al: ['غترة', 'شماغ احمر'], at: ['ينلبس على الراس', 'أحمر وأبيض', 'ينكوى وينشخّص', 'يجي مع عقال', 'من القماش', 'يختلف شكل لفته من شخص لشخص'] },
  { n: 'مظلة', al: ['شمسية', 'مظله'], at: ['تنفتح وتنقفل', 'تحمي من المطر', 'تحمي من الشمس', 'لها مقبض', 'تنسى بالمطاعم', 'فيها أسياخ'] },
  { n: 'سرير', al: ['كرفاية', 'سرير نوم'], at: ['فيه مخدة', 'كبير وما ينشال بسهولة', 'تقضي عليه ثلث عمرك', 'فيه مفرد ومزدوج', 'له مرتبة', 'بغرفة النوم'] },
  { n: 'ثلاجة', al: ['ثلاجه', 'براد'], at: ['باردة من داخل', 'تنفتح كل خمس دقايق بدون سبب', 'بالمطبخ', 'فيها رفوف', 'تشتغل ٢٤ ساعة', 'فيها لمبة من داخل'] },
  { n: 'بخور', al: ['عود', 'بخور عود'], at: ['ريحته حلوة', 'يطلع دخان', 'يحتاج جمر', 'غالي أحياناً', 'ينحط بمبخرة', 'يكثر بالعزايم'] },
  { n: 'كاميرا', al: ['كاميره', 'كام'], at: ['لها عدسة', 'تحفظ الذكريات', 'فيها فلاش', 'فيه ناس هوايتهم هي', 'تنحط على رقبتك أحياناً', 'فيها زر تضغطه'] },
  { n: 'سجادة', al: ['زولية', 'سجاد'], at: ['تنفرش على الأرض', 'فيها نقوش', 'تنغسل وتنشف بصعوبة', 'من صوف أو خيوط', 'تنلف', 'فيه منها للصلاة'] },
  { n: 'مروحة', al: ['مروحه', 'مراوح'], at: ['تلف', 'تطلع هوا', 'فيها ريش', 'فيه منها سقفية', 'رخيصة مقارنة بالمكيف', 'تشتغل بالكهرباء'] },
  { n: 'سمكة', al: ['سمك', 'حوت'], at: ['تعيش بالماي', 'لها زعانف', 'تنشوى وتنقلى', 'فيه ناس يربونها', 'لها قشور', 'ما تغمض عيونها'] },
  { n: 'قلم', al: ['اقلام', 'قلم رصاص'], at: ['ينكتب فيه', 'ينضاع دايم', 'فيه منه حبر', 'فيه منه رصاص', 'ينحط ورا الإذن أحياناً', 'رخيص'] },
  { n: 'تمر', al: ['تمرة', 'رطب'], at: ['حلو', 'من النخل', 'له أنواع كثيرة', 'ينقدم مع القهوة', 'فيه نواة', 'يفطرون عليه برمضان'] },
  { n: 'ميزان', al: ['ميزان وزن', 'وزان'], at: ['يقيس', 'ناس تخاف منه بعد العيد', 'فيه رقمي وعادي', 'تقف عليه', 'بالحمام أحياناً', 'يكشف الحقيقة'] },
  { n: 'شنطة', al: ['حقيبة', 'شنطه سفر'], at: ['تنشال', 'لها سحاب', 'فيه منها للسفر', 'تنحط فيها أغراض', 'لها يد', 'تتعبأ لين تنفجر'] },
  { n: 'كنب', al: ['كنبة', 'كنبه'], at: ['مريح', 'بالصالة', 'تجلس عليه', 'فيه منه زاوية', 'ينضاع تحته الريموت', 'مغطى بقماش أو جلد'] },
  { n: 'ريموت', al: ['ريموت كنترول', 'تحكم'], at: ['فيه أزرار كثيرة', 'ينضاع دايم', 'يشتغل ببطاريات', 'الكل يبيه', 'صغير ويمسك باليد', 'يتحكم بشي من بعيد'] },
];
const ROUND_MS = 120e3, CLUE_MS = 30e3, MAX_WRONG = 2;

function newRound(room, s) {
  const live = present(room, s.players);
  if (s.n >= s.total || live.length < 3) { s.phase = 'end'; clearTimeout(s.clue); return; }
  s.n++;
  const thing = s.deck[(s.n - 1) % s.deck.length];
  const order = shuffle(thing.at.map((_, i) => i));
  // كل لاعب ياخذ معلومة (تتكرر لو اللاعبين أكثر)، ونخلي آخر معلومتين للكشف العام
  const priv = order.slice(0, Math.max(2, order.length - 2));
  const facts = {};
  shuffle([...live]).forEach((id, i) => { facts[id] = priv[i % priv.length]; });
  Object.assign(s, {
    phase: 'play', thing, facts, public: [], pool: order.filter((i) => !Object.values(facts).includes(i)).concat(shuffle(priv)),
    hints: {}, sent: {}, wrong: {}, solved: [], gains: {},
  });
  clearInterval(s.clue);
  s.clue = setInterval(() => {
    const next = s.pool.find((i) => !s.public.includes(i));
    if (next !== undefined && s.phase === 'play') { s.public.push(next); room.update(); }
  }, CLUE_MS);
  later(room, s, ROUND_MS, () => close(s));
}
function close(s) {
  if (s.phase !== 'play') return;
  clearTimeout(s.timer); clearInterval(s.clue);
  s.phase = 'reveal';
}
const isRight = (thing, w) => [thing.n, ...thing.al].some((x) => norm(x) === norm(w));

module.exports = {
  name: 'الصندوق الأسود', emoji: '📦', min: 3, max: 12,
  desc: 'كل واحد يعرف معلومة وحدة… مين تتحالف معه؟',
  rules: [
    'فيه شي مخفي بالصندوق (مثل: دلة، خيمة، مكيف…).',
    'كل واحد يطلع له بجواله معلومة وحدة سرية عن الشي.',
    'تقدر ترسل معلومتك سراً لأي لاعب تختاره — تحالف! بس انتبه: أنت تساعده يسبقك.',
    'كل ٣٠ ثانية تنكشف معلومة للكل.',
    'خمّن الشي: أول واحد يعرفه +٣، الثاني +٢، والباقي +١. وكل واحد ساعده بمعلومة ياخذ +١.',
    'عندك غلطتين بس بكل جولة. خمس جولات.',
  ],
  start(room, s = {}) {
    clearTimeout(s.timer); clearInterval(s.clue);
    Object.assign(s, { players: [...room.players.keys()], n: 0, total: 5, pts: {}, deck: shuffle([...THINGS]) });
    newRound(room, s);
    return s;
  },
  action(room, s, p, a, isHost) {
    const live = present(room, s.players);
    const add = (id, n) => { s.gains[id] = (s.gains[id] || 0) + n; award(room, s, id, n); };
    switch (a.type) {
      case 'hint': {
        if (s.phase !== 'play' || !live.includes(p.id)) return 'مب وقت اللعب';
        if (!live.includes(a.to) || a.to === p.id) return 'اختر لاعب ثاني';
        const key = `${p.id}>${a.to}`;
        if (s.sent[key]) return 'أرسلت له قبل';
        s.sent[key] = true;
        (s.hints[a.to] ||= []).push({ from: p.id, i: s.facts[p.id] });
        return;
      }
      case 'guess': {
        if (s.phase !== 'play' || !live.includes(p.id)) return 'مب وقت اللعب';
        if (s.solved.includes(p.id)) return 'عرفته خلاص 😎';
        if ((s.wrong[p.id] || 0) >= MAX_WRONG) return 'خلصت محاولاتك بهالجولة';
        const w = String(a.word || '').trim().slice(0, 30);
        if (!w) return 'اكتب تخمينك';
        if (!isRight(s.thing, w)) { s.wrong[p.id] = (s.wrong[p.id] || 0) + 1; return `غلط ❌ باقي لك ${MAX_WRONG - s.wrong[p.id]}`; }
        add(p.id, Math.max(1, 3 - s.solved.length));
        s.solved.push(p.id);
        for (const h of s.hints[p.id] || []) add(h.from, 1);
        if (live.every((id) => s.solved.includes(id) || (s.wrong[id] || 0) >= MAX_WRONG)) close(s);
        return;
      }
      case 'close':
        if (!isHost) return 'بس صاحب الغرفة';
        close(s); return;
      case 'next':
        if (!isHost) return 'بس صاحب الغرفة';
        if (s.phase !== 'reveal') return 'خلّصوا الجولة أول';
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
    const at = s.thing.at;
    Object.assign(v, {
      myFact: s.facts[me] !== undefined ? at[s.facts[me]] : null,
      public: s.public.map((i) => at[i]),
      got: (s.hints[me] || []).map((h) => ({ from: h.from, text: at[h.i] })),
      sentTo: Object.keys(s.sent).filter((k) => k.startsWith(me + '>')).map((k) => k.split('>')[1]),
      solved: s.solved, iSolved: s.solved.includes(me), wrongLeft: MAX_WRONG - (s.wrong[me] || 0),
      remainMs: Math.max(0, (s.deadline || 0) - Date.now()), totalMs: ROUND_MS,
    });
    if (s.phase === 'reveal') Object.assign(v, { answer: s.thing.n, all: at, gains: s.gains, hints: s.hints && Object.fromEntries(Object.entries(s.hints).map(([k, l]) => [k, l.map((h) => h.from)])) });
    return v;
  },
  stop(s) { clearTimeout(s.timer); clearInterval(s.clue); },
};
module.exports.THINGS = THINGS;
