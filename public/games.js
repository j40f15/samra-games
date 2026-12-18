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

// ===== ارسم وخمّن =====
const pen = { c: '#1d1b1a', w: 10 };
let drawCur = null, drawPending = [];
function setPen(k, val) { pen[k] = val; render(); }
function paintStroke(ctx, st) {
  ctx.strokeStyle = st.c; ctx.lineWidth = st.w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(...st.pts[0]);
  if (st.pts.length === 1) ctx.lineTo(st.pts[0][0] + .1, st.pts[0][1]);
  for (const q of st.pts.slice(1)) ctx.lineTo(...q);
  ctx.stroke();
}
function dPos(e) { const r = $('dc').getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 1000), Math.round((e.clientY - r.top) / r.height * 750)]; }
function flushStroke(cont) {
  const st = drawCur; drawPending.push(st);
  act({ type: 'stroke', pts: st.pts, c: st.c, w: st.w }).finally(() => { drawPending = drawPending.filter((x) => x !== st); });
  drawCur = cont ? { c: st.c, w: st.w, pts: [st.pts.at(-1)] } : null;
}
addEventListener('pointermove', (e) => {
  if (!drawCur || !$('dc')) return;
  const p = dPos(e), l = drawCur.pts.at(-1);
  if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 5) return;
  drawCur.pts.push(p);
  paintStroke($('dc').getContext('2d'), { c: drawCur.c, w: drawCur.w, pts: [l, p] });
  if (drawCur.pts.length >= 140) flushStroke(true);
});
addEventListener('pointerup', () => drawCur && $('dc') && flushStroke(false));
addEventListener('pointercancel', () => drawCur && $('dc') && flushStroke(false));

GAME_UI.draw = (v) => {
  if (v.phase === 'end') return endScreen('🎨 خلصت الرسمات', v);
  const me = state.me.id, drawing = v.phase === 'draw' && v.drawer === me;
  if (!drawing) drawCur = null;
  const head = `<div class="mute center">رسمة ${v.n} من ${v.total} — الرسّام: <b>${pname(v.drawer)}</b></div>`;
  const word = v.word ? `<div class="draw-word">${drawing ? '✏️ ارسم: ' : '🎯 الكلمة: '}<b>${esc(v.word)}</b></div>`
    : `<div class="draw-word">🤔 وش يرسم؟ <span class="mute">(${v.hint} حروف)</span></div>`;
  const timer = v.phase === 'draw' ? `<div class="timer"><div data-remain="${v.remainMs}" data-total="80000" style="width:${v.remainMs / 800}%"></div></div>` : '';
  const tools = drawing ? `<div class="draw-tools">${v.colors.map((c) => `<button class="dc-col ${pen.c === c ? 'sel' : ''}" style="background:${c}" onclick="setPen('c','${c}')" aria-label="لون"></button>`).join('')}
    <span class="sep"></span>${v.sizes.map((w) => `<button class="dc-size ${pen.w === w ? 'sel' : ''}" onclick="setPen('w',${w})" aria-label="سماكة"><i style="width:${w / 1.6 + 4}px;height:${w / 1.6 + 4}px"></i></button>`).join('')}
    <span class="sep"></span><button class="dc-size" onclick="act({type:'undo'})" aria-label="تراجع">↩️</button><button class="dc-size" onclick="if(confirm('تمسح الرسمة كلها؟'))act({type:'clear'})" aria-label="مسح">🗑️</button></div>` : '';
  const canvas = `<div class="canvas-wrap"><canvas id="dc" width="1000" height="750" class="${drawing ? 'pen-on' : ''}"></canvas></div>`;
  const guessing = v.phase === 'draw' && v.inGame && !drawing && !v.got.includes(me);
  const form = guessing ? `<form class="clue-form" style="margin-top:10px" onsubmit="event.preventDefault();act({type:'guess',text:$('dg').value});$('dg').value=''">
      <input id="dg" placeholder="اكتب تخمينك…" maxlength="30" autocomplete="off" required><button class="btn gold">خمّن</button></form>`
    : v.phase === 'draw' && v.got.includes(me) ? '<p class="center">✅ عرفتها! استنى الباقين</p>' : '';
  const chat = `<div class="card log draw-chat">${v.chat.slice().reverse().map((m) => m.ok ? `<div class="ok">✅ ${pname(m.by)} عرفها!</div>` : `<div><b>${pname(m.by)}:</b> ${esc(m.text)}</div>`).join('') || '<span class="mute">التخمينات تطلع هنا…</span>'}</div>`;
  if (v.phase === 'reveal') return `${head}${word}${canvas}<div class="status">${v.got.length ? `🎉 ${v.got.map(pname).join('، ')} عرفوها` : '😅 محد عرفها'}</div>
    <div class="card">${rankList(v.pts, allIds())}</div>${nextBtn(v, 'الرسمة اللي بعدها ⬅')}`;
  return `${head}${word}${timer}${tools}${canvas}${form}${chat}
    ${drawing || isHost() ? `<button class="btn small" onclick="act({type:'skip'})">⏭️ تخطي الرسمة</button>` : ''}`;
};
GAME_UI.draw.after = (v) => {
  const cv = $('dc'); if (!cv) return;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 1000, 750);
  [...v.strokes, ...drawPending, ...(drawCur ? [drawCur] : [])].forEach((st) => paintStroke(ctx, st));
  if (cv.classList.contains('pen-on')) cv.onpointerdown = (e) => { e.preventDefault(); drawCur = { c: pen.c, w: pen.w, pts: [dPos(e)] }; paintStroke(ctx, drawCur); };
};

// ===== مين أكثر واحد؟ =====
GAME_UI.who = (v) => {
  if (v.phase === 'end') return endScreen('👉 خلصت الأسئلة', v);
  const head = `<div class="mute center">سؤال ${v.n} من ${v.total}</div>
    <div class="big-card" style="padding:22px"><div class="lbl">مين أكثر واحد…</div><div style="font-size:24px;font-weight:800">${esc(v.q)}؟</div></div>`;
  if (v.phase === 'vote') return `${head}${!v.inGame ? notIn : `<div class="choices two">${v.players.map((id) => `<button class="choice ${v.myVote === id ? 'sel' : ''}" onclick="act({type:'vote',target:'${id}'})">${pname(id)}${id === state.me.id ? ' <small>(أنا)</small>' : ''}</button>`).join('')}</div>`}
    <p class="center mute">صوّت ${v.voted} من ${v.players.length}${v.myVote ? ' — تقدر تغيّر صوتك لين يخلص الكل' : ''}</p>
    ${isHost() && v.voted ? `<button class="btn small" onclick="act({type:'reveal'})">👀 اكشف النتيجة الحين</button>` : ''}`;
  const ids = Object.keys(v.count).sort((a, b) => v.count[b] - v.count[a]);
  const max = v.count[ids[0]] || 1;
  return `${head}<div class="status">👑 ${v.top.map(pname).join(' و ') || '—'}</div>
    <div class="card">${ids.map((id) => `<div class="bar-row ${v.top.includes(id) ? 'top' : ''}"><div class="bar-h"><span>${pname(id)}</span><b>${v.count[id]}</b></div>
      <div class="bar"><i style="width:${v.count[id] / max * 100}%"></i></div><small class="mute">${Object.keys(v.votes).filter((k) => v.votes[k] === id).map(pname).join('، ')}</small></div>`).join('')}</div>
    <div class="status" style="font-size:18px">${v.gained[state.me.id] ? '🎉 صوّتت مع الأغلبية +1' : v.votes[state.me.id] ? '😅 كنت برّا الأغلبية' : ''}</div>
    <div class="card">${rankList(v.pts, allIds())}</div>${nextBtn(v, 'السؤال اللي بعده ⬅')}`;
};

// ===== لو خيّروك =====
let wyrSel = { n: 0 };
function wyrPick(k, i, n) {
  if (wyrSel.n !== n) wyrSel = { n };
  wyrSel[k] = i;
  if (wyrSel.me !== undefined && wyrSel.guess !== undefined) act({ type: 'pick', me: wyrSel.me, guess: wyrSel.guess });
  render();
}
GAME_UI.wyr = (v) => {
  if (v.phase === 'end') return endScreen('⚖️ خلصت الأسئلة', v);
  if (wyrSel.n !== v.n) wyrSel = { n: v.n };
  const opts = v.q;
  const head = `<div class="mute center">سؤال ${v.n} من ${v.total}</div><div class="status">⚖️ لو خيّروك…</div>`;
  if (v.phase === 'pick') {
    if (!v.inGame) return head + notIn;
    const sel = v.mine || wyrSel;
    const row = (k, title) => `<h3 class="center wyr-h">${title}</h3><div class="choices two">${opts.map((o, i) => `<button class="choice c${i} ${sel[k] === i ? 'sel' : ''}" ${v.mine ? 'disabled' : ''} onclick="wyrPick('${k}',${i},${v.n})">${esc(o)}</button>`).join('')}</div>`;
    return `${head}${row('me', '👤 وش تختار أنت؟')}${row('guess', '👥 وش تتوقع يختار أغلب الربع؟')}
      <p class="center mute">${v.mine ? '✅ جاوبت! ' : ''}جاوب ${v.answered} من ${v.count}</p>
      ${isHost() && v.answered ? `<button class="btn small" onclick="act({type:'reveal'})">👀 اكشف الحين</button>` : ''}`;
  }
  const tot = v.n2[0] + v.n2[1] || 1;
  return `${head}<div class="wyr-res">${opts.map((o, i) => `<div class="wyr-opt ${v.major === i ? 'win' : ''}"><b>${esc(o)}</b><div class="pct">${Math.round(v.n2[i] / tot * 100)}%</div>
      <small>${Object.keys(v.who).filter((k) => v.who[k] === i).map(pname).join('، ') || '—'}</small></div>`).join('')}</div>
    <div class="status" style="font-size:18px">${v.major === null ? '🤝 تعادل! محد ياخذ نقطة' : v.gained[state.me.id] ? '🎉 توقعك صح +1' : v.mine ? '😅 توقعك خطأ' : ''}</div>
    <div class="card">${rankList(v.pts, allIds())}</div>${nextBtn(v, 'السؤال اللي بعده ⬅')}`;
};
