// شاشات الألعاب — كل لعبة تاخذ اللي يرسله السيرفر لهذا اللاعب بس وتعرضه
const J = (a) => esc(JSON.stringify(a));
const notIn = '<div class="card center mute">⏳ اللعبة بدأت قبل لا تدخل — بتلعب معهم الجولة الجاية</div>';

// ===== الشيفرة =====
GAME_UI.codenames = (v) => {
  const TEAM = { red: 'الأحمر', blue: 'الأزرق' };
  const me = v.me;
  const team = (t) => {
    const ids = Object.keys(v.roles).filter((id) => v.roles[id].team === t);
    const leader = ids.find((id) => v.roles[id].role === 'leader');
    const agents = ids.filter((id) => v.roles[id].role === 'agent');
    return `<div class="cn-team ${t}"><span class="cnt">${v.left[t]}</span><b>${TEAM[t]}</b>
      <div>🎖️ ${leader ? pname(leader) : '<span class="mute">بدون قائد</span>'}</div>
      <div class="mute">${agents.map(pname).join('، ') || '—'}</div>
      <div class="row"><button class="btn" onclick='act(${J({ type: 'setRole', team: t, role: 'agent' })})'>عميل</button>
      <button class="btn" onclick='act(${J({ type: 'setRole', team: t, role: 'leader' })})' ${leader && leader !== state.me.id ? 'disabled' : ''}>قائد</button></div></div>`;
  };
  const myTurn = me && me.team === v.turn;
  const canGuess = !v.winner && v.clue && myTurn && me.role === 'agent';
  let status, controls = '';
  if (v.winner) { status = `🏆 فاز الفريق <span style="color:var(--${v.winner})">${TEAM[v.winner]}</span>!`; controls = hostBtn('جولة جديدة', { type: 'again' }); }
  else if (!me) status = '👆 اختر فريقك ودورك';
  else if (!v.clue) {
    status = `دور <span style="color:var(--${v.turn})">${TEAM[v.turn]}</span> — بانتظار تلميح القائد`;
    if (myTurn && me.role === 'leader') {
      status = 'دورك يا قائد! اكتب تلميحك 👇';
      controls = `<form class="clue-form" onsubmit="event.preventDefault();act({type:'clue',word:$('cw').value,count:$('cc').value});$('cw').value=''">
        <input id="cw" placeholder="كلمة التلميح" maxlength="30" required><input id="cc" type="number" min="1" max="9" value="1" required>
        <button class="btn ${v.turn}">أرسل</button></form>`;
    }
  } else {
    status = `«${esc(v.clue.word)}» — ${v.clue.count} <span class="mute" style="font-size:14px">(باقي ${v.guessesLeft})</span>`;
    if (myTurn) controls = `<button class="btn big" onclick="act({type:'endTurn'})">إنهاء الدور</button>`;
    if (canGuess) status += '<div class="mute" style="font-size:14px">اضغط على كلمة</div>';
  }
  const cards = v.cards.map((c, i) => {
    let cls = 'w';
    if (c.revealed) cls += ` r ${c.team}`; else if (c.team && c.team !== 'neutral') cls += ` h-${c.team}`;
    const click = canGuess && !c.revealed;
    return `<div class="${cls}${click ? ' click' : ''}" ${click ? `onclick="act({type:'reveal',index:${i}})"` : ''}>${c.revealed && c.team === 'bomb' ? '💣' : esc(c.w)}</div>`;
  }).join('');
  return `<div class="cn-teams">${team('red')}${team('blue')}</div>
    <div class="status" style="color:${v.clue && !v.winner ? `var(--${v.turn})` : 'inherit'}">${status}</div>
    <div class="board">${cards}</div><div style="margin-top:10px">${controls}</div>
    <div class="card log" style="margin-top:12px">${v.log.slice().reverse().map(esc).join('<br>')}</div>`;
};

// ===== برّا السالفة =====
GAME_UI.spy = (v) => {
  if (!v.inGame) return notIn;
  const card = v.card.spy
    ? `<div class="big-card"><div class="lbl">التصنيف: ${esc(v.cat)}</div><div class="val">🕵️ أنت برّا السالفة!</div><div class="mute">حاول تعرف الكلمة بدون ما تنكشف</div></div>`
    : `<div class="big-card"><div class="lbl">التصنيف: ${esc(v.cat)}</div><div class="val">${esc(v.card.word)}</div><div class="mute">لا تفضحها! 🤫</div></div>`;
  const others = v.players.filter((id) => id !== state.me.id);
  if (v.phase === 'talk') return `${card}
    <div class="card center">🎤 يبدأ بالسؤال: <b>${pname(v.first)}</b><br><span class="mute">كل واحد يسأل اللي بعده سؤال عن الكلمة</span></div>
    ${hostBtn('🗳️ ابدأ التصويت', { type: 'startVote' })}`;
  if (v.phase === 'vote') return `<div class="status">🗳️ مين برّا السالفة؟</div>
    <p class="center mute">صوّت ${v.voted} من ${v.players.length}${v.myVote ? ' — تقدر تغيّر صوتك لين يخلص الكل' : ''}</p>
    <div class="choices two">${others.map((id) => `<button class="choice ${v.myVote === id ? 'sel' : ''}" onclick='act(${J({ type: 'vote', target: id })})'>${pname(id)}</button>`).join('')}</div>`;
  if (v.phase === 'guess') return v.options
    ? `<div class="status">😱 انكشفت! آخر فرصة: وش الكلمة؟</div><div class="choices two">${v.options.map((w) => `<button class="choice" onclick='act(${J({ type: 'guess', word: w })})'>${esc(w)}</button>`).join('')}</div>`
    : `<div class="big-card"><div class="lbl">انكشف اللي برّا السالفة</div><div class="val">🕵️ ${pname(v.spy)}</div><div class="mute">يحاول يخمّن الكلمة الحين…</div></div>`;
  const res = {
    wrong: `😈 ${pname(v.spy)} نجا! صوّتوا على شخص غلط (+2 له)`,
    tie: `😈 تعادل التصويت و${pname(v.spy)} نجا! (+2 له)`,
    spyGuessed: `🎯 انكشف ${pname(v.spy)} بس عرف الكلمة! (+1 له)`,
    caught: `🎉 مسكتوه! ${pname(v.spy)} خمّن «${esc(v.guess)}» وغلط (+1 للكل)`,
    left: '🚪 اللي برّا السالفة طلع من الغرفة',
  }[v.result];
  return `<div class="big-card"><div class="lbl">الكلمة كانت</div><div class="val">${esc(v.word)}</div><div>${res}</div></div>
    ${v.voteCount ? `<div class="card"><h3>الأصوات</h3>${Object.entries(v.voteCount).map(([id, n]) => `${pname(id)}: ${n}`).join('<br>')}</div>` : ''}
    ${hostBtn('جولة جديدة 🔄', { type: 'again' })}`;
};

// ===== المافيا =====
GAME_UI.mafia = (v) => {
  if (!v.inGame) return notIn;
  const me = v.me;
  const roleCard = `<div class="big-card" style="padding:16px"><div class="lbl">دورك السري</div><div class="val" style="font-size:30px">${me.emoji} ${me.name}</div>
    ${v.mates?.length ? `<div class="mute">زملاءك بالمافيا: ${v.mates.map(pname).join('، ')}</div>` : ''}
    ${!me.alive && v.phase !== 'end' ? '<div style="color:var(--red)">☠️ أنت ميت — لا تتكلم!</div>' : ''}</div>`;
  const checks = v.checks && Object.keys(v.checks).length
    ? `<div class="card"><h3>🔍 تحقيقاتك</h3>${Object.entries(v.checks).map(([id, m]) => `${pname(id)}: ${m ? '🔪 مافيا!' : '✅ بريء'}`).join('<br>')}</div>` : '';
  const log = `<div class="card log">${v.log.slice().reverse().map(esc).join('<br>')}</div>`;
  if (v.phase === 'end') return `<div class="big-card"><div class="val">${v.winner === 'town' ? '🎉 فاز أهل البلد' : '🔪 فازت المافيا'}</div></div>
    <div class="card"><h3>الأدوار</h3>${Object.entries(v.roles).map(([id, r]) => `${pname(id)}: ${{ mafia: '🔪 مافيا', doctor: '💉 طبيب', detective: '🔍 محقق', citizen: '🙂 مواطن' }[r]}`).join('<br>')}</div>
    ${hostBtn('لعبة جديدة 🔄', { type: 'again' })}${log}`;
  const list = (type, filter) => v.alive.filter(filter).map((id) => `<button class="choice ${v.myChoice === id ? 'sel' : ''}" ${type === 'night' && v.myChoice ? 'disabled' : ''} onclick='act(${J({ type, target: id })})'>${pname(id)}</button>`).join('');
  let body;
  if (!me.alive) body = `<div class="status">👻 تتفرج… ${v.phase === 'night' ? '🌙 الليل' : '☀️ النهار'}</div>`;
  else if (v.phase === 'night') {
    body = `<div class="status">🌙 الليلة ${v.round}</div><p class="center">${{ mafia: 'اختر ضحية الليلة', doctor: 'اختر شخص تحميه (تقدر تحمي نفسك)', detective: 'اختر شخص تحقق فيه', citizen: 'اختر شخص تشك فيه' }[me.role]}</p>
      <div class="choices two">${list('night', (id) => (me.role === 'doctor' || id !== state.me.id) && !(me.role === 'mafia' && v.mates.includes(id)))}</div>
      ${v.myChoice ? '<p class="center mute">✅ تم — انتظر الباقين وغطّ جوالك</p>' : ''}`;
  } else {
    body = `${v.news ? `<div class="big-card" style="padding:16px"><div style="font-size:20px">${esc(v.news)}</div></div>` : ''}
      <div class="status">☀️ تناقشوا وبعدين صوّتوا: مين نطرد؟</div><p class="center mute">صوّت ${v.done} من ${v.alive.length} — تقدر تغيّر صوتك</p>
      <div class="choices two">${list('vote', (id) => id !== state.me.id)}
      <button class="choice ${v.myChoice === 'skip' ? 'sel' : ''}" onclick="act({type:'vote',target:'skip'})">⏭️ تخطي</button></div>`;
  }
  return roleCard + body + checks + `<div class="card mute">الأحياء: ${v.alive.map(pname).join('، ')}${v.dead.length ? `<br>الأموات: ${v.dead.map(pname).join('، ')}` : ''}</div>` + log;
};

// ===== مسابقة السرعة =====
GAME_UI.quiz = (v) => {
  if (v.phase === 'end') return `<div class="big-card"><div class="val">🏁 خلصت المسابقة</div></div><div class="card">${rankList(v.pts, Object.keys(v.pts).length ? state.players.map((p) => p.id) : [])}</div>${hostBtn('مسابقة جديدة 🔄', { type: 'again' })}`;
  const head = `<div class="mute center">سؤال ${v.n} من ${v.total}</div><div class="big-card" style="padding:20px"><div style="font-size:22px;font-weight:800">${esc(v.q)}</div></div>`;
  if (v.phase === 'q') {
    return `${head}<div class="timer"><div data-remain="${v.remainMs}" data-total="20000" style="width:${v.remainMs / 200}%"></div></div>
      <p class="center mute">⏱️ <span id="secs">${Math.ceil(v.remainMs / 1000)}</span> ثانية — جاوب ${v.answered} من ${v.count}</p>
      ${!v.inGame ? notIn : `<div class="choices two">${v.options.map((o, i) => `<button class="choice c${i} ${v.myAnswer === i ? 'sel' : ''}" ${v.myAnswer !== null ? 'disabled' : ''} onclick="act({type:'answer',choice:${i}})">${esc(o)}</button>`).join('')}</div>`}
      ${v.myAnswer !== null ? '<p class="center">✅ جاوبت! انتظر الباقين</p>' : ''}`;
  }
  const mine = v.gained[state.me.id];
  return `${head}<div class="choices two">${v.options.map((o, i) => `<button class="choice ${i === v.answer ? 'ok' : v.myAnswer === i ? 'bad' : ''}" disabled>${esc(o)}
      <small>${Object.keys(v.picks).filter((id) => v.picks[id] === i).map(pname).join('، ')}</small></button>`).join('')}</div>
    <div class="status" style="margin-top:12px">${mine ? `🎉 صح! +${mine}` : v.myAnswer === null ? '⌛ ما لحقت' : '❌ خطأ'}</div>
    <div class="card">${rankList(v.pts, state.players.map((p) => p.id))}</div>${hostBtn(v.n < v.total ? 'السؤال اللي بعده ⬅' : 'النتيجة النهائية 🏁', { type: 'next' })}`;
};

// ===== بلّفها =====
GAME_UI.fibbage = (v) => {
  const q = `<div class="mute center">جولة ${v.n} من ${v.total}</div><div class="big-card" style="padding:20px"><div style="font-size:21px;font-weight:800">${esc(v.q).replace('___', '<span style="color:var(--gold)">_____</span>')}</div></div>`;
  const waiting = (done) => `<p class="center mute">باقي: ${v.players.filter((id) => !done.includes(id)).map(pname).join('، ') || '—'}</p>`;
  if (v.phase === 'end') return `<div class="big-card"><div class="val">🏁 النتيجة</div></div><div class="card">${rankList(v.pts, v.players)}</div>${hostBtn('لعبة جديدة 🔄', { type: 'again' })}`;
  if (!v.inGame && v.phase !== 'reveal') return q + notIn;
  if (v.phase === 'write') return q + (v.myFake
    ? `<div class="card center">✅ كذبتك: <b>${esc(v.myFake)}</b><br><span class="mute">تقدر تعدّلها لين يخلص الكل</span></div>` : '<p class="center">✍️ اكتب إجابة كذب مقنعة:</p>') +
    `<form class="row" onsubmit="event.preventDefault();act({type:'write',text:$('fk').value});$('fk').value=''"><input id="fk" maxlength="40" placeholder="كذبتك هنا" autocomplete="off"><button class="btn gold" style="flex:none">أرسل</button></form>${waiting(v.wrote)}`;
  if (v.phase === 'vote') return q + `<p class="center">🤔 وش الإجابة الصحيحة؟</p><div class="choices">${v.options.map((o, i) =>
    `<button class="choice ${v.myVote === i ? 'sel' : ''}" ${o.mine || v.myVote !== null ? 'disabled' : ''} onclick="act({type:'vote',index:${i}})">${esc(o.text)}${o.mine ? '<small>(كذبتك)</small>' : ''}</button>`).join('')}</div>${waiting(v.voted)}`;
  const mine = v.gained[state.me.id];
  return q + `<div class="choices">${v.options.map((o) => `<div class="choice ${o.truth ? 'ok' : ''}">${esc(o.text)}
      <small>${o.truth ? '✅ الحقيقة' : `🤥 كذبة ${o.owners.map(pname).join(' و')}`}${o.voters.length ? ` — اختارها: ${o.voters.map(pname).join('، ')}` : ''}</small></div>`).join('')}</div>
    <div class="status" style="margin-top:12px">${mine ? `+${mine} لك 🎉` : 'ولا نقطة هالجولة 😅'}</div>
    <div class="card">${rankList(v.pts, v.players)}</div>${hostBtn(v.n < v.total ? 'الجولة اللي بعدها ⬅' : 'النتيجة النهائية 🏁', { type: 'next' })}`;
};

const allIds = () => state.players.map((p) => p.id);
const endScreen = (title, v) => `<div class="big-card"><div class="val">${title}</div></div><div class="card">${rankList(v.pts, allIds())}</div>${hostBtn('جولة جديدة 🔄', { type: 'again' })}`;
const nextBtn = (v, label) => hostBtn(v.n < v.total ? label : 'النتيجة النهائية 🏁', { type: 'next' });

const tbar = (v, label = 'ثانية') => v.remainMs ? `<div class="timer"><div data-remain="${v.remainMs}" data-total="${v.totalMs}" style="width:${(v.remainMs / v.totalMs) * 100}%"></div></div><p class="center mute">⏱️ <span id="secs">${Math.ceil(v.remainMs / 1000)}</span> ${label}</p>` : '';
const roundHead = (v) => `<div class="mute center">جولة ${v.n} من ${v.total}</div>`;
const gainLine = (g) => { const n = (g || {})[state.me.id]; return `<div class="status">${n ? `+${n} لك 🎉` : 'ولا نقطة هالجولة 😅'}</div>`; };
const pick1 = (list, cur, fn, label = pname) => list.map((id) => `<button class="choice ${cur === id ? 'sel' : ''}" onclick="${fn}('${id}')">${label(id)}</button>`).join('');

// ===== المهمة السرية =====
let accSus = null, accVic = null;
const setSus = (id) => { accSus = id; render(); };
const setVic = (id) => { accVic = id; render(); };
const accuse = () => { if (!accSus || !accVic) return toast('اختر المشتبه والضحية'); act({ type: 'accuse', suspect: accSus, victim: accVic }); accSus = accVic = null; };
const misText = (t, target) => esc(t).replace('{t}', `<b class="gold-t">${esc(pname(target))}</b>`);
GAME_UI.mission = (v) => {
  const log = v.log.slice().reverse().map((e) => `<div>${e.k === 'done' ? `✅ <b>${pname(e.by)}</b> نفّذ مهمته: ${misText(e.text, e.target)}`
    : e.k === 'caught' ? `🕵️ <b>${pname(e.by)}</b> كشف <b>${pname(e.suspect)}</b> وهو يحاول: ${misText(e.text, e.target)}`
    : `❌ <b>${pname(e.by)}</b> اتهم <b>${pname(e.suspect)}</b> غلط`}</div>`).join('');
  const logBox = log ? `<div class="card log">${log}</div>` : '';
  if (v.phase === 'end') return endScreen('🏁 خلصت المهمات', v) + logBox;
  if (!v.inGame) return notIn + logBox;
  const others = v.players.filter((id) => id !== state.me.id);
  return `<div class="big-card mission-card"><div class="lbl">🎯 مهمتك السرية رقم ${v.mine.n}</div><div class="val" style="font-size:24px">${misText(v.mine.text, v.mine.target)}</div></div>
    <div class="choices two"><button class="btn gold" onclick="act({type:'done'})">نفّذتها ✅</button><button class="btn small" onclick="act({type:'swap'})">غيّرها (-١) 🔁</button></div>
    <details class="card acc"${accSus ? ' open' : ''}><summary>🕵️ أتهم أحد يحاول فيني أو بغيري</summary>
      <p class="mute">مين المشتبه؟</p><div class="choices two">${pick1(others, accSus, 'setSus')}</div>
      <p class="mute">وعلى مين يسوي المهمة؟</p><div class="choices two">${pick1(v.players.filter((id) => id !== accSus), accVic, 'setVic')}</div>
      <button class="btn gold" onclick="accuse()" ${v.coolMs ? 'disabled' : ''}>${v.coolMs ? `استنى ${Math.ceil(v.coolMs / 1000)} ث` : 'أتهم! (صح +٢ / غلط -١)'}</button></details>
    <div class="card">${rankList(v.pts, v.players)}</div>${hostBtn('أنهِ اللعبة 🏁', { type: 'finish' })}${logBox}`;
};

// ===== المحكمة =====
const ROLE = { def: ['🙋', 'المتهم', 'دافع عن نفسك بأعذارك'], pros: ['🧑‍⚖️', 'المدعي العام', 'اتهمه بأدلتك وقنع المحلّفين'], wit: ['👁️', 'الشاهد', 'اشهد بأسلوب يخدم جهتك السرية'], jury: ['🪑', 'محلّف', 'اسمع وبعدين احكم'] };
GAME_UI.court = (v) => {
  if (v.phase === 'end') return endScreen('🏁 رُفعت الجلسة', v);
  const me = state.me.id;
  const role = me === v.def ? 'def' : me === v.pros ? 'pros' : v.wits.includes(me) ? 'wit' : v.jury.includes(me) ? 'jury' : null;
  const crime = `${roundHead(v)}<div class="big-card"><div class="lbl">⚖️ القضية رقم ${v.n}: <b>${pname(v.def)}</b> متهم بأنه</div><div class="val" style="font-size:22px">${esc(v.crime)}</div></div>`;
  const cast = `<div class="card mute">🧑‍⚖️ المدعي: <b>${pname(v.pros)}</b> · 👁️ ${v.wits.length > 1 ? 'الشهود' : 'الشاهد'}: <b>${v.wits.map(pname).join(' و')}</b> · 🪑 المحلّفين: ${v.jury.map(pname).join('، ')}</div>`;
  const myCard = role ? `<div class="card role-card"><b>${ROLE[role][0]} دورك: ${ROLE[role][1]}</b> — <span class="mute">${ROLE[role][2]}</span>
    ${v.mySide ? `<div class="status">جهتك السرية: ${v.mySide === 'guilty' ? '🔴 ورّطه (مذنب)' : '🟢 برّئه (بريء)'}</div>` : ''}
    ${v.cards ? `<ul>${v.cards.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}</div>` : notIn;
  if (v.phase === 'trial') return crime + myCard + tbar(v, 'ثانية للمرافعة') + `<p class="center">🗣️ ابدوا المحاكمة بالكلام: المدعي ← المتهم ← الشاهد</p>`
    + (state.me.isHost || role === 'def' || role === 'pros' ? `<button class="btn gold" onclick="act({type:'verdict'})">خلصنا المرافعة، للتصويت ⚖️</button>` : '') + cast;
  if (v.phase === 'verdict') return crime + (role === 'jury'
    ? `<p class="center">🪑 وش حكمك؟</p><div class="choices two"><button class="choice c0 ${v.myVote === 'guilty' ? 'sel' : ''}" onclick="act({type:'vote',v:'guilty'})">🔴 مذنب</button><button class="choice c1 ${v.myVote === 'innocent' ? 'sel' : ''}" onclick="act({type:'vote',v:'innocent'})">🟢 بريء</button></div>`
    : '<div class="status">🪑 المحلّفين يتشاورون…</div>') + `<p class="center mute">صوّت ${v.voted} من ${v.jury.length}</p>` + hostBtn('أعلن الحكم الحين', { type: 'close' }) + cast;
  const r = v.result;
  return crime + `<div class="big-card verdict ${r.guilty ? 'g' : 'i'}"><div class="val">${r.guilty ? '🔴 مذنب!' : '🟢 بريء!'}</div><div class="lbl">${r.g} مذنب · ${r.i} بريء</div></div>
    <div class="card">${v.wits.map((w) => `👁️ <b>${pname(w)}</b> كان سراً ${v.side[w] === 'guilty' ? '🔴 يورّطه' : '🟢 يبرّئه'}`).join('<br>')}</div>
    ${gainLine(v.gains)}<div class="card">${rankList(v.pts, allIds())}</div>${nextBtn(v, 'القضية اللي بعدها ⬅')}`;
};

// ===== شاهد الزور =====
let wSel = [null, null, null], wRound = 0;
const wPick = (q, o) => { wSel[q] = o; render(); };
const COLOR_N = { red: 'أحمر', green: 'أخضر', blue: 'أزرق', gold: 'ذهبي' };
const sceneGrid = (cells) => `<div class="scene">${cells.map((c) => `<div class="cell cl-${c.c}">${c.e}</div>`).join('')}</div>`;
GAME_UI.witness = (v) => {
  if (v.phase === 'end') return endScreen('🏁 انتهت الشهادات', v);
  if (wRound !== v.n) { wRound = v.n; wSel = [null, null, null]; }
  const head = roundHead(v);
  if (!v.inGame) return head + notIn;
  if (v.phase === 'watch') return head + (v.isLiar
    ? `<div class="big-card liar"><div class="val">🤫 أنت شاهد الزور</div><div class="lbl">ما تشوف المشهد… سوّ نفسك مركّز وجاوب بثقة!</div></div>`
    : `<div class="status">👀 احفظ المشهد!</div>${sceneGrid(v.scene)}`) + tbar(v);
  if (v.phase === 'answer') {
    if (v.mine) return head + `<div class="status">✅ أرسلت أجوبتك — انتظر الباقين (${v.done} من ${v.players.length})</div>` + tbar(v) + hostBtn('كفاية، للتصويت', { type: 'skip' });
    return head + (v.isLiar ? '<p class="center mute">🤫 خمّن بذكاء…</p>' : '') + v.qs.map((q, i) => `<div class="card"><b>${i + 1}. ${esc(q.q)}</b><div class="choices two ${i === 0 ? 'emo' : ''}">${q.opts.map((o) =>
      `<button class="choice ${wSel[i] === o ? 'sel' : ''}" onclick='wPick(${i},${J(o)})'>${esc(o)}</button>`).join('')}</div></div>`).join('')
      + `<button class="btn gold" ${wSel.includes(null) ? 'disabled' : ''} onclick='act({type:"answer",ans:wSel})'>أرسل أجوبتي</button>` + tbar(v);
  }
  const table = `<div class="card"><table class="ans"><tr><th></th>${v.qs.map((q, i) => `<th>س${i + 1}<br><small>${esc(q.a)}</small></th>`).join('')}</tr>${v.players.map((id) =>
    `<tr class="${v.liar === id ? 'liar-row' : ''}"><td>${pname(id)}${v.liar === id ? ' 🤥' : ''}</td>${v.qs.map((q, i) => { const a = (v.answers[id] || [])[i]; return `<td>${a == null ? '—' : `${esc(a)} ${a === q.a ? '✅' : '❌'}`}</td>`; }).join('')}</tr>`).join('')}</table></div>`;
  if (v.phase === 'vote') return head + table + `<p class="center">🕵️ مين شاهد الزور؟</p><div class="choices two">${pick1(v.players.filter((id) => id !== state.me.id), v.myVote, "((t)=>act({type:'vote',target:t}))")}</div>
    <p class="center mute">صوّت ${v.voted} من ${v.players.length}</p>${hostBtn('اكشف الحين', { type: 'skip' })}`;
  return head + `<div class="big-card ${v.caught ? '' : 'liar'}"><div class="val">${v.caught ? '🎯 انكشف!' : '😈 فلت!'}</div><div class="lbl">شاهد الزور كان <b>${pname(v.liar)}</b></div></div>`
    + sceneGrid(v.scene) + table + gainLine(v.gains) + `<div class="card">${rankList(v.pts, allIds())}</div>${nextBtn(v, 'الجولة اللي بعدها ⬅')}`;
};

// ===== بورصة الربع =====
let stk = { n: 0, vote: null, stock: null, pct: 25 };
const stkSet = (k, x) => { stk[k] = x; render(); };
const spark = (h) => {
  const max = Math.max(...h), min = Math.min(...h), w = 70, ht = 22;
  const pts = h.map((y, i) => `${h.length > 1 ? (i / (h.length - 1)) * w : w / 2},${max === min ? ht / 2 : ht - ((y - min) / (max - min)) * ht}`).join(' ');
  const up = h[h.length - 1] >= h[0];
  return `<svg class="spark" viewBox="-2 -2 ${w + 4} ${ht + 4}"><polyline points="${pts}" fill="none" stroke="${up ? '#3fb36b' : '#e0524a'}" stroke-width="2.2" stroke-linejoin="round"/></svg>`;
};
GAME_UI.stocks = (v) => {
  const me = state.me.id;
  if (stk.n !== v.n) stk = { n: v.n, vote: null, stock: null, pct: 25 };
  const board = `<div class="card"><table class="market">${[...v.players].sort((a, b) => v.price[b] - v.price[a]).map((id) => {
    const h = v.hist[id] || [10], prev = h[h.length - 2] ?? h[0], ch = h[h.length - 1] - prev;
    return `<tr class="${id === me ? 'me' : ''}"><td>${pname(id)}</td><td>${spark(h)}</td><td class="px">${v.price[id]}</td><td class="${ch > 0 ? 'up' : ch < 0 ? 'down' : 'mute'}">${ch > 0 ? '▲' : ch < 0 ? '▼' : '•'}${Math.abs(ch) || ''}</td><td class="mute">💰${v.cash[id]}</td></tr>`;
  }).join('')}</table></div>`;
  if (v.phase === 'end') return endScreen('🏁 قفل السوق — الأغنى يفوز', v) + board;
  const news = `${roundHead(v)}<div class="big-card news"><div class="lbl">📰 خبر السوق</div><div class="val" style="font-size:21px">${esc(v.news)}</div></div>`;
  const myCash = v.cash[me] != null ? `<div class="status">محفظتك: 💰 ${v.cash[me]}</div>` : '';
  if (v.phase === 'trade') {
    if (!v.inGame) return news + notIn + board;
    if (v.mine) return news + `<div class="status">✅ صفقتك مسجلة — صوتك لـ <b>${pname(v.mine.vote)}</b>${v.mine.pct ? ` واستثمرت ${v.mine.pct}% بسهم <b>${pname(v.mine.stock)}</b>` : ''}</div><p class="center mute">جاهز ${v.done} من ${v.players.length}</p>` + tbar(v) + hostBtn('سكّر السوق الحين', { type: 'close' }) + board;
    const others = v.players.filter((id) => id !== me);
    return news + myCash + tbar(v) + `<div class="card"><b>🗳️ مين ينطبق عليه الخبر؟</b><div class="choices two">${pick1(others, stk.vote, "((t)=>stkSet('vote',t))")}</div></div>
      <div class="card"><b>📈 بأي سهم تستثمر؟</b><div class="choices two">${pick1(others, stk.stock, "((t)=>stkSet('stock',t))", (id) => `${pname(id)} <small>${v.price[id]}</small>`)}</div>
      <div class="choices pcts">${[0, 10, 25, 50].map((p) => `<button class="choice ${stk.pct === p ? 'sel' : ''}" onclick="stkSet('pct',${p})">${p ? p + '%' : 'ولا شي'}</button>`).join('')}</div></div>
      <button class="btn gold wide" ${!stk.vote || (stk.pct && !stk.stock) ? 'disabled' : ''} onclick='act({type:"pick",vote:stk.vote,stock:stk.stock,pct:stk.pct})'>نفّذ الصفقة</button>` + board;
  }
  const r = v.report, d = r.deals[me];
  const top = Object.entries(r.votes).sort((a, b) => b[1] - a[1])[0];
  return news + (top ? `<div class="big-card"><div class="lbl">السوق قرر 📊</div><div class="val">${pname(top[0])} 🚀</div><div class="lbl">${top[1]} صوت</div></div>` : '')
    + (d ? `<div class="status">${d.pct ? `صفقتك بسهم ${pname(d.stock)}: ${d.profit >= 0 ? '🟢 +' : '🔴 '}${d.profit}` : 'ما استثمرت'}${d.bonus ? ` · أصوات عليك: +${d.bonus}` : ''}</div>` : '')
    + myCash + board + nextBtn(v, 'الخبر اللي بعده ⬅');
};

// ===== عقل واحد =====
GAME_UI.mind = (v) => {
  if (v.phase === 'end') return endScreen(v.jackpot ? '🎉 جاكبوت! صرتوا عقل واحد' : '🏁 خلصت الجولات', v);
  const pair = `${roundHead(v)}<div class="big-card mind-pair"><div class="val">${esc(v.pair[0])} <span class="plus">+</span> ${esc(v.pair[1])}</div><div class="lbl">وش الكلمة اللي تربطهم؟</div></div>`;
  if (v.phase === 'write') {
    if (!v.inGame) return pair + notIn;
    return pair + (v.mine ? `<div class="card center">✅ كلمتك: <b>${esc(v.mine)}</b><br><span class="mute">تقدر تغيّرها لين يخلص الكل</span></div>` : '')
      + `<form class="row" onsubmit="event.preventDefault();act({type:'word',word:$('mw').value});$('mw').value=''"><input id="mw" maxlength="20" placeholder="كلمة وحدة" autocomplete="off"><button class="btn gold" style="flex:none">أرسل</button></form>`
      + `<p class="center mute">كتب ${v.done} من ${v.of}</p>` + tbar(v) + hostBtn('اكشف الحين', { type: 'close' });
  }
  return pair + (v.jackpot ? '<div class="status">🎉 جاكبوت! الكل كتب نفس الكلمة</div>' : '')
    + `<div class="card">${v.groups.map((g) => `<div class="bar-row ${g.ids.length > 1 ? 'top' : ''}"><b>${esc(g.word)}</b> <span class="mute">×${g.ids.length}</span><div class="mute">${g.ids.map(pname).join('، ')}</div></div>`).join('') || 'محد كتب 😅'}</div>`
    + gainLine(v.gains) + (v.nextPair && !v.jackpot ? `<p class="center mute">الجولة الجاية: <b>${esc(v.nextPair[0])} + ${esc(v.nextPair[1])}</b></p>` : '')
    + `<div class="card">${rankList(v.pts, allIds())}</div>` + hostBtn(v.jackpot || v.n >= v.total ? 'النتيجة النهائية 🏁' : 'الجولة اللي بعدها ⬅', { type: 'next' });
};

// ===== الصندوق الأسود =====
GAME_UI.box = (v) => {
  if (v.phase === 'end') return endScreen('🏁 انفتحت كل الصناديق', v);
  const head = roundHead(v) + `<div class="big-card blackbox"><div class="val">${v.phase === 'reveal' ? `📦 ${esc(v.answer)}` : '📦 ؟؟؟'}</div><div class="lbl">${v.phase === 'reveal' ? 'هذا اللي كان بالصندوق' : 'وش اللي بالصندوق؟'}</div></div>`;
  const facts = `${v.myFact ? `<div class="card fact mine"><span class="lbl">🔒 معلومتك السرية</span><b>${esc(v.myFact)}</b></div>` : ''}
    ${v.got.map((h) => `<div class="card fact got"><span class="lbl">🤝 من ${pname(h.from)}</span><b>${esc(h.text)}</b></div>`).join('')}
    ${v.public.map((t) => `<div class="card fact pub"><span class="lbl">📢 للكل</span><b>${esc(t)}</b></div>`).join('')}`;
  const solved = v.solved.length ? `<p class="center">😎 عرفوه: ${v.solved.map(pname).join('، ')}</p>` : '';
  if (v.phase === 'play') {
    if (!v.inGame) return head + notIn + solved;
    const others = v.players.filter((id) => id !== state.me.id && !v.sentTo.includes(id));
    return head + facts + tbar(v) + solved + (v.iSolved ? '<div class="status">✅ عرفته! ساعد غيرك وخذ نقاط إذا عرفوه</div>' : v.wrongLeft > 0
      ? `<form class="row" onsubmit="event.preventDefault();act({type:'guess',word:$('bg').value});$('bg').value=''"><input id="bg" maxlength="30" placeholder="وش تتوقع؟ (باقي لك ${v.wrongLeft})" autocomplete="off"><button class="btn gold" style="flex:none">خمّن</button></form>` : '<div class="status">❌ خلصت محاولاتك — بس تقدر تساعد</div>')
      + (others.length ? `<div class="card"><b>🤝 أرسل معلومتك سراً لـ:</b><div class="choices two">${others.map((id) => `<button class="choice" onclick='act({type:"hint",to:${J(id)}})'>${pname(id)}</button>`).join('')}</div><p class="mute">إذا عرفه بمساعدتك تاخذ +١</p></div>` : '')
      + hostBtn('أنهِ الجولة', { type: 'close' });
  }
  return head + `<div class="card"><b>كل المعلومات:</b><ul>${v.all.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>` + solved
    + gainLine(v.gains) + `<div class="card">${rankList(v.pts, allIds())}</div>${nextBtn(v, 'الصندوق اللي بعده ⬅')}`;
};
