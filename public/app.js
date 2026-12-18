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
  renderGallery(); liveStats();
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
const quickMatch = () => enter('/api/quick', {});
const joinRoom = () => { const code = $('joinCode').value.trim().toUpperCase(); return code ? enter('/api/join', { code }) : createRoom(); };

let pollGen = 0;
const onState = (s) => { state = s; recvAt = Date.now(); render(); showReacts(s.reacts || []); renderChat(); };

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
  ${quickHtml()}<div class="card"><div class="join-box">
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
// ---------- البحث السريع ----------
function quickHtml() {
  if (!state.quick) return '';
  const left = Math.max(0, Math.ceil((state.quick.startsAt - Date.now()) / 1000));
  const humans = state.players.filter((p) => !p.bot).length;
  return `<div class="card quick-card"><div class="radar big"></div><div><h3>جاري البحث عن لاعبين…</h3>
    <p class="mute">لقينا <b>${humans}</b> لاعب. تبدأ اللعبة بعد <b data-quick="${state.quick.startsAt}">${left}</b> ثانية، واللي ناقص تكمّله البوتات 🤖</p></div></div>`;
}
setInterval(() => { const el = document.querySelector('[data-quick]'); if (el) el.textContent = Math.max(0, Math.ceil((+el.dataset.quick - Date.now()) / 1000)); }, 500);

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

// ---------- واجهة البداية: معرض الألعاب ----------
function renderGallery() {
  $('gallery').innerHTML = GAMES.map((g) => `<article class="poster g-${g.id}" onclick="openRules('${g.id}')">
    <span class="p-bg">${gameIcon(g.id)}</span>
    <span class="p-ic">${gameIcon(g.id)}</span>
    <div><b>${esc(g.name)}</b><small>${esc(g.desc)}</small>
    <span class="p-meta">👥 ${g.min}–${g.max} لاعبين · 📜 القانون</span></div></article>`).join('');
  $('galDots').innerHTML = GAMES.map(() => '<i></i>').join('');
  const track = $('gallery'), posters = [...track.children], dots = [...$('galDots').children];
  let cur = 0, touchedAt = 0;
  const mark = () => {
    const mid = track.getBoundingClientRect().left + track.clientWidth / 2;
    let best = 0, bd = 1e9;
    posters.forEach((p, i) => { const r = p.getBoundingClientRect(), dd = Math.abs(r.left + r.width / 2 - mid); if (dd < bd) { bd = dd; best = i; } });
    if (best !== cur && Date.now() - touchedAt < 1500) play('swipe');
    cur = best;
    posters.forEach((p, i) => p.classList.toggle('on', i === cur)); dots.forEach((d, i) => d.classList.toggle('on', i === cur));
  };
  const go = (i) => {
    const r = track.getBoundingClientRect();
    if ($('home').classList.contains('hidden') || r.top < 0 || r.bottom > innerHeight) return; // لا تحرك الصفحة إذا المعرض مو قدامك
    posters[i].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  };
  track.addEventListener('scroll', () => requestAnimationFrame(mark), { passive: true });
  ['pointerdown', 'touchstart', 'wheel'].forEach((e) => track.addEventListener(e, () => { touchedAt = Date.now(); }, { passive: true }));
  dots.forEach((d, i) => d.addEventListener('click', () => { touchedAt = Date.now(); go(i); }));
  mark();
  setInterval(() => { if (Date.now() - touchedAt > 6000) go((cur + 1) % posters.length); }, 3800);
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
