// بوتات سمرة — كل بوت يشوف نفس شاشة اللاعب العادي بالضبط (G.view) وما يشوف أسرار غيره،
// يفكر بتأخير بشري، يتكلم بالشات، ويستنتج من كلام الناس. وإذا فيه مفتاح Claude يصير أذكى بكثير.
const { pick, norm } = require('./util');
const brain = require('./brain');
const QUIZ = require('./quiz').Q;
const FIB = require('./fibbage').Q;
const THINGS = require('./box').THINGS;
const CLUES = require('./clues-codenames');
const clueList = (word) => { const k = norm(word); const e = Object.entries(CLUES).find(([c]) => norm(c) === k); return e ? e[1].map(norm) : null; };

const NAMES = ['سلطان', 'جود', 'تركي', 'لمى', 'مشاري', 'دانة', 'نايف', 'رهف', 'بندر', 'غلا', 'عبدالعزيز', 'شهد'];
const rnd = (a, b) => a + Math.random() * (b - a);
const chance = (p) => Math.random() < p;
const now = () => Date.now();

// ---------- أدوات ----------
function ctxOf(room, bot, v, m, G, gid) {
  const nm = (id) => room.players.get(id)?.name || '؟';
  const chat = (room.chat || []).slice(-20).map((x) => ({ ...x, name: nm(x.by) }));
  return { room, bot, me: bot.id, v, m, G, gid, nm, chat, humans: [...room.players.values()].filter((p) => !p.bot).map((p) => p.id) };
}
// كم رسالة (من غيره) ذكرت اسم كل لاعب من وقت معيّن
function mentions(c, ids, since = 0) {
  const out = {};
  for (const id of ids) {
    const n = norm(c.nm(id));
    out[id] = c.chat.filter((x) => x.t >= since && x.by !== id && norm(x.text).includes(n)).length;
  }
  return out;
}
function top(counts, pool) {
  const best = Math.max(0, ...pool.map((id) => counts[id] || 0));
  if (!best) return null;
  return pick(pool.filter((id) => (counts[id] || 0) === best));
}
const talkers = (c, since) => new Set(c.chat.filter((x) => x.t >= since).map((x) => x.by));

// ---------- عقل كل لعبة ----------
const P = {};

P.mafia = (c) => {
  const { v, m, me } = c;
  if (!v.inGame || !v.me?.alive || v.phase === 'end') return null;
  const role = v.me.role;
  const mates = v.mates || [];
  const alive = v.alive.filter((id) => id !== me);
  const checks = v.checks || {};
  const caught = Object.keys(checks).filter((id) => checks[id] && v.alive.includes(id));
  const cleared = Object.keys(checks).filter((id) => !checks[id]);

  if (v.phase === 'night') {
    if (v.myChoice) return null;
    let pool = alive;
    if (role === 'mafia') {
      pool = alive.filter((id) => !mates.includes(id));
      // أخطر واحد = اللي يتكلم عن جماعتنا أكثر
      const team = [me, ...mates].map((id) => norm(c.nm(id)));
      const acc = {};
      for (const x of c.chat) if (pool.includes(x.by) && team.some((n) => norm(x.text).includes(n))) acc[x.by] = (acc[x.by] || 0) + 1;
      return { a: { type: 'night', target: top(acc, pool) || pick(pool) } };
    }
    if (role === 'doctor' && chance(0.35)) return { a: { type: 'night', target: me } };
    if (role === 'detective') { const un = pool.filter((id) => !(id in checks)); if (un.length) pool = un; }
    return pool.length ? { a: { type: 'night', target: pick(pool) } } : null;
  }

  if (v.phase !== 'day') return null;
  const st = m.step;
  const since = m.keyAt;
  const cands = alive.filter((id) => !(role === 'mafia' && mates.includes(id)) && !cleared.includes(id));
  const sus = mentions(c, cands, since);
  if (!st.talked) {
    st.talked = true;
    let say;
    if (caught.length) say = `أنا المحقق 🔍 وكشفت ${c.nm(caught[0])}… مافيا أكيد، صوتوا عليه!`;
    else if (role === 'mafia') say = pick([`ما عجبني هدوء ${c.nm(pick(cands))} 🤨`, `أنا شاك في ${c.nm(pick(cands))} من أول الليل`, 'لا تستعجلون… خلونا نفكر مين استفاد من اللي صار']);
    else if (top(sus, cands)) say = `أنا مع اللي قالوا ${c.nm(top(sus, cands))} 👀`;
    else say = pick(['مدري والله… أحد عنده شي؟ 🤔', `أحس فيه شي عند ${c.nm(pick(cands))} 🤔`, 'أنا بريء والله 😂 شوفوا غيري']);
    return {
      say,
      ai: { task: `النهار الحين. دورك السري: ${v.me.name || role}${mates.length ? ` وزملاءك المافيا: ${mates.map(c.nm).join('، ')}` : ''}${Object.keys(checks).length ? `. نتايج كشفك: ${Object.entries(checks).map(([id, b]) => `${c.nm(id)} ${b ? 'مافيا' : 'بريء'}`).join('، ')}` : ''}.
قل جملة وحدة بالشات تخدم فريقك (اتهام، دفاع، تمويه). إذا أنت مافيا لا تفضح نفسك ولا زملاءك. رجّع {"say":"..."}`, parse: (o) => (o.say ? { say: String(o.say) } : null) },
    };
  }
  if (v.myChoice) return null;
  const aliveBots = v.alive.filter((id) => c.room.players.get(id)?.bot).length;
  st.voteAt ||= m.keyAt + rnd(18e3, 35e3);
  if (now() < st.voteAt && v.done < v.alive.length - aliveBots) return null;
  let target;
  if (caught.length) target = caught[0];
  else target = top(mentions(c, cands, since), cands) || (role !== 'mafia' && chance(0.25) ? 'skip' : pick(cands));
  if (!target) target = 'skip';
  return {
    a: { type: 'vote', target },
    ai: { task: `وقت التصويت. دورك: ${role}${mates.length ? `، زملاءك: ${mates.map(c.nm).join('، ')}` : ''}. صوّت على اللي يخدم فريقك حسب الكلام. الخيارات: ${cands.map((id) => `${id}=${c.nm(id)}`).join('، ')} أو skip. رجّع {"vote":"<id أو skip>"}`,
      parse: (o) => (o.vote === 'skip' || cands.includes(o.vote) ? { a: { type: 'vote', target: o.vote } } : null) },
  };
};

const TALK = ['أعرفها زين 😏 بس ما راح أسهّلها', 'شي الكل يعرفه في {cat}', 'لو تسألني عنها أقول: أحبها', 'تذكرني بأيام زمان', 'مو صعبة أبد صراحة', 'شي تلقاه كثير عندنا'];
const SPYTALK = ['إيه إيه أعرفها 😅', 'أنا مع اللي قبلي بالضبط', 'خلونا نسمع الباقين أول 🤔', 'سؤال حلو… بس جوابي واضح', 'هههه لا تطالعوني كذا 😂'];
P.spy = (c) => {
  const { v, m, me } = c;
  if (!v.inGame) return null;
  const others = v.players.filter((id) => id !== me);
  const isSpy = !!v.card?.spy;
  if (v.phase === 'talk') {
    const st = m.step; st.n ||= 0;
    if (st.n >= 3 || now() < (st.next || 0)) return null;
    st.n++; st.next = now() + rnd(15e3, 28e3);
    return {
      say: (isSpy ? pick(SPYTALK) : pick(TALK)).replace('{cat}', v.cat),
      ai: { task: isSpy
        ? `أنت «برّا السالفة» وما تعرف الكلمة، تعرف التصنيف بس: ${v.cat}. اقرأ الشات وخمّن وش الكلمة، وقل تلميح غامض يخليك تبان إنك تعرفها بدون ما تنكشف. رجّع {"say":"..."}`
        : `الكلمة السرية «${v.card.word}» (التصنيف ${v.cat}). قل تلميح ذكي قصير يثبت إنك تعرفها بدون ما تقولها ولا تسهّلها على اللي برّا السالفة. إذا أحد كلامه غريب ممكن تلمّح إنك شاك فيه. رجّع {"say":"..."}`,
      parse: (o) => (o.say && (isSpy || !norm(o.say).includes(norm(v.card.word))) ? { say: String(o.say) } : null) },
    };
  }
  if (v.phase === 'vote' && !v.myVote) {
    const spoke = talkers(c, m.t0);
    const quiet = others.filter((id) => !spoke.has(id));
    const target = top(mentions(c, others, m.t0), others) || (quiet.length && chance(0.5) ? pick(quiet) : pick(others));
    return {
      a: { type: 'vote', target },
      ai: { task: `${isSpy ? 'أنت برّا السالفة، صوّت على أحد عشان تبعد الشك عنك.' : `الكلمة «${v.card.word}». صوّت على اللي كلامه يبيّن إنه ما يعرف الكلمة.`} الخيارات: ${others.map((id) => `${id}=${c.nm(id)}`).join('، ')}. رجّع {"vote":"<id>","say":"سبب قصير (اختياري)"}`,
        parse: (o) => (others.includes(o.vote) ? { a: { type: 'vote', target: o.vote }, say: o.say ? String(o.say) : undefined } : null) },
    };
  }
  if (v.phase === 'guess' && v.options) {
    const text = norm(c.chat.map((x) => x.text).join(' '));
    const hits = v.options.map((w) => text.split(norm(w)).length - 1);
    const best = Math.max(...hits);
    const word = best > 0 ? v.options[hits.indexOf(best)] : pick(v.options);
    return {
      a: { type: 'guess', word },
      ai: { task: `انكشفت! خمّن الكلمة السرية من تلميحات الشات. الخيارات: ${v.options.join('، ')}. رجّع {"word":"..."}`,
        parse: (o) => (v.options.includes(o.word) ? { a: { type: 'guess', word: o.word } } : null) },
    };
  }
  return null;
};

P.quiz = (c) => {
  const { v } = c;
  if (v.phase !== 'q' || !v.inGame || v.myAnswer != null) return null;
  if (chance(0.4)) return null; // بعضهم ياخذ وقته
  const q = QUIZ.find((x) => x[0] === v.q);
  const right = q ? v.options.indexOf(q[1][0]) : -1;
  const choice = right >= 0 && chance(0.62) ? right : pick([0, 1, 2, 3].filter((i) => i !== right));
  return { a: { type: 'answer', choice } };
};

P.fibbage = (c) => {
  const { v } = c;
  if (!v.inGame) return null;
  const truth = (FIB.find((x) => x[0] === v.q) || [])[1] || '';
  if (v.phase === 'write' && !v.myFake) {
    let text;
    if (/^\d+$/.test(truth)) { do text = String(Math.max(1, +truth + Math.round(rnd(-5, 9)))); while (text === truth); }
    else text = pick(FIB.filter((x) => !/^\d+$/.test(x[1]) && norm(x[1]) !== norm(truth)))[1];
    return { a: { type: 'write', text }, ai: { task: `السؤال: «${v.q}». اكتب كذبة مقنعة قصيرة (كلمة أو كلمتين) تكمّل الفراغ وتخدع الباقين يحسبونها الصح. لا تكتب الجواب الصحيح. رجّع {"text":"..."}`,
      parse: (o) => (o.text && norm(o.text) !== norm(truth) ? { a: { type: 'write', text: String(o.text).slice(0, 40) } } : null) } };
  }
  if (v.phase === 'vote' && v.myVote == null && v.options) {
    const ok = v.options.map((o, i) => (o.mine ? -1 : i)).filter((i) => i >= 0);
    const ti = v.options.findIndex((o) => norm(o.text) === norm(truth));
    return { a: { type: 'vote', index: ti >= 0 && ok.includes(ti) && chance(0.45) ? ti : pick(ok) } };
  }
  return null;
};

const firstL = (w) => norm(w).replace(/^ال/, '')[0];
P.codenames = (c) => {
  const { v, m, me } = c;
  if (v.winner) return null;
  const roles = v.roles || {};
  if (!v.me) {
    const size = { red: 0, blue: 0 };
    for (const r of Object.values(roles)) size[r.team]++;
    const team = size.red === size.blue ? pick(['red', 'blue']) : size.red < size.blue ? 'red' : 'blue';
    return { a: { type: 'setRole', team, role: 'agent' } };
  }
  const myTeam = v.me.team;
  const hasLeader = Object.values(roles).some((r) => r.team === myTeam && r.role === 'leader');
  if (v.me.role === 'agent' && !hasLeader && now() - m.t0 > 12e3 && !v.cards.some((x) => x.revealed)) return { a: { type: 'setRole', team: myTeam, role: 'leader' } };
  if (v.turn !== myTeam) return null;
  const open = v.cards.map((x, i) => ({ ...x, i })).filter((x) => !x.revealed);

  if (v.me.role === 'leader' && !v.clue) {
    const mine = open.filter((x) => x.team === myTeam);
    const bad = open.filter((x) => x.team !== myTeam);
    const onBoard = new Set(v.cards.map((x) => norm(x.w)));
    let best = null;
    for (const [clue, list] of Object.entries(CLUES)) {
      if (onBoard.has(norm(clue))) continue;
      const set = new Set(list.map(norm));
      const hits = open.filter((x) => set.has(norm(x.w)));
      if (hits.some((x) => x.team === 'bomb')) continue;
      const good = hits.filter((x) => x.team === myTeam).length;
      if (!good) continue;
      const opp = hits.filter((x) => x.team !== myTeam && x.team !== 'neutral').length;
      const score = good * 2 - opp * 3 - (hits.length - good - opp) + Math.random() * 0.5;
      if (!best || score > best.score) best = { clue, good, opp, score };
    }
    const fb = best ? { a: { type: 'clue', word: best.clue, count: best.opp ? 1 : Math.min(3, best.good) } } : null;
    return { ...fb, ai: { task: `أنت قائد الفريق ${myTeam === 'red' ? 'الأحمر' : 'الأزرق'}. كلماتك: ${mine.map((x) => x.w).join('، ')}. القنبلة: ${bad.filter((x) => x.team === 'bomb').map((x) => x.w).join('')}. كلمات الخصم: ${bad.filter((x) => x.team !== 'bomb' && x.team !== 'neutral').map((x) => x.w).join('، ')}. المحايد: ${bad.filter((x) => x.team === 'neutral').map((x) => x.w).join('، ')}.
أعط تلميح كلمة وحدة بدون مسافات (مو من كلمات اللوحة) يربط ٢ أو ٣ من كلماتك وبعيد عن القنبلة والخصم. رجّع {"word":"...","count":N}`,
      parse: (o) => { const w = String(o.word || '').trim(); const n = parseInt(o.count, 10); return w && !/\s/.test(w) && !v.cards.some((x) => norm(x.w) === norm(w)) && n >= 1 && n <= 4 ? { a: { type: 'clue', word: w.slice(0, 30), count: n } } : null; } },
      view: { ...v, cards: open } };
  }

  if (v.me.role === 'agent' && v.clue && v.guessesLeft > 0) {
    // إذا فيه عملاء بشر بالفريق، نعطيهم فرصة أول
    const humanAgents = Object.entries(roles).some(([id, r]) => r.team === myTeam && r.role === 'agent' && !c.room.players.get(id)?.bot);
    if (humanAgents && now() - m.keyAt < 25e3) return null;
    const st = m.step; st.g ||= 0;
    if (st.g >= v.clue.count) return { a: { type: 'endTurn' } };
    const known = clueList(v.clue.word);
    let cand = known ? open.filter((x) => known.includes(norm(x.w))) : [];
    if (!known && !humanAgents && st.g === 0) cand = open;
    st.g++;
    const fb = cand.length ? { a: { type: 'reveal', index: pick(cand).i } } : { a: { type: 'endTurn' } };
    return { ...fb, ai: { task: `تلميح قائدكم «${v.clue.word}» رقم ${v.clue.count} (باقي لكم ${v.guessesLeft} محاولة، كشفت ${st.g - 1} لهالتلميح). اختر رقم i للبطاقة الأقرب للتلميح من البطاقات المفتوحة، أو -1 إذا الأحسن تنهون الدور. رجّع {"index":N}`,
      parse: (o) => { const i = parseInt(o.index, 10); return i === -1 ? { a: { type: 'endTurn' } } : open.some((x) => x.i === i) ? { a: { type: 'reveal', index: i } } : null; } },
      view: { me: v.me, clue: v.clue, log: v.log, cards: open.map(({ w, i }) => ({ w, i })) } };
  }
  return null;
};

P.court = (c) => {
  const { v, m, me } = c;
  if (!v.inGame) return null;
  const role = me === v.pros ? 'pros' : me === v.def ? 'def' : (v.wits || []).includes(me) ? 'wit' : 'jury';
  if (v.phase === 'trial' && role !== 'jury' && v.cards) {
    const st = m.step; st.i ||= 0;
    if (st.i >= v.cards.length || now() < (st.next || 0)) return null;
    const card = String(v.cards[st.i]?.text || v.cards[st.i]);
    st.i++; st.next = now() + rnd(7e3, 12e3);
    const pre = { pros: '🧑‍⚖️ عندي دليل: ', def: '🙋 عذري: ', wit: '👁️ أنا شفت: ' }[role];
    const aim = role === 'pros' ? 'تقنع المحلفين إن المتهم مذنب' : role === 'def' ? 'تقنع المحلفين إنك بريء' : `تشهد بطريقة تخلي المحلفين يحكمون «${v.mySide === 'guilty' ? 'مذنب' : 'بريء'}» بدون ما تبيّن إن عندك جهة`;
    return { say: pre + card, ai: { task: `القضية: «${v.crime}». ورقتك: «${card}». قل جملة وحدة قوية ومضحكة شوي ${aim}. رجّع {"say":"..."}`, parse: (o) => (o.say ? { say: String(o.say) } : null) } };
  }
  if (v.phase === 'verdict' && (v.jury || []).includes(me) && !v.myVote) {
    const said = (id) => c.chat.filter((x) => x.by === id && x.t >= m.t0).length;
    const lean = said(v.pros) - said(v.def) + rnd(-1.5, 1.5);
    return { a: { type: 'vote', v: lean > 0 ? 'guilty' : 'innocent' }, ai: { task: `أنت محلّف بقضية «${v.crime}». المدعي: ${c.nm(v.pros)}، المتهم: ${c.nm(v.def)}. احكم حسب الكلام اللي بالشات. رجّع {"v":"guilty أو innocent","say":"تعليق قصير اختياري"}`,
      parse: (o) => (['guilty', 'innocent'].includes(o.v) ? { a: { type: 'vote', v: o.v }, say: o.say ? String(o.say) : undefined } : null) } };
  }
  return null;
};

const POS = ['فوق يمين', 'فوق بالنص', 'فوق يسار', 'بالنص يمين', 'بالنص تماماً', 'بالنص يسار', 'تحت يمين', 'تحت بالنص', 'تحت يسار'];
const COLN = { red: 'أحمر', green: 'أخضر', blue: 'أزرق', gold: 'ذهبي' };
P.witness = (c) => {
  const { v, m, me } = c;
  if (!v.inGame) return null;
  if (v.phase === 'watch' && v.scene) { m.r.scene = v.scene; return null; }
  if (v.phase === 'answer' && v.qs && !v.mine) {
    const sc = m.r.scene;
    const ans = v.qs.map((q, i) => {
      let right = null;
      if (sc && !v.isLiar) {
        if (i === 0) { const p = POS.findIndex((x) => q.q.includes(`اللي ${x}؟`)); right = p >= 0 ? sc[p].e : null; }
        if (i === 1) { const e = sc.find((x) => q.q.includes(x.e))?.e; right = e ? String(Math.min(4, sc.filter((x) => x.e === e).length)) : null; }
        if (i === 2) { const cell = sc.find((x) => q.q.includes(x.e)); right = cell ? COLN[cell.c] : null; }
      }
      if (right && chance(0.85)) return right;
      return i === 1 && !right ? pick(['1', '1', '2']) : pick(q.opts);
    });
    return { a: { type: 'answer', ans } };
  }
  if (v.phase === 'vote' && !v.myVote && v.answers) {
    const others = v.players.filter((id) => id !== me);
    const wrong = {};
    for (const id of others) wrong[id] = (v.answers[id] || [null, null, null]).filter((x, i) => x !== v.qs[i].a).length;
    const t = top(wrong, others) || pick(others);
    return { a: { type: 'vote', target: t }, say: chance(0.5) ? pick([`أجوبة ${c.nm(t)} تفضح 👀`, `متأكد إن ${c.nm(t)} برّا الجو`, `${c.nm(t)}… وش هالأجوبة؟ 😂`]) : undefined };
  }
  return null;
};

P.stocks = (c) => {
  const { v, me } = c;
  if (v.phase !== 'trade' || !v.inGame || v.mine) return null;
  const others = v.players.filter((id) => id !== me);
  if (!others.length) return null;
  const hot = [...others].sort((a, b) => (v.price[b] || 0) - (v.price[a] || 0))[0];
  const humans = others.filter((id) => !c.room.players.get(id)?.bot);
  const vote = humans.length && chance(0.7) ? pick(humans) : pick(others);
  return { a: { type: 'pick', vote, stock: chance(0.6) ? hot : pick(others), pct: pick([10, 25, 25, 50]) } };
};

const LINKS = {
  'بحر|صحراء': ['رمل', 'سفر'], 'قهوة|ليل': ['سهر'], 'دموع|مطار': ['وداع'], 'جدة|جوال': ['اتصال'], 'عيد|فلوس': ['عيدية'],
  'مدرسة|نوم': ['صباح'], 'سيارة|مطر': ['غسيل'], 'جبل|شاي': ['كشتة'], 'زعل|كورة': ['خسارة'], 'تعب|عرس': ['رقص'],
  'رمضان|مطبخ': ['فطور'], 'ذهب|صقر': ['غالي'], 'خيمة|شتاء': ['برد'], 'دوام|زحمة': ['صباح'], 'شمس|كتاب': ['نور'],
  'حلم|طيارة': ['سفر'], 'بيت|نخلة': ['حوش'], 'بر|نار': ['شبة'], 'أطفال|ثلج': ['لعب'], 'سوق|ليل': ['زحمة'],
  'جدة|رياض': ['سفر'], 'ضحك|سفر': ['ربع'], 'بحر|قمر': ['ليل'], 'عشاء|مسلسل': ['رمضان'],
};
P.mind = (c) => {
  const { v } = c;
  if (v.phase !== 'write' || !v.inGame || v.mine) return null;
  const k = [...v.pair].sort().join('|');
  const word = LINKS[k] && chance(0.7) ? pick(LINKS[k]) : pick(['سفر', 'ليل', 'ذكريات', 'ربع', 'وناسة', 'صيف']);
  return { a: { type: 'word', word }, ai: { task: `الكلمتين: «${v.pair[0]}» و«${v.pair[1]}». اكتب كلمة وحدة تربطهم ويكتبها أغلب الناس (هدفك تطابق الباقين، فاختار الأشهر مو الأذكى). لا تكتب وحدة من الكلمتين. رجّع {"word":"..."}`,
    parse: (o) => { const w = String(o.word || '').trim().split(/\s+/)[0]; return w && !v.pair.some((x) => norm(x) === norm(w)) ? { a: { type: 'word', word: w } } : null; } } };
};

P.box = (c) => {
  const { v, m, me } = c;
  if (v.phase !== 'play' || !v.inGame || v.iSolved || v.wrongLeft <= 0) return null;
  const others = v.players.filter((id) => id !== me);
  const st = m.r; st.tried ||= [];
  // تحالف: نرد الجميل لاللي أرسل لنا، أو نبدأ مع واحد (مرتين بالجولة بالكثير)
  if ((v.sentTo || []).length < 2 && chance(0.35)) {
    const back = (v.got || []).map((g) => g.from).filter((id) => !(v.sentTo || []).includes(id));
    const to = back[0] || ((v.sentTo || []).length === 0 ? pick(others) : null);
    if (to) return { a: { type: 'hint', to } };
  }
  const facts = [v.myFact, ...(v.public || []), ...(v.got || []).map((g) => g.text)].filter(Boolean);
  const scored = THINGS.filter((t) => !st.tried.includes(t.n)).map((t) => ({ t, s: facts.filter((f) => t.at.includes(f)).length })).sort((a, b) => b.s - a.s);
  if (!scored.length || !scored[0].s) return null;
  const unique = !scored[1] || scored[1].s < scored[0].s;
  const late = v.remainMs < 45e3;
  if ((unique && scored[0].s >= 2) || (unique && late) || (late && v.remainMs < 15e3)) {
    if (!chance(0.5)) return null;
    st.tried.push(scored[0].t.n);
    return { a: { type: 'guess', word: scored[0].t.n } };
  }
  return null;
};

// ---------- المحرّك ----------
const keyOf = (gid, v) => `${gid}|${v.phase ?? ''}|${v.n ?? v.round ?? ''}|${v.turn ?? ''}|${v.clue?.word ?? ''}`;
const ENDS = ['end', 'reveal', 'result', 'report'];

function say(room, bot, text) {
  text = String(text || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 140);
  if (!text) return;
  room.chat ||= [];
  room.chat.push({ n: (room.chatN = (room.chatN || 0) + 1), by: bot.id, text, t: now() });
  if (room.chat.length > 40) room.chat.shift();
}

function apply(room, bot, plan, coreAction) {
  let ok = false;
  if (plan.say) { say(room, bot, plan.say); ok = true; }
  if (plan.a && !coreAction(room, bot, { type: 'game', a: plan.a })) ok = true;
  if (plan.core && !coreAction(room, bot, plan.core)) ok = true;
  return ok;
}

async function runAi(room, bot, plan, c, coreAction) {
  bot.busy = true;
  const key = bot.mem.key;
  try {
    const names = Object.fromEntries([...room.players.values()].map((p) => [p.id, p.name]));
    const out = await brain.think({ name: bot.name, game: c.G.name, rules: c.G.rules, view: { ...(plan.view || c.v), players_names: names, my_id: bot.id }, chat: c.chat.slice(-14), task: plan.ai.task });
    let p2 = null;
    try { p2 = out ? plan.ai.parse(out) : null; } catch { p2 = null; }
    if (!room.game || !room.players.has(bot.id)) return;
    const v = c.G.view(room, room.game.s, bot);
    if (keyOf(c.gid, v) !== key) return; // الدنيا تغيّرت وهو يفكر
    if (apply(room, bot, p2 || plan, coreAction)) room.update();
  } catch (e) { console.warn('bot ai:', e.message); }
  finally { bot.busy = false; }
}

function tick(room, { GAMES, coreAction }) {
  if (!room.game) return;
  const gid = room.game.id, G = GAMES[gid], s = room.game.s;
  const brainOn = brain.enabled();
  let changed = false;
  for (const bot of [...room.players.values()]) {
    if (!bot.bot || bot.busy || now() < (bot.nextAt || 0)) continue;
    bot.nextAt = now() + rnd(900, 2200);
    let v;
    try { v = G.view(room, s, bot); } catch { continue; }
    if (!bot.mem || bot.mem.gid !== gid) bot.mem = { gid, t0: now(), r: {} };
    const m = bot.mem;
    const key = keyOf(gid, v);
    const rk = `${v.n ?? v.round ?? ''}`;
    if (m.rk !== rk) { m.rk = rk; m.r = {}; }
    if (m.key !== key) {
      m.key = key; m.keyAt = now(); m.step = {}; m.think = rnd(2500, 6500);
      if ((ENDS.includes(v.phase) || v.winner) && chance(0.3)) { coreAction(room, bot, { type: 'react', e: pick(['😂', '🔥', '👏', '😱']) }); changed = true; }
    }
    if (now() - m.keyAt < m.think) continue; // يفكر شوي مثل البشر
    // البوت صاحب الغرفة (لو البشر طلعوا) يمشّي اللعبة
    if (room.hostId === bot.id && ENDS.includes(v.phase) && v.phase !== 'end' && now() - m.keyAt > 9e3) { coreAction(room, bot, { type: 'game', a: { type: 'next' } }); changed = true; continue; }
    if (room.hostId === bot.id && gid === 'spy' && v.phase === 'talk' && now() - m.keyAt > 75e3) { coreAction(room, bot, { type: 'game', a: { type: 'startVote' } }); changed = true; continue; }
    let plan = null;
    try { plan = P[gid]?.(ctxOf(room, bot, v, m, G, gid)); } catch (e) { console.warn('bot:', gid, e.message); }
    if (!plan) continue;
    if (plan.ai && brainOn && brain.ready()) { runAi(room, bot, plan, ctxOf(room, bot, v, m, G, gid), coreAction); continue; }
    changed = apply(room, bot, plan, coreAction) || changed;
  }
  if (changed) room.update();
}

module.exports = { NAMES, tick, say, brainOn: () => brain.enabled() };
