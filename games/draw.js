// ارسم وخمّن — واحد يرسم والباقين يخمنون
const { shuffle, norm, present } = require('./util');

const WORDS = [
  'جمل', 'خيمة', 'دلة', 'نخلة', 'صقر', 'برج', 'سيارة', 'طيارة', 'قمر', 'شمس', 'نجمة', 'بيت', 'شجرة', 'سمكة', 'قطة',
  'جوال', 'نظارة', 'ساعة', 'مفتاح', 'كرة', 'شنطة', 'كاس', 'كيكة', 'بيتزا', 'آيسكريم', 'موز', 'تفاحة', 'بطيخ', 'فنجال', 'شماغ',
  'عقال', 'بشت', 'مسجد', 'منارة', 'سفينة', 'قارب', 'دراجة', 'قطار', 'صاروخ', 'مظلة', 'بالون', 'هدية', 'شمعة', 'مصباح', 'كتاب',
  'قلم', 'مقص', 'مطرقة', 'سلم', 'باب', 'شباك', 'كنب', 'سرير', 'تلفزيون', 'ثلاجة', 'مروحة', 'كاميرا', 'سماعة', 'قيتار', 'طبل',
  'أسد', 'زرافة', 'فيل', 'ثعبان', 'عنكبوت', 'فراشة', 'نحلة', 'بطريق', 'حصان', 'ديناصور', 'قرش', 'سلحفاة', 'أرنب', 'بومة', 'غيمة',
  'مطر', 'برق', 'ثلج', 'جبل', 'بحر', 'جزيرة', 'خريطة', 'كنز', 'تاج', 'سيف', 'درع', 'روبوت', 'شبح', 'قلب', 'عين',
];
const COLORS = ['#1d1b1a', '#7a2a1e', '#c8743c', '#e0a95c', '#3d6f99', '#6f7c43', '#ffffff'];
const SIZES = [4, 10, 24];
const TIME = 80e3;
const clamp = (n) => Math.max(0, Math.min(1000, Math.round(Number(n) || 0)));

function add(room, s, id, n) { s.pts[id] = (s.pts[id] || 0) + n; room.addScore(id, n); }
const guessers = (room, s) => present(room, s.players).filter((id) => id !== s.drawer);

function reveal(s) { clearTimeout(s.timer); if (s.phase === 'draw') s.phase = 'reveal'; }

function newTurn(room, s) {
  clearTimeout(s.timer);
  do s.turn++; while (s.turn < s.order.length && !room.players.has(s.order[s.turn]));
  if (s.turn >= s.order.length) { s.phase = 'end'; return; }
  Object.assign(s, { drawer: s.order[s.turn], word: s.pool.pop(), strokes: [], got: [], chat: [], phase: 'draw', deadline: Date.now() + TIME });
  s.timer = setTimeout(() => { reveal(s); room.update(); }, TIME);
}

module.exports = {
  name: 'ارسم وخمّن', emoji: '🎨', min: 3, max: 12,
  desc: 'واحد يرسم على جواله والباقين يخمنون',
  rules: [
    'كل جولة واحد منكم يصير الرسام، وتطلع له كلمة سرية ما يشوفها غيره.',
    'يرسمها بإصبعه على جواله، والرسمة تطلع على جوالات الكل مباشرة.',
    'ممنوع تكتب حروف أو أرقام بالرسمة، ولا تقول الكلمة بصوت! 🤐',
    'الباقين يكتبون تخميناتهم، والتخمين الغلط يطلع للكل (عشان الضحك 😂).',
    'أول واحد يعرفها ياخذ 3 نقاط، الثاني 2، والباقين نقطة — والرسام ياخذ نقطة عن كل واحد عرفها.',
    'عندكم 80 ثانية لكل رسمة، واللعبة تخلص لما كل واحد يرسم مرة.',
  ],
  start(room, s = {}) {
    const order = shuffle([...room.players.keys()]);
    Object.assign(s, { players: [...order], order, turn: -1, pts: {}, pool: shuffle([...WORDS]) });
    newTurn(room, s);
    return s;
  },
  action(room, s, p, a, isHost) {
    const drawer = p.id === s.drawer && s.phase === 'draw';
    switch (a.type) {
      case 'stroke': {
        if (!drawer) return 'مو دورك ترسم';
        const pts = (Array.isArray(a.pts) ? a.pts : []).slice(0, 150).filter((q) => Array.isArray(q)).map(([x, y]) => [clamp(x), clamp(y)]);
        if (!pts.length) return 'رسمة فاضية';
        if (s.strokes.length >= 300) return 'الرسمة مليانة، امسح شوي';
        s.strokes.push({ c: COLORS.includes(a.c) ? a.c : COLORS[0], w: SIZES.includes(a.w) ? a.w : 4, pts });
        return;
      }
      case 'undo': if (!drawer) return 'مو دورك'; s.strokes.pop(); return;
      case 'clear': if (!drawer) return 'مو دورك'; s.strokes = []; return;
      case 'guess': {
        if (s.phase !== 'draw') return 'الجولة خلصت';
        if (p.id === s.drawer) return 'أنت الرسام 😄';
        if (!s.players.includes(p.id)) return 'بتلعب الجولة الجاية';
        if (s.got.includes(p.id)) return 'عرفتها خلاص ✅';
        const g = String(a.text || '').trim().slice(0, 30);
        if (!g) return 'اكتب تخمينك';
        if (norm(g) === norm(s.word)) {
          add(room, s, p.id, Math.max(1, 3 - s.got.length));
          add(room, s, s.drawer, 1);
          s.got.push(p.id);
          s.chat.push({ by: p.id, ok: true });
          if (guessers(room, s).every((id) => s.got.includes(id))) reveal(s);
        } else s.chat.push({ by: p.id, text: g });
        if (s.chat.length > 30) s.chat.shift();
        return;
      }
      case 'skip':
        if (!isHost && p.id !== s.drawer) return 'بس الرسام أو صاحب الغرفة';
        reveal(s); return;
      case 'next':
        if (!isHost) return 'بس صاحب الغرفة';
        if (s.phase !== 'reveal') return 'الجولة لسا شغالة';
        newTurn(room, s); return;
      case 'again':
        if (!isHost) return 'بس صاحب الغرفة';
        clearTimeout(s.timer); module.exports.start(room, s); return;
      default: return 'أمر غير معروف';
    }
  },
  view(room, s, p) {
    const v = { phase: s.phase, n: s.turn + 1, total: s.order.length, inGame: s.players.includes(p.id), pts: s.pts, players: present(room, s.players) };
    if (s.phase === 'end') return v;
    const seeWord = p.id === s.drawer || s.phase !== 'draw' || s.got.includes(p.id);
    return Object.assign(v, {
      drawer: s.drawer, word: seeWord ? s.word : null, hint: s.word.split(' ').map((w) => [...w].length).join(' + '),
      strokes: s.strokes, got: s.got, chat: s.chat, remainMs: Math.max(0, s.deadline - Date.now()), colors: COLORS, sizes: SIZES,
    });
  },
  stop(s) { clearTimeout(s.timer); },
  onLeave(room, s, id) {
    if (s.phase !== 'draw') return;
    if (id === s.drawer || (s.got.length && guessers(room, s).every((x) => s.got.includes(x)))) reveal(s);
  },
};
