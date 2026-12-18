// المهمة السرية — كل واحد عنده مهمة سرية على واحد من الربع طول السهرة
const { pick, present, award } = require('./util');

// {t} = اسم الهدف (الواجهة تعوّضه)
const TASKS = [
  'خلّ {t} يقول كلمة «قهوة»', 'خلّ {t} يعطيك شي بيده', 'خلّ {t} يوقف من مكانه', 'خلّ {t} يضحك بصوت عالي',
  'خلّ {t} يناديك باسمك', 'خلّ {t} يسألك سؤال', 'خلّ {t} يحلف «والله»', 'خلّ {t} يشرب شي قدامك',
  'خلّ {t} يقول لك الساعة كم', 'خلّ {t} يقلّد حركة تسويها', 'خلّ {t} يقول رقم أكبر من ١٠٠', 'خلّ {t} يذكر اسم مدينة',
  'خلّ {t} يصفّق', 'خلّ {t} يقول «صح؟»', 'خلّ {t} يمدحك', 'خلّ {t} يتكلم عن أكلة يحبها',
  'خلّ {t} يقول اسم لاعب كورة', 'خلّ {t} يحك راسه', 'خلّ {t} يقول «يا شيخ»', 'خلّ {t} يغيّر مكان جلسته',
  'خلّ {t} يعطيك رأيه بشي لابسه', 'خلّ {t} يقول اسم مسلسل', 'خلّ {t} يسوي معك كف بكف ✋', 'خلّ {t} يقول كلمة إنجليزية',
  'خلّ {t} يتذكر موقف قديم صار لكم', 'خلّ {t} يقول «خلاص»', 'خلّ {t} يوريك صورة بجواله', 'خلّ {t} يقول «تم»',
  'خلّ {t} يسولف عن سفرة سافرها', 'خلّ {t} يعدّ لين خمسة', 'خلّ {t} يقول اسم أغنية أو شيلة', 'خلّ {t} يتثاوب',
];
const ACCUSE_COOLDOWN = 30e3;

function giveMission(room, s, id, gone) {
  const others = present(room, s.players).filter((x) => x !== id && x !== gone);
  if (!others.length) return;
  const old = s.missions[id];
  const pool = TASKS.filter((t) => t !== old?.text);
  s.missions[id] = { target: pick(others), text: pick(pool), n: (old?.n || 0) + 1 };
}
const log = (s, e) => { s.log.push({ ...e, at: Date.now() }); if (s.log.length > 20) s.log.shift(); };

module.exports = {
  name: 'المهمة السرية', emoji: '🎯', min: 3, max: 20,
  desc: 'مهمة سرية بالواقع طول السهرة — نفّذها بدون ما ينتبهون',
  rules: [
    'كل واحد يطلع له بجواله مهمة سرية على واحد من الربع، مثل: «خلّ فهد يقول كلمة قهوة».',
    'سولفوا عادي طول السهرة، وحاول تنفذ مهمتك بذكاء بدون ما ينتبه أحد.',
    'إذا نفّذتها اضغط «نفّذتها ✅» وتاخذ +٢ ومهمة جديدة — والكل يشوف وش كانت مهمتك 😂',
    'إذا شكّيت إن أحد يحاول يسوي فيك مهمة، اضغط «أتهم» واختر المشتبه والضحية: إذا صح تاخذ +٢ وتنحرق مهمته، وإذا غلط تنقص -١.',
    'تقدر تتهم مرة كل ٣٠ ثانية، وتقدر تغيّر مهمتك مقابل -١.',
    'صاحب الغرفة ينهي اللعبة متى ما بغى، والأعلى نقاط يفوز.',
  ],
  start(room, s = {}) {
    Object.assign(s, { phase: 'play', players: [...room.players.keys()], missions: {}, pts: {}, log: [], accAt: {} });
    for (const id of s.players) giveMission(room, s, id);
    return s;
  },
  action(room, s, p, a, isHost) {
    if (a.type === 'again') { if (!isHost) return 'بس صاحب الغرفة'; module.exports.start(room, s); return; }
    if (a.type === 'finish') { if (!isHost) return 'بس صاحب الغرفة'; s.phase = 'end'; return; }
    if (s.phase !== 'play') return 'اللعبة خلصت';
    if (!s.players.includes(p.id)) return 'تدخل معهم الجولة الجاية';
    const m = s.missions[p.id];
    switch (a.type) {
      case 'done':
        award(room, s, p.id, 2);
        log(s, { k: 'done', by: p.id, target: m.target, text: m.text });
        giveMission(room, s, p.id); return;
      case 'swap':
        award(room, s, p.id, -1);
        giveMission(room, s, p.id); return;
      case 'accuse': {
        const { suspect, victim } = a;
        const live = present(room, s.players);
        if (!live.includes(suspect) || !live.includes(victim) || suspect === p.id || suspect === victim) return 'اختيار غير صالح';
        const wait = (s.accAt[p.id] || 0) + ACCUSE_COOLDOWN - Date.now();
        if (wait > 0) return `استنى ${Math.ceil(wait / 1000)} ثانية قبل تتهم مرة ثانية`;
        s.accAt[p.id] = Date.now();
        const sm = s.missions[suspect];
        if (sm.target === victim) {
          award(room, s, p.id, 2);
          log(s, { k: 'caught', by: p.id, suspect, target: victim, text: sm.text });
          giveMission(room, s, suspect);
        } else {
          award(room, s, p.id, -1);
          log(s, { k: 'miss', by: p.id, suspect, target: victim });
        }
        return;
      }
    }
    return 'حركة غير معروفة';
  },
  view(room, s, { id: me }) {
    const inGame = s.players.includes(me);
    return {
      phase: s.phase, inGame, players: present(room, s.players), pts: s.pts, log: s.log,
      mine: inGame && s.phase === 'play' ? s.missions[me] : null,
      coolMs: Math.max(0, (s.accAt[me] || 0) + ACCUSE_COOLDOWN - Date.now()),
    };
  },
  onLeave(room, s, id) {
    // اللي هدفهم طلع ياخذون مهمة جديدة
    for (const pid of present(room, s.players)) if (s.missions[pid]?.target === id) giveMission(room, s, pid, id);
  },
};
