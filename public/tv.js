// ---------- الشاشة الكبيرة 📺 + كشف اللي يطلع من اللعبة 👀 ----------

// اللاعب يطلع من الصفحة (رسالة، تطبيق ثاني) → السيرفر يدري والكل يشوف
let awaySent = false;
function reportAway() {
  if (!session || !state || state.me?.tv) return;
  const on = isAway();
  if (on === awaySent) return;
  awaySent = on;
  fetch('/api/action', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: session.code, token: session.token, type: 'away', on }) }).catch(() => {});
}
// بالجوال: الصفحة تختفي. بالبي سي: النافذة تفقد التركيز (تاب ثاني، برنامج ثاني، Alt+Tab)
const isAway = () => document.hidden || !document.hasFocus();
let blurT;
document.addEventListener('visibilitychange', reportAway);
addEventListener('blur', () => { clearTimeout(blurT); blurT = setTimeout(reportAway, 1500); }); // مهلة: نافذة تأكيد سريعة ما تنحسب
addEventListener('focus', () => { clearTimeout(blurT); reportAway(); });

function awayToasts(prev, next) {
  // رجع للصفحة بعد ما سكّرها: السيرفر لسه يحسبه طالع → صحّحه
  if (next?.players && !next.me?.tv && !isAway() && next.players.find((p) => p.id === next.me.id)?.away) { awaySent = true; setTimeout(reportAway); }
  if (!prev || !next || prev.code !== next.code) return;
  for (const p of next.players) {
    if (p.id === next.me.id || p.bot) continue;
    const was = prev.players.find((x) => x.id === p.id);
    if (!was || !!was.away === !!p.away) continue;
    if (p.away) { toast(`👀 ${p.name} طلع من اللعبة!`); play('notify'); }
    else toast(`${p.name} رجع… وش كنت تسوي؟ 🤨`);
  }
}

function awayHtml() {
  const out = (state.players || []).filter((p) => p.away && p.id !== state.me.id);
  if (!out.length || !state.game) return '';
  return `<div class="away-bar" role="status">📵 ${out.map((p) => `<b>${esc(p.name)}</b>`).join('، ')} ${out.length > 1 ? 'طالعين' : 'طالع'} من اللعبة… انتبهوا للغش 👀</div>`;
}

// ---------- وضع الشاشة الكبيرة ----------
const tvLink = () => `${joinLink().split('?')[0]}?tv=${state.code}`;
function openTv() {
  $('modalBody').innerHTML = `<h2>📺 الشاشة الكبيرة</h2>
    <p>افتح هذا الرابط على التلفزيون أو اللابتوب: اللعبة تنعرض كبيرة للكل، والجوالات تصير يد تحكم.</p>
    <div class="tv-link" dir="ltr">${esc(tvLink())}</div>
    <p class="mute">الشاشة تعرض اللي يشوفه الكل بس — أسرار اللاعبين تبقى بجوالاتهم.</p>
    <div class="row"><button class="btn gold" onclick="navigator.clipboard?.writeText(tvLink()).then(()=>toast('نسخت رابط الشاشة ✅'))">🔗 انسخ الرابط</button>
    <a class="btn" href="${esc(tvLink())}" target="_blank" rel="noopener">افتحها هنا</a></div>`;
  $('modal').classList.remove('hidden');
}

function tvConnect(code) {
  document.body.classList.add('tv');
  code = String(code).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  let got = false;
  const src = new EventSource(`/api/tv?code=${code}`);
  src.onmessage = (e) => { got = true; onState(JSON.parse(e.data)); };
  src.onerror = () => { if (!got) { src.close(); toast('الغرفة غير موجودة'); history.replaceState(null, '', '/'); document.body.classList.remove('tv'); } };
  const wake = navigator.wakeLock?.request('screen').catch(() => {}); // الشاشة ما تطفي
  document.documentElement.requestFullscreen && addEventListener('dblclick', () => document.documentElement.requestFullscreen().catch(() => {}));
  return wake;
}

function tvLobbyHtml() {
  const humans = state.players.filter((p) => !p.bot).length;
  return `<div class="tv-hero">
    <div class="tv-brand">سمرة</div>
    <div class="tv-join">
      <img src="/api/qr?text=${encodeURIComponent(joinLink())}" alt="QR">
      <div><div class="tv-hint">امسحوا الباركود بجوالاتكم أو ادخلوا بالكود</div>
        <div class="tv-code" dir="ltr">${esc(state.code)}</div>
        <div class="tv-host">${esc(location.host)}</div></div>
    </div>
    <div class="tv-players">${state.players.map((p) => `<span class="tv-pl ${p.online ? '' : 'off'}"><span class="av" style="background:${avColor(p.name)}">${esc([...p.name][0])}</span>${esc(p.name)}${p.id === state.hostId ? ' 👑' : ''}${p.away ? ' 📵' : ''}<b>${p.score}</b></span>`).join('')}</div>
    <p class="tv-wait">${humans < 2 ? 'ننتظر الشلة توصل… 🌙' : 'صاحب الغرفة 👑 يختار اللعبة من جواله'}</p>
  </div>${nightHtml()}${podiumHtml()}`;
}

function tvStripHtml() {
  const ps = [...state.players].sort((a, b) => b.score - a.score);
  return `<div class="tv-strip">${ps.map((p) => `<span class="tv-pl ${p.away ? 'away' : ''}"><span class="av" style="background:${avColor(p.name)}">${esc([...p.name][0])}</span>${esc(p.name)}${p.away ? ' 📵' : ''}<b>${p.score}</b></span>`).join('')}</div>`;
}
