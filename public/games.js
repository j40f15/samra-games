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
