// الشيفرة — فريقين، قائد يلمّح وعملاء يخمّنون
const crypto = require('crypto');
const { shuffle } = require('./util');
const WORDS = require('./words-codenames');
const other = (t) => (t === 'red' ? 'blue' : 'red');
const TEAM = { red: 'الأحمر', blue: 'الأزرق' };

function board(s) {
  const start = crypto.randomInt(2) ? 'red' : 'blue';
  const words = shuffle([...WORDS]).slice(0, 25);
  const colors = shuffle([...Array(9).fill(start), ...Array(8).fill(other(start)), ...Array(7).fill('neutral'), 'bomb']);
  Object.assign(s, {
    cards: words.map((w, i) => ({ w, team: colors[i], revealed: false })),
    turn: start, clue: null, guessesLeft: 0, winner: null,
    log: [`جولة جديدة — يبدأ الفريق ${TEAM[start]}`],
  });
}
const left = (s, t) => s.cards.filter((c) => c.team === t && !c.revealed).length;
const endTurn = (s) => { s.turn = other(s.turn); s.clue = null; s.guessesLeft = 0; };

function win(room, s, team) {
  s.winner = team;
  for (const [id, r] of Object.entries(s.roles)) if (r.team === team) room.addScore(id, 2);
}

module.exports = {
  name: 'الشيفرة', emoji: '🗝️', min: 4, max: 20,
  desc: 'فريقين يتسابقون يكشفون كلماتهم من تلميح القائد',
  rules: [
    'انقسموا فريقين: أحمر وأزرق، ولكل فريق قائد واحد والباقين عملاء.',
    'على اللوحة 25 كلمة: 9 للفريق اللي يبدأ، 8 للثاني، 7 محايدة، وقنبلة 💣 وحدة.',
    'القائد بس يشوف ألوان البطاقات على جواله، والعملاء لا.',
    'القائد يكتب كلمة وحدة + رقم (كم بطاقة تخص التلميح). ممنوع يكتب كلمة من اللوحة.',
    'العملاء يضغطون البطاقات، ولهم محاولات = الرقم + 1.',
    'بطاقة المحايد أو الخصم تنهي دوركم، والقنبلة تخسّركم اللعبة فورًا!',
    'أول فريق يكشف كل بطاقاته يفوز، وكل لاعب فيه يكسب نقطتين.',
    'ممنوع القائد يتكلم أو يأشّر غير التلميح المكتوب.',
  ],
  start() { const s = { roles: {} }; board(s); return s; },

  action(room, s, p, a, isHost) {
    const me = s.roles[p.id];
    switch (a.type) {
      case 'setRole': {
        if (!['red', 'blue'].includes(a.team) || !['leader', 'agent'].includes(a.role)) return 'اختيار غير صالح';
        if (a.role === 'leader' && Object.entries(s.roles).some(([id, r]) => id !== p.id && room.players.has(id) && r.team === a.team && r.role === 'leader')) return 'هذا الفريق عنده قائد';
        if (me && me.role === 'leader' && !s.winner && s.cards.some((c) => c.revealed)) return 'القائد ما يقدر يغيّر دوره وسط الجولة';
        s.roles[p.id] = { team: a.team, role: a.role };
        return;
      }
      case 'clue': {
        if (s.winner || s.clue) return 'ما تقدر تعطي تلميح الحين';
        if (!me || me.role !== 'leader' || me.team !== s.turn) return 'التلميح لقائد الفريق صاحب الدور';
        const word = String(a.word || '').trim().slice(0, 30);
        const count = parseInt(a.count, 10);
        if (!word || /\s/.test(word)) return 'التلميح كلمة وحدة';
        if (!(count >= 1 && count <= 9)) return 'الرقم من 1 إلى 9';
        if (s.cards.some((c) => !c.revealed && c.w === word)) return 'ما يصير التلميح كلمة من اللوحة';
        s.clue = { word, count }; s.guessesLeft = count + 1;
        s.log.push(`🗝️ ${p.name}: «${word}» — ${count}`);
        return;
      }
      case 'reveal': {
        if (s.winner || !s.clue) return 'انتظر تلميح القائد';
        if (!me || me.role !== 'agent' || me.team !== s.turn) return 'مو دورك';
        const c = s.cards[a.index];
        if (!c || c.revealed) return 'البطاقة مكشوفة';
        c.revealed = true;
        s.log.push(`${p.name} كشف «${c.w}» (${{ red: 'أحمر', blue: 'أزرق', neutral: 'محايد', bomb: '💣 قنبلة' }[c.team]})`);
        if (c.team === 'bomb') return win(room, s, other(s.turn));
        if (!left(s, 'red')) return win(room, s, 'red');
        if (!left(s, 'blue')) return win(room, s, 'blue');
        if (c.team !== s.turn || --s.guessesLeft <= 0) endTurn(s);
        return;
      }
      case 'endTurn':
        if (s.winner || !s.clue || !me || me.team !== s.turn) return 'مو دورك';
        s.log.push(`${p.name} أنهى الدور`); endTurn(s); return;
      case 'again':
        if (!isHost) return 'بس صاحب الغرفة';
        board(s); return;
      default: return 'أمر غير معروف';
    }
  },

  view(room, s, p) {
    const me = s.roles[p.id] || null;
    const seeAll = (me && me.role === 'leader') || s.winner;
    return {
      me, turn: s.turn, clue: s.clue, guessesLeft: s.guessesLeft, winner: s.winner, log: s.log.slice(-10),
      left: { red: left(s, 'red'), blue: left(s, 'blue') },
      roles: Object.fromEntries(Object.entries(s.roles).filter(([id]) => room.players.has(id))),
      cards: s.cards.map((c) => ({ w: c.w, revealed: c.revealed, team: c.revealed || seeAll ? c.team : null })),
    };
  },
  onLeave(room, s, id) { delete s.roles[id]; },
};
