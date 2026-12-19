// الواجهة العامة: الدخول، الغرفة، قائمة الألعاب، القوانين
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GAME_UI = {}; // يتعبّى من games.js
let GAMES = [], session = JSON.parse(localStorage.getItem('saha') || 'null'), state = null, es = null, lanUrl = '';
let recvAt = 0;

function toast(t) { const el = $('toast'); el.textContent = t; el.classList.remove('hidden'); try { navigator.vibrate?.(30); } catch {} clearTimeout(el._t); el._t = setTimeout(() => el.classList.add('hidden'), 2600); }

async function post(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({ error: 'خطأ في الاتصال' }));
  if (!r.ok) throw new Error(d.error || 'خطأ');
  return d;
}

async function boot() {
  [GAMES, { lanUrl }] = await Promise.all([fetch('/api/games').then((r) => r.json()), fetch('/api/info').then((r) => r.json())]);
  renderGallery(); liveStats(); reveal();
  $('gamesCount').textContent = `${GAMES.length} لعبة جماعية من تأليفنا — اضغط أي وحدة وشف قانونها`;
  $('name').value = localStorage.getItem('saha-name') || '';
  const urlRoom = new URLSearchParams(location.search).get('room');
  if (session && session.code === 'SMRA') { session = null; localStorage.removeItem('saha'); }
  if (session && (!urlRoom || urlRoom === session.code)) return connect();
  if (urlRoom) { $('joinCode').value = urlRoom; $('joinHint').innerHTML = `ربعك عازمينك، اكتب اسمك وادخل الغرفة <b class="code-inline">${esc(urlRoom)}</b>`; $('mainBtn').textContent = 'ادخل مع ربعك'; }
  $('name').focus();
}
const showCreate = () => {};

async function enter(url, extra) {
  const name = $('name').value.trim();
  if (!name) { $('name').focus(); return toast('اكتب اسمك أول'); }
  localStorage.setItem('saha-name', name);
  try { session = await post(url, { name, ...extra }); localStorage.setItem('saha', JSON.stringify(session)); play('join'); connect(); }
  catch (e) { toast(e.message); }
}
const createRoom = () => enter('/api/create', {});
const joinRoom = () => { const code = $('joinCode').value.trim().toUpperCase(); return code ? enter('/api/join', { code }) : createRoom(); };

let pollGen = 0;
const onState = (s) => { state = s; recvAt = Date.now(); render(); showReacts(s.reacts || []); renderChat(); checkRecap(); };
setInterval(() => { const t = document.querySelector('.pen-t'), p = state?.night?.penalty; if (t && p && p.pick == null) t.textContent = Math.max(0, p.left - Math.floor((Date.now() - recvAt) / 1000)) + 'ث'; }, 1000);

function connect() {
  if (es) es.close();
  pollGen++;
  const qs = `code=${session.code}&token=${session.token}`;
  history.replaceState(null, '', `?room=${session.code}`);
  // عبر الإنترنت بعض الشبكات تحبس البث المباشر، فلو ما وصل شي خلال 4 ثواني نحوّل على polling
  if (localStorage.getItem('sahaPoll')) return poll(qs, pollGen);
  let got = false;
  es = new EventSource(`/api/events?${qs}`);
  es.onmessage = (e) => { got = true; onState(JSON.parse(e.data)); };
  es.onerror = async () => {
    const r = await fetch(`/api/check?${qs}`).catch(() => null);
    if (r && r.status === 404) { es.close(); toLobby('طلعت من الغرفة'); }
  };
  const gen = pollGen;
  setTimeout(() => { if (!got && gen === pollGen) { es.close(); es = null; localStorage.setItem('sahaPoll', '1'); poll(qs, gen); } }, 4000);
}

async function poll(qs, gen) {
  let v = -1;
  while (gen === pollGen && session) {
    const r = await fetch(`/api/poll?${qs}&v=${v}`).catch(() => null);
    if (gen !== pollGen) return;
    if (r && r.status === 404) return toLobby('طلعت من الغرفة');
    if (r && r.ok) { const s = await r.json(); if (s.v !== v) { v = s.v; onState(s); } }
    else await new Promise((ok) => setTimeout(ok, 2000));
  }
}

function toLobby(msg) {
  localStorage.removeItem('saha'); session = null; state = null; pollGen++; seenReact = -1; seenChat = -1; $('reactBar').classList.add('hidden'); $('chat').classList.add('hidden');
  if (es) { es.close(); es = null; }
  $('room').classList.add('hidden'); $('home').classList.remove('hidden');
  history.replaceState(null, '', location.pathname); showCreate();
  if (msg) toast(msg);
}

async function send(a) { try { await post('/api/action', { code: session.code, token: session.token, ...a }); } catch (e) { toast(e.message); } }
const act = (a) => send({ type: 'game', a });
async function leave() { if (!confirm('متأكد تبي تطلع من الغرفة؟')) return; await send({ type: 'leave' }); es?.close(); toLobby(); }

const joinLink = () => {
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  return `${local ? lanUrl : location.origin}/?room=${state.code}`;
};
function copyLink() { navigator.clipboard?.writeText(joinLink()).then(() => toast('تم نسخ الرابط ✅'), () => toast(joinLink())); }

function openRules(id) {
  const g = GAMES.find((x) => x.id === id);
  $('modalBody').innerHTML = `<h2>📜 قانون ${gameIcon(g.id, 'inline')} ${esc(g.name)}</h2><p class="mute">من ${g.min} إلى ${g.max} لاعبين</p><ol>${g.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ol>`;
  $('modal').classList.remove('hidden');
}
const closeModal = () => $('modal').classList.add('hidden');

// أدوات تستخدمها الألعاب
const pname = (id) => esc(state.players.find((p) => p.id === id)?.name || 'لاعب طلع');
const isHost = () => state.me.isHost;
const hostBtn = (label, a, cls = 'gold') => isHost() ? `<button class="btn ${cls} big" onclick='act(${JSON.stringify(a)})'>${label}</button>` : `<p class="mute center">بانتظار صاحب الغرفة…</p>`;
const rankList = (pts, ids) => `<ol class="rank">${[...ids].sort((a, b) => (pts[b] || 0) - (pts[a] || 0)).map((id, i) =>
  `<li><span>${['🥇', '🥈', '🥉'][i] || ''} ${pname(id)}</span><b>${pts[id] || 0}</b></li>`).join('')}</ol>`;

function lobbyHtml() {
  const me = state.me;
  return `
  <div class="card"><div class="join-box">
    <img src="/api/qr?text=${encodeURIComponent(joinLink())}" alt="QR">
    <div><div class="mute">امسحوا الباركود بكاميرا الجوال، أو ادخلوا بالكود:</div>
      <div class="big-code">${state.code}</div>
      <button class="btn small" onclick="copyLink()">🔗 نسخ رابط الدعوة</button></div>
  </div></div>
  <div class="card"><h3>👥 اللاعبين (${state.players.length})</h3><div class="players">
    ${state.players.map((p) => `<span class="pl ${p.online ? '' : 'off'} ${p.id === me.id ? 'me' : ''}">
      <span class="av" style="background:${avColor(p.name)}">${esc([...p.name][0])}</span>${p.id === state.hostId ? '👑' : ''} ${esc(p.name)}${p.bot ? ' <span class="bot-tag" title="بوت">🤖</span>' : ''} <span class="pts">${p.score}</span>
      ${me.isHost && p.id !== me.id ? `<span class="x" title="خلّه صاحب الغرفة" onclick="giveHost('${p.id}')">👑</span><span class="x" title="طرد" onclick="kick('${p.id}')">✕</span>` : ''}</span>`).join('')}
  </div></div>
  ${nightHtml()}
  ${podiumHtml()}
  ${me.isHost ? `<div class="card host-tools"><h3>⚙️ تحكم صاحب الغرفة</h3><div class="row">
    <button class="btn small ${state.locked ? 'gold' : ''}" onclick="send({type:'lock',on:${!state.locked}})">${state.locked ? '🔒 الغرفة مقفلة — افتحها' : '🔓 اقفل الغرفة على اللي فيها'}</button>
    <button class="btn small" onclick="if(confirm('تصفّر نقاط الكل وتبدون سهرة جديدة؟'))send({type:'resetScores'})">🌙 سهرة جديدة (تصفير النقاط)</button>
  </div><div class="row bots-row">
    <button class="btn small gold" onclick="send({type:'addBot'})">🤖 ضيف بوت</button>
    ${state.players.some((p) => p.bot) ? `<button class="btn small" onclick="send({type:'removeBot'})">➖ شيل بوت</button>` : ''}
    <small class="mute">${state.brain ? '🧠 البوتات تفكر بالذكاء الاصطناعي' : 'البوتات يلعبون ويسولفون مثلكم'}</small>
  </div></div>` : state.locked ? '<p class="mute center">🔒 صاحب الغرفة قفلها — ما أحد جديد يقدر يدخل</p>' : ''}
  <div class="card"><h3>🎮 اختاروا لعبة</h3>
    ${me.isHost ? '' : '<p class="mute">صاحب الغرفة 👑 هو اللي يبدأ اللعبة. تقدر تقرأ القوانين الحين.</p>'}
    <div class="games">${GAMES.map((g) => { const need = g.min - state.players.length; return `<div class="game g-${g.id}">
      <span class="emoji">${gameIcon(g.id)}</span>
      <div class="info"><b>${esc(g.name)}</b><small>${esc(g.desc)}</small><span class="meta">${g.min}–${g.max} لاعبين</span></div>
      <div class="acts"><button class="btn small ghost" onclick="openRules('${g.id}')">القانون</button>
      ${me.isHost ? (need > 0 ? `<button class="btn small need" onclick="send({type:'addBot'})" title="ضيف بوت">ناقص ${need} · 🤖</button>` : `<button class="btn small go" onclick="send({type:'start',game:'${g.id}'})">ابدأ</button>`) : ''}</div>
    </div>`; }).join('')}</div>
  </div>`;
}
// ---------- الشات ----------
let seenChat = -1, chatOpen = false;
function renderChat() {
  $('chat').classList.remove('hidden');
  const list = state.chat || [];
  const max = list.reduce((m, c) => Math.max(m, c.n), 0);
  const box = $('chatList'), atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
  box.innerHTML = list.length ? list.map((c) => {
    const p = state.players.find((x) => x.id === c.by);
    return `<div class="msg ${c.by === state.me.id ? 'mine' : ''}"><span class="av" style="background:${avColor(p?.name || '?')}">${esc([...(p?.name || '?')][0])}</span><div><b>${pname(c.by)}</b><p>${esc(c.text)}</p></div></div>`;
  }).join('') : '<p class="mute center">ما أحد تكلم للحين… ابدأ السالفة 😄</p>';
  if (atEnd || seenChat < 0) box.scrollTop = box.scrollHeight;
  if (seenChat < 0) seenChat = max;
  const unread = list.filter((c) => c.n > seenChat && c.by !== state.me.id).length;
  if (chatOpen) seenChat = max;
  else if (unread) { $('chatBadge').textContent = unread; $('chatBadge').classList.remove('hidden'); }
  else $('chatBadge').classList.add('hidden');
}
function toggleChat(on = !chatOpen) {
  chatOpen = on; $('chat').classList.toggle('open', on);
  if (on) { seenChat = (state?.chat || []).reduce((m, c) => Math.max(m, c.n), 0); $('chatBadge').classList.add('hidden'); $('chatList').scrollTop = 1e9; setTimeout(() => $('chatIn').focus(), 50); }
}
async function sendChat() { const i = $('chatIn'), t = i.value.trim(); if (!t) return; i.value = ''; await send({ type: 'chat', text: t }); }

function kick(id) { if (confirm('تطرد هذا اللاعب؟')) send({ type: 'kick', target: id }); }
function giveHost(id) { if (confirm(`تخلي ${pname(id)} صاحب الغرفة؟`)) send({ type: 'giveHost', target: id }); }

// ---------- أبطال السهرة ----------
const ranked = () => [...state.players].sort((a, b) => b.score - a.score);
function podiumHtml() {
  const top = ranked().filter((p) => p.score > 0).slice(0, 3);
  if (!top.length) return '';
  const order = [top[1], top[0], top[2]];
  return `<div class="card"><h3>🏆 أبطال السهرة</h3><div class="podium">${order.map((p, i) => p ? `
    <div class="pod p${[2, 1, 3][i]}"><span class="av" style="background:${avColor(p.name)}">${esc([...p.name][0])}</span>
    ${i === 1 ? '<span class="crown">👑</span>' : ''}<b>${esc(p.name)}</b><small>${p.score} نقطة</small><div class="step">${[2, 1, 3][i]}</div></div>` : '<div class="pod empty"></div>').join('')}
  </div></div>`;
}
function openChamps() {
  const list = ranked();
  $('modalBody').innerHTML = `<h2>🏆 أبطال السهرة</h2>${list.some((p) => p.score) ? `<ol class="rank">${list.map((p, i) => `<li><span>${['🥇', '🥈', '🥉'][i] || i + 1 + '.'} ${esc(p.name)}</span><b>${p.score}</b></li>`).join('')}</ol>` : '<p class="mute center">ما أحد جاب نقاط للحين… العبوا! 🎮</p>'}`;
  $('modal').classList.remove('hidden');
}

// ---------- السهرة: مهمة سرية، ثار، حكم الخاسر، ملخص ----------
let missionShown = false, seenRecap = null;
const nact = (a) => send({ type: 'night', a });
function nightHtml() {
  const n = state.night; if (!n) return '';
  const pen = n.penalty, m = n.mission, f = n.feud, fw = n.feudWon;
  let h = '';
  if (pen) {
    const loser = pen.loser === state.me.id;
    h += `<div class="card night-pen"><h3>⚖️ حكم الخاسر: ${pname(pen.loser)}</h3>${pen.pick != null
      ? `<p class="pen-final">«${esc(pen.opts[pen.pick])}»</p><p class="mute center">الربع حكموا… نفّذ يا ${pname(pen.loser)} 😄</p>
         ${isHost() || loser ? `<button class="btn small" onclick="nact({type:'pdone'})">✅ نفّذ الحكم</button>` : ''}`
      : `<p class="mute">${loser ? 'الربع يصوتون على حكمك الحين… 😬' : 'صوّت على الحكم اللي ينفذه:'} <b class="pen-t">${pen.left}ث</b></p>
         <div class="pen-opts">${pen.opts.map((o, i) => `<button class="pen-o ${pen.mine === i ? 'on' : ''}" ${loser ? 'disabled' : ''} onclick="nact({type:'pvote',i:${i}})"><span>${esc(o)}</span><b>${pen.counts[i]}</b></button>`).join('')}</div>`}</div>`;
  }
  if (fw) h += `<div class="card night-feud won">🗡️ ${pname(fw.avenger)} خذ ثاره من ${pname(fw.target)}! <b>+3</b></div>`;
  if (f) h += `<div class="card night-feud">⚔️ <b>ثار مفتوح:</b> ${pname(f.avenger)} يبي ثاره من ${pname(f.target)}${f.times > 1 ? ` (غلبه ${f.times} مرات)` : ''} — إذا غلبه اللعبة الجاية ياخذ <b>+3</b></div>`;
  if (m) h += `<div class="card night-mission ${m.done ? 'done' : ''}"><h3>🤫 مهمتك السرية للسهرة</h3>
    ${missionShown ? `<p class="mis-t">${esc(m.text)}</p><div class="mis-bar"><i style="width:${(m.have / m.need) * 100}%"></i></div>
      <small class="mute">${m.done ? 'خلصتها! +5 نقاط 🎉 لا تقول لأحد' : `${m.have}/${m.need} · تنكشف المهمات بآخر السهرة`}</small>
      <button class="btn small ghost" onclick="missionShown=false;render()">🙈 خبّها</button>`
    : `<button class="btn small gold" onclick="missionShown=true;render()">👀 شوف مهمتك (لا أحد يشوف شاشتك)</button>`}</div>`;
  else h += '<p class="mute center night-hint">🤫 أول ما تبدون لعبة، كل واحد ياخذ مهمة سرية للسهرة كلها</p>';
  if (isHost()) h += `<div class="center"><button class="btn small gold" onclick="if(confirm('تختمون السهرة وتشوفون الملخص؟'))nact({type:'recap'})">🌙 اختم السهرة وشوف الملخص</button></div>`;
  return h;
}
function checkRecap() {
  const r = state.night?.recap;
  if (seenRecap === null) { seenRecap = r?.n || 0; return; } // لا نعيد القديم بعد الدخول
  if (r && r.n !== seenRecap) { seenRecap = r.n; openRecap(r); confetti(); }
}
function openRecap(r = state.night?.recap) {
  if (!r) return;
  $('modalBody').innerHTML = `<div class="recap"><h2>🌙 ملخص السهرة</h2><p class="mute center">${r.games} ${r.games === 1 ? 'لعبة' : 'ألعاب'} · الغرفة ${esc(state.code)}</p>
    <div class="rc-titles">${r.titles.length ? r.titles.map((t) => `<div class="rc-t"><span>${t.e}</span><div><small>${esc(t.t)}</small><b>${esc(t.who)}</b><i>${esc(t.why)}</i></div></div>`).join('') : '<p class="mute center">العبوا أكثر عشان تطلع الألقاب 😄</p>'}</div>
    ${r.missions.length ? `<h3>🤫 المهمات السرية انكشفت</h3><ul class="rc-mis">${r.missions.map((m) => `<li class="${m.done ? 'ok' : ''}"><b>${esc(m.who)}</b>: ${esc(m.text)} ${m.done ? '✅' : '❌'}</li>`).join('')}</ul>` : ''}
    <button class="btn gold big" onclick="shareRecap()">📸 احفظها صورة وشاركها</button></div>`;
  $('modal').classList.remove('hidden');
}
function recapCanvas(r) {
  const W = 1080, rows = r.titles.length, mis = r.missions.length;
  const H = 360 + Math.max(rows, 1) * 150 + (mis ? 90 + mis * 58 : 0) + 120;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(W / 2, 0, 50, W / 2, H / 2, H); g.addColorStop(0, '#3a1f5c'); g.addColorStop(1, '#120a1c');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.direction = 'rtl'; x.textAlign = 'center';
  x.fillStyle = '#ffd34d'; x.font = '96px Lalezar, Tajawal, sans-serif'; x.fillText('سمرة', W / 2, 130);
  x.fillStyle = '#fff'; x.font = 'bold 54px Tajawal, sans-serif'; x.fillText('🌙 ملخص السهرة', W / 2, 220);
  x.fillStyle = '#bba9d6'; x.font = '34px Tajawal, sans-serif'; x.fillText(`${r.games} ألعاب · ${new Date().toLocaleDateString('ar-SA')}`, W / 2, 280);
  let y = 340;
  for (const t of r.titles) {
    x.fillStyle = 'rgba(255,255,255,.08)'; x.beginPath(); x.roundRect(60, y, W - 120, 130, 28); x.fill();
    x.textAlign = 'right'; x.font = '64px sans-serif'; x.fillText(t.e, W - 90, y + 88);
    x.fillStyle = '#ffb84d'; x.font = 'bold 32px Tajawal, sans-serif'; x.fillText(t.t, W - 200, y + 48);
    x.fillStyle = '#fff'; x.font = 'bold 44px Tajawal, sans-serif'; x.fillText(t.who, W - 200, y + 100);
    x.textAlign = 'left'; x.fillStyle = '#bba9d6'; x.font = '30px Tajawal, sans-serif'; x.fillText(t.why, 100, y + 80);
    x.textAlign = 'center'; y += 150;
  }
  if (mis) {
    x.fillStyle = '#ffd34d'; x.font = 'bold 40px Tajawal, sans-serif'; x.fillText('🤫 المهمات السرية', W / 2, y + 50); y += 90;
    x.textAlign = 'right'; x.font = '30px Tajawal, sans-serif';
    for (const m of r.missions) { x.fillStyle = m.done ? '#7be495' : '#ff8a8a'; x.fillText(`${m.done ? '✅' : '❌'} ${m.who}: ${m.text}`.slice(0, 60), W - 80, y + 30); y += 58; }
    x.textAlign = 'center';
  }
  x.fillStyle = '#8f7fb0'; x.font = '30px Tajawal, sans-serif'; x.fillText(location.host, W / 2, H - 50);
  return c;
}
async function shareRecap() {
  const r = state.night?.recap; if (!r) return;
  try { await document.fonts?.ready; } catch {}
  const blob = await new Promise((ok) => recapCanvas(r).toBlob(ok, 'image/png'));
  if (!blob) return toast('ما قدرت أسوي الصورة');
  const file = new File([blob], 'samra-night.png', { type: 'image/png' });
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'ملخص السهرة — سمرة' }); return; }
  } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'samra-night.png'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast('انحفظت الصورة 📸');
}

// ---------- التفاعلات ----------
let seenReact = -1;
function showReacts(list) {
  const max = list.reduce((m, r) => Math.max(m, r.n), 0);
  if (seenReact < 0) { seenReact = max; return; } // أول تحميل: ما نعيد القديم
  for (const r of list) if (r.n > seenReact) floatReact(r);
  seenReact = Math.max(seenReact, max);
}
function floatReact(r) {
  const el = document.createElement('div'); el.className = 'react-fly';
  el.innerHTML = `<span>${r.e}</span><small>${pname(r.by)}</small>`;
  el.style.left = `${8 + Math.random() * 78}vw`;
  document.body.appendChild(el); setTimeout(() => el.remove(), 3000);
  if (r.by !== state.me.id) play('notify');
}
function react(e) { send({ type: 'react', e }); $('reactBar').classList.remove('open'); }

function render() {
  $('home').classList.add('hidden'); $('room').classList.remove('hidden');
  const g = state.game && GAMES.find((x) => x.id === state.game.id);
  $('roomTitle').innerHTML = g ? `${gameIcon(g.id, 'inline')} ${esc(g.name)}` : `🔒 الغرفة ${esc(state.code)}`;
  $('rulesBtn').classList.toggle('hidden', !g);
  $('hostBar').classList.toggle('hidden', !(g && state.me.isHost));
  $('reactBar').classList.remove('hidden');

  document.body.dataset.game = g ? g.id : '';

  // نحفظ اللي مكتوب بالخانات عشان ما ينمسح مع كل تحديث
  const kept = {}; const focused = document.activeElement?.id;
  document.querySelectorAll('#content input[id]').forEach((i) => (kept[i.id] = i.value));
  const wasRevealed = [...document.querySelectorAll('.board .w')].map((w) => w.classList.contains('r'));
  const v = g ? state.game.view : {};
  const key = `${g?.id}|${v.phase}|${v.n ?? v.round ?? ''}|${v.turn ?? ''}|${v.winner ?? ''}`;
  const changed = key !== lastKey;
  $('content').innerHTML = g ? GAME_UI[g.id](v) : lobbyHtml();
  if (g) GAME_UI[g.id].after?.(v);
  $('content').classList.toggle('anim', changed);
  document.querySelectorAll('.board .w').forEach((w, i) => { if (w.classList.contains('r') && wasRevealed.length && !wasRevealed[i]) w.classList.add('flip'); });
  for (const [id, val] of Object.entries(kept)) if ($(id)) $(id).value = val;
  if (focused && $(focused)) $(focused).focus();
  if (changed && lastKey) { buzz(40); play('notify'); if (changed && (v.phase === 'end' || v.winner)) { confetti(); buzz([80, 60, 160]); } }
  lastKey = key;
}
let lastKey = '';
const buzz = (p) => { try { navigator.vibrate?.(p); } catch {} };
function confetti() {
  play('win');
  const colors = ['#7a2a1e', '#c8743c', '#e0a95c', '#3d6f99', '#6f7c43', '#fbf5ea'];
  for (let i = 0; i < 90; i++) {
    const c = document.createElement('i'); c.className = 'confetti';
    c.style.cssText = `left:${Math.random() * 100}vw;background:${colors[i % 6]};animation-duration:${2 + Math.random() * 2}s;animation-delay:${Math.random() * .6}s;border-radius:${Math.random() < .5 ? '50%' : '2px'}`;
    document.body.appendChild(c); setTimeout(() => c.remove(), 5000);
  }
}
const avColor = (s) => `hsl(${[...s].reduce((a, ch) => a + ch.charCodeAt(0) * 7, 0) % 360} 70% 50%)`;

// عداد الوقت للمسابقة
setInterval(() => {
  const bar = document.querySelector('[data-remain]');
  if (!bar) return;
  const total = Number(bar.dataset.total), left = Math.max(0, Number(bar.dataset.remain) - (Date.now() - recvAt));
  bar.style.width = `${(left / total) * 100}%`;
  const t = $('secs'); if (t) t.textContent = Math.ceil(left / 1000);
}, 250);

// ظهور الأقسام بنعومة وأنت تنزل
function reveal() {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) return els.forEach((e) => e.classList.add('in'));
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
  els.forEach((e) => io.observe(e));
}

// ---------- واجهة البداية: معرض الألعاب ----------
const NEW_GAMES = ['mission', 'court', 'witness', 'stocks', 'mind', 'box'];
function renderGallery() {
  const pat = [[8, 12, -14], [70, 6, 12], [40, 34, -6], [84, 52, 18], [4, 62, 10], [56, 74, -16]];
  $('gallery').innerHTML = GAMES.map((g) => `<article class="pcard g-${g.id}">
    <span class="pc-pat" aria-hidden="true">${pat.map(([x, y, r]) => `<i style="left:${x}%;top:${y}%;transform:rotate(${r}deg)">${gameIcon(g.id)}</i>`).join('')}</span>
    ${NEW_GAMES.includes(g.id) ? '<span class="pc-new">جديد</span>' : ''}
    <span class="pc-ic">${gameIcon(g.id)}</span>
    <h3 class="pc-title">${esc(g.name)}</h3>
    <p class="pc-desc">${esc(g.desc)}</p>
    <div class="pc-act"><button class="pc-play" type="button" onclick="playGame('${g.id}')"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 7h10a5 5 0 0 1 4.9 6l-.8 4a2.6 2.6 0 0 1-4.5 1.2L14.4 16H9.6l-2.2 2.2A2.6 2.6 0 0 1 2.9 17l-.8-4A5 5 0 0 1 7 7zm0 3v1.2H5.8v1.6H7V14h1.6v-1.2h1.2v-1.6H8.6V10zm8.5.2a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm2 2a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"/></svg> ابدأ اللعب</button><button class="pc-info" type="button" onclick="openRules('${g.id}')" aria-label="قانون ${esc(g.name)}">i</button></div>
    <div class="pc-tags"><span>👥 ${g.min}–${g.max} لاعبين</span></div></article>`).join('');
}
// زر "ابدأ اللعب" في الواجهة: يوديك لخانة الاسم
function playGame(id) {
  const g = GAMES.find((x) => x.id === id);
  $('name').scrollIntoView({ behavior: 'smooth', block: 'center' });
  setTimeout(() => $('name').focus({ preventScroll: true }), 350);
  toast(`اكتب اسمك وافتح مجلسك، وبعدها اختاروا «${g ? g.name : ''}»`);
}

async function liveStats() {
  if (!$('home').classList.contains('hidden')) {
    try {
      const s = await fetch('/api/stats').then((r) => r.json());
      $('liveTxt').textContent = s.online ? `${s.online} متواجد الحين${s.playing ? ` · ${s.playing} ${s.playing > 1 ? 'غرف تلعب' : 'غرفة تلعب'}` : ''}` : 'المجلس مفتوح، كن أول الحاضرين';
      $('liveFaces').innerHTML = s.faces.map((n) => `<span class="av" style="background:${avColor(n)}">${esc([...n][0])}</span>`).join('');
      $('live').classList.toggle('busy', s.online > 0);
    } catch {}
  }
  setTimeout(liveStats, 8000);
}

// ---------- تنزيل سمرة كتطبيق ----------
let installEvt = null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; $('installBtn').classList.remove('hidden'); });
addEventListener('appinstalled', () => { $('installBtn').classList.add('hidden'); toast('نزلت سمرة على جوالك 🎉'); });
if (isIOS && !standalone()) $('installBtn').classList.remove('hidden');
async function installApp() {
  if (installEvt) { installEvt.prompt(); await installEvt.userChoice; installEvt = null; return; }
  $('modalBody').innerHTML = `<h2>📲 نزّل سمرة على الآيفون</h2><ol><li>اضغط زر المشاركة <b>⬆️</b> تحت في سفاري</li><li>اختر <b>«إضافة إلى الشاشة الرئيسية»</b></li><li>اضغط <b>«إضافة»</b> وتطلع لك أيقونة سمرة 🎉</li></ol>`;
  $('modal').classList.remove('hidden');
}
