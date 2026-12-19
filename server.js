// سمرة — سيرفر الغرف. السيرفر هو الحَكَم: كل لاعب يستلم بس اللي يحق له يشوفه.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const QRCode = require('qrcode');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const GAMES = Object.fromEntries(
  ['codenames', 'spy', 'mafia', 'quiz', 'fibbage', 'mission', 'court', 'witness', 'stocks', 'mind', 'box'].map((id) => [id, require(`./games/${id}`)]),
);
const rooms = new Map();
const BOTS = require('./games/bots');
const NIGHT = require('./night');

const rand = (n) => crypto.randomBytes(n).toString('hex');
function roomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c;
  do { c = Array.from({ length: 4 }, () => chars[crypto.randomInt(chars.length)]).join(''); } while (rooms.has(c));
  return c;
}

function lanUrl() {
  for (const list of Object.values(os.networkInterfaces()))
    for (const i of list || []) if (i.family === 'IPv4' && !i.internal) return `http://${i.address}:${PORT}`;
  return `http://localhost:${PORT}`;
}

// ---------- الغرف ----------
function createRoom(code = roomCode()) {
  const room = { code, ver: 0, waiters: new Map(), pollAt: new Map(), hostId: null, players: new Map(), tokens: new Map(), clients: new Map(), game: null, touched: Date.now(), locked: false, lastGame: null, reacts: [], reactN: 0, chat: [], chatN: 0, screens: new Set() };
  room.update = () => broadcast(room);
  room.addScore = (id, n) => { const p = room.players.get(id); if (p) p.score += n; };
  NIGHT.reset(room);
  rooms.set(room.code, room);
  return room;
}

function addPlayer(room, name, bot = false) {
  // id عام (يشوفه الكل) و token سري (بس عند صاحبه) — ما أحد يقدر يلعب باسم غيره
  const p = { id: rand(4), token: rand(16), name, score: 0, offAt: Date.now(), bot };
  room.players.set(p.id, p);
  room.tokens.set(p.token, p.id);
  if (!room.hostId && !bot) room.hostId = p.id;
  return p;
}

function removePlayer(room, id) {
  const p = room.players.get(id);
  if (!p) return;
  room.players.delete(id);
  room.tokens.delete(p.token);
  room.clients.get(id)?.end();
  room.clients.delete(id);
  answerPoll(room, id);
  room.pollAt.delete(id);
  if (room.hostId === id) room.hostId = pickHost(room);
  if (room.game) GAMES[room.game.id].onLeave?.(room, room.game.s, id);
}

// اللي سكّر الصفحة أكثر من دقيقة ينشال، عشان ما يحجز اسمه ومكانه
function pruneGone(room) {
  for (const p of [...room.players.values()]) if (!isOn(room, p.id) && Date.now() - p.offAt > 60e3) removePlayer(room, p.id);
  if (!room.hostId || !isOn(room, room.hostId) || room.players.get(room.hostId)?.bot) {
    const h = pickHost(room);
    if (h) room.hostId = h;
  }
}
// صاحب الغرفة الجديد: إنسان متصل، وإلا أي إنسان، وإلا بوت (يمشّي اللعبة بس)
function pickHost(room) {
  const all = [...room.players.values()];
  return (all.find((p) => !p.bot && isOn(room, p.id)) || all.find((p) => !p.bot) || all[0])?.id || null;
}

function viewFor(room, id) {
  const tv = id === TV;
  const me = tv ? { id: TV, name: 'الشاشة', tv: true } : room.players.get(id);
  const G = room.game && GAMES[room.game.id];
  return {
    code: room.code,
    hostId: room.hostId,
    me: { id: me.id, name: me.name, isHost: room.hostId === me.id, tv: tv || undefined },
    players: [...room.players.values()].map((p) => ({ id: p.id, name: p.name, score: p.score, online: isOn(room, p.id), bot: p.bot || undefined, away: p.away || undefined, awayN: p.awayN || undefined })),
    chat: room.chat.slice(-30).map(({ n, by, text }) => ({ n, by, text })),
    brain: BOTS.brainOn(),
    v: room.ver,
    locked: room.locked,
    lastGame: room.lastGame,
    night: tv ? null : NIGHT.view(room, me),
    reacts: room.reacts.filter((r) => Date.now() - r.t < 4000).map(({ n, by, e }) => ({ n, by, e })),
    game: G ? { id: room.game.id, view: tv ? tvGameView(G, room, me) : G.view(room, room.game.s, me) } : null,
  };
}

// متصل = عنده بث مفتوح، أو سأل السيرفر (polling) خلال آخر 35 ثانية
const isOn = (room, id) => !!room.players.get(id)?.bot || room.clients.has(id) || room.waiters.has(id) || Date.now() - (room.pollAt.get(id) || 0) < 35e3;

// الشاشة الكبيرة تشوف اللي يشوفه أي متفرج: بدون أسرار أحد
const TV = '__tv';
function tvGameView(G, room, me) { try { return G.view(room, room.game.s, me); } catch { return { phase: 'tv' }; } }

function broadcast(room) {
  room.ver++;
  if (room.screens.size) { const d = `data: ${JSON.stringify(viewFor(room, TV))}\n\n`; for (const res of room.screens) res.write(d); }
  for (const [id, res] of room.clients) {
    if (!room.players.has(id)) continue;
    res.write(`data: ${JSON.stringify(viewFor(room, id))}\n\n`);
  }
  for (const id of [...room.waiters.keys()]) answerPoll(room, id);
}

// polling: بديل للبث المباشر لو الشبكة (مثل Cloudflare) تحبسه
function answerPoll(room, id) {
  const w = room.waiters.get(id);
  if (!w) return;
  room.waiters.delete(id);
  clearTimeout(w.timer);
  room.pollAt.set(id, Date.now());
  if (room.players.has(id)) json(w.res, 200, viewFor(room, id));
  else json(w.res, 404, { error: 'انتهت الجلسة' });
}

const REACTS = ['😂', '🔥', '👏', '😱', '🤔', '❤️'];
function coreAction(room, p, a) {
  const isHost = room.hostId === p.id;
  switch (a.type) {
    case 'start': {
      if (!isHost) return 'بس صاحب الغرفة يختار اللعبة';
      const G = GAMES[a.game];
      if (!G) return 'لعبة غير معروفة';
      if (room.players.size < G.min) return `هذي اللعبة تحتاج ${G.min} لاعبين على الأقل`;
      if (room.players.size > G.max) return `هذي اللعبة لحد ${G.max} لاعب`;
      if (room.game) { GAMES[room.game.id].stop?.(room.game.s); NIGHT.onGameStop(room); }
      room.game = { id: a.game, s: G.start(room) };
      room.lastGame = a.game;
      NIGHT.onGameStart(room);
      return;
    }
    case 'restart': { // نفس اللعبة من جديد
      if (!isHost) return 'بس صاحب الغرفة';
      const id = room.game?.id || room.lastGame;
      if (!id) return 'ما فيه لعبة سابقة';
      return coreAction(room, p, { type: 'start', game: id });
    }
    case 'lock':
      if (!isHost) return 'بس صاحب الغرفة يقفل الغرفة';
      room.locked = !!a.on; return;
    case 'resetScores':
      if (!isHost) return 'بس صاحب الغرفة';
      for (const x of room.players.values()) x.score = 0;
      NIGHT.reset(room);
      return;
    case 'giveHost':
      if (!isHost) return 'بس صاحب الغرفة';
      if (!room.players.has(a.target)) return 'اللاعب مو موجود';
      room.hostId = a.target; return;
    case 'away': {
      // اللاعب طلع من الصفحة (رسالة، تطبيق ثاني…) — الكل يدري
      const on = !!a.on;
      if (on === !!p.away) return;
      if (on && Date.now() - (p.awayAt || 0) < 1500) return; // تبديل سريع = إزعاج
      p.awayAt = Date.now();
      p.away = on; if (on) p.awayN = (p.awayN || 0) + 1;
      return;
    }
    case 'react': {
      if (!REACTS.includes(a.e)) return 'تفاعل غير معروف';
      if (Date.now() - (p.reactAt || 0) < 600) return 'شوي شوي 😅';
      p.reactAt = Date.now();
      room.reacts.push({ n: ++room.reactN, by: p.id, e: a.e, t: Date.now() });
      if (room.reacts.length > 12) room.reacts.shift();
      NIGHT.onReact(room, p, a.e);
      return;
    }
    case 'addBot': {
      if (!isHost) return 'بس صاحب الغرفة يضيف بوتات';
      if ([...room.players.values()].filter((x) => x.bot).length >= 8) return 'كفاية بوتات 😅 (٨ بالكثير)';
      if (room.players.size >= 20) return 'الغرفة ممتلئة';
      const used = new Set([...room.players.values()].map((x) => x.name));
      const name = BOTS.NAMES.find((n) => !used.has(n));
      if (!name) return 'خلصت الأسماء';
      addPlayer(room, name, true);
      return;
    }
    case 'removeBot': {
      if (!isHost) return 'بس صاحب الغرفة';
      const b = room.players.get(a.target) || [...room.players.values()].reverse().find((x) => x.bot);
      if (!b?.bot) return 'ما فيه بوت';
      removePlayer(room, b.id);
      return;
    }
    case 'chat': {
      const text = String(a.text || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 120);
      if (!text) return 'اكتب شي';
      if (Date.now() - (p.chatAt || 0) < 1200) return 'شوي شوي 😅';
      p.chatAt = Date.now();
      room.chat.push({ n: ++room.chatN, by: p.id, text, t: Date.now() });
      if (room.chat.length > 40) room.chat.shift();
      NIGHT.onChat(room, p, text);
      return;
    }
    case 'end': {
      if (!isHost) return 'بس صاحب الغرفة يقدر ينهي اللعبة';
      if (room.game) { GAMES[room.game.id].stop?.(room.game.s); NIGHT.onGameStop(room); }
      room.game = null;
      return;
    }
    case 'game': {
      if (!room.game) return 'ما فيه لعبة شغالة';
      return GAMES[room.game.id].action(room, room.game.s, p, a.a || {}, isHost);
    }
    case 'night': return NIGHT.action(room, p, a.a || {}, isHost);
    default: return 'أمر غير معروف';
  }
}

// ---------- HTTP ----------
function readBody(req) {
  return new Promise((resolve, reject) => {
    let d = '';
    req.on('data', (c) => { d += c; if (d.length > 10000) { reject(new Error('big')); req.destroy(); } });
    req.on('end', () => { try { const o = JSON.parse(d || '{}'); if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('bad'); resolve(o); } catch (e) { reject(e); } });
  });
}
const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
const cleanName = (n) => String(n || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>`"'&\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);

// ---------- الحماية ----------
const SECURITY = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};
if (process.env.RENDER_EXTERNAL_URL) SECURITY['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
// Cloudflare يكتب cf-connecting-ip بنفسه (ما ينزوّر)؛ x-forwarded-for أول قيمة فيه يقدر أي أحد يزوّرها
const clientIp = (req) => String((process.env.RENDER && (req.headers['cf-connecting-ip'] || req.headers['true-client-ip'])) || (process.env.RENDER ? String(req.headers['x-forwarded-for'] || '').split(',').pop() : '') || req.socket.remoteAddress || '').trim();
// حد للطلبات لكل جهاز: يمنع الإغراق والتخمين
const buckets = new Map();
function limited(ip, kind, max, perMs) {
  const k = kind + '|' + ip, now = Date.now();
  let b = buckets.get(k);
  if (!b || now - b.t > perMs) { b = { t: now, n: 0 }; buckets.set(k, b); }
  return ++b.n > max;
}
setInterval(() => { const now = Date.now(); for (const [k, b] of buckets) if (now - b.t > 600e3) buckets.delete(k); }, 300e3);
const streams = new Map(); // اتصالات البث المفتوحة لكل جهاز
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/manifest+json' };

function auth(q) {
  const room = rooms.get(String(q.code || '').toUpperCase());
  const id = room && room.tokens.get(String(q.token || ''));
  return id ? { room, p: room.players.get(id) } : {};
}

const server = http.createServer(async (req, res) => {
  for (const [k, v] of Object.entries(SECURITY)) res.setHeader(k, v);
  const ip = clientIp(req);
  if (limited(ip, 'all', 900, 60e3)) return json(res, 429, { error: 'طلبات كثيرة، استنى شوي' });
  const url = new URL(req.url, 'http://x');
  const q = Object.fromEntries(url.searchParams);
  try {
    if (req.method === 'GET' && url.pathname === '/api/games') {
      return json(res, 200, Object.entries(GAMES).map(([id, g]) => ({ id, name: g.name, emoji: g.emoji, min: g.min, max: g.max, desc: g.desc, rules: g.rules })));
    }
    if (req.method === 'GET' && url.pathname === '/api/info') return json(res, 200, { lanUrl: process.env.RENDER ? '' : lanUrl() });
    if (req.method === 'GET' && url.pathname === '/api/qr') {
      const text = String(q.text || '').slice(0, 200);
      if (!/^https?:\/\//.test(text)) return json(res, 400, { error: 'bad' });
      const svg = await QRCode.toString(text, { type: 'svg', margin: 1, color: { dark: '#14161f', light: '#ffffff' } });
      res.writeHead(200, { 'Content-Type': 'image/svg+xml' });
      return res.end(svg);
    }
    if (req.method === 'POST' && url.pathname === '/api/create') {
      if (limited(ip, 'create', 20, 600e3) || rooms.size > 3000) return json(res, 429, { error: 'سوّيت غرف كثيرة، استنى شوي' });
      const { name } = await readBody(req);
      if (!cleanName(name)) return json(res, 400, { error: 'اكتب اسمك' });
      const room = createRoom();
      const p = addPlayer(room, cleanName(name));
      return json(res, 200, { code: room.code, token: p.token });
    }
    if (req.method === 'POST' && url.pathname === '/api/join') {
      if (limited(ip, 'join', 30, 60e3) || (buckets.get('miss|' + ip)?.n || 0) >= 12) return json(res, 429, { error: 'محاولات كثيرة، استنى دقيقة' });
      const { name, code } = await readBody(req);
      const wanted = String(code || '').toUpperCase().trim();
      if (!wanted) return json(res, 400, { error: 'اكتب كود الغرفة' });
      const room = rooms.get(wanted);
      if (room) pruneGone(room);
      if (!room) { limited(ip, 'miss', 1e9, 600e3); return json(res, 404, { error: 'الغرفة غير موجودة' }); }
      const n = cleanName(name);
      if (!n) return json(res, 400, { error: 'اكتب اسمك' });
      if (room.locked) return json(res, 403, { error: 'الغرفة مقفلة 🔒 — اطلب من صاحبها يفتحها' });
      if (room.players.size >= 20) return json(res, 400, { error: 'الغرفة ممتلئة' });
      if ([...room.players.values()].some((x) => x.name === n)) return json(res, 400, { error: 'الاسم مأخوذ، اختر اسم ثاني' });
      const p = addPlayer(room, n);
      broadcast(room);
      return json(res, 200, { code: room.code, token: p.token });
    }
    if (req.method === 'GET' && url.pathname === '/api/check') return json(res, auth(q).p ? 200 : 404, {});
    if (req.method === 'GET' && url.pathname === '/api/poll') {
      const { room, p } = auth(q);
      if (!p) return json(res, 404, { error: 'انتهت الجلسة' });
      const wasOn = isOn(room, p.id);
      room.touched = Date.now();
      p.offAt = Date.now();
      room.waiters.has(p.id) && answerPoll(room, p.id);
      room.waiters.set(p.id, { res, timer: setTimeout(() => answerPoll(room, p.id), 25e3) });
      req.on('close', () => { const w = room.waiters.get(p.id); if (w && w.res === res) { clearTimeout(w.timer); room.waiters.delete(p.id); } });
      if (!wasOn) broadcast(room); // دخل الحين: نبلّغ الكل (ويوصله هو كمان)
      else if (Number(q.v) !== room.ver) answerPoll(room, p.id);
      return;
    }
    if (req.method === 'GET' && url.pathname === '/api/tv') {
      const room = rooms.get(String(q.code || '').toUpperCase());
      if (!room) return json(res, 404, { error: 'الغرفة غير موجودة' });
      if (room.screens.size >= 3 || (streams.get(ip) || 0) >= 40) return json(res, 429, { error: 'شاشات كثيرة' });
      streams.set(ip, (streams.get(ip) || 0) + 1);
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      res.write(`: ${' '.repeat(2048)}\n\n`);
      res.write(`data: ${JSON.stringify(viewFor(room, TV))}\n\n`);
      room.screens.add(res);
      const ping = setInterval(() => { res.write(': ping\n\n'); room.touched = Date.now(); }, 20000);
      req.on('close', () => { clearInterval(ping); room.screens.delete(res); const n = (streams.get(ip) || 1) - 1; n > 0 ? streams.set(ip, n) : streams.delete(ip); });
      return;
    }
    if (req.method === 'GET' && url.pathname === '/api/events') {
      const { room, p } = auth(q);
      if (!p) return json(res, 404, { error: 'انتهت الجلسة' });
      if ((streams.get(ip) || 0) >= 40) return json(res, 429, { error: 'اتصالات كثيرة' });
      streams.set(ip, (streams.get(ip) || 0) + 1);
      req.on('close', () => { const n = (streams.get(ip) || 1) - 1; n > 0 ? streams.set(ip, n) : streams.delete(ip); });
      // no-transform + X-Accel-Buffering: عشان Cloudflare ما يحبس الرسايل
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      res.write(`: ${' '.repeat(2048)}\n\n`);
      room.clients.get(p.id)?.end(); // جهاز واحد لكل لاعب
      room.clients.set(p.id, res);
      p.offAt = Date.now();
      room.touched = Date.now();
      broadcast(room);
      const ping = setInterval(() => res.write(': ping\n\n'), 20000);
      req.on('close', () => {
        clearInterval(ping);
        if (room.clients.get(p.id) === res) { room.clients.delete(p.id); p.offAt = Date.now(); broadcast(room); }
      });
      return;
    }
    if (req.method === 'POST' && url.pathname === '/api/action') {
      if (limited(ip, 'act', 150, 10e3)) return json(res, 429, { error: 'شوي شوي 😅' });
      const a = await readBody(req);
      if (typeof a.type !== 'string' || (a.a !== undefined && (typeof a.a !== 'object' || a.a === null))) return json(res, 400, { error: 'طلب غير صالح' });
      const { room, p } = auth(a);
      if (!p) return json(res, 404, { error: 'انتهت الجلسة' });
      room.touched = Date.now();
      if (a.type === 'leave') { removePlayer(room, p.id); broadcast(room); return json(res, 200, { ok: true }); }
      if (a.type === 'kick') {
        if (room.hostId !== p.id || a.target === p.id) return json(res, 400, { error: 'ما تقدر' });
        removePlayer(room, a.target); broadcast(room); return json(res, 200, { ok: true });
      }
      const err = coreAction(room, p, a);
      if (err) return json(res, 400, { error: err });
      broadcast(room);
      return json(res, 200, { ok: true });
    }
    // ملفات الواجهة
    if (req.method === 'GET') {
      const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).replace(/^\/+/, '');
      const file = path.join(PUBLIC, rel);
      if (!file.startsWith(PUBLIC + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return json(res, 404, { error: 'not found' });
      const ext = path.extname(file);
      res.writeHead(200, { 'Content-Type': (MIME[ext] || 'application/octet-stream') + '; charset=utf-8', 'Cache-Control': ext === '.png' ? 'public, max-age=86400' : 'no-cache' });
      return fs.createReadStream(file).pipe(res);
    }
    json(res, 404, { error: 'not found' });
  } catch (e) {
    console.error(e);
    json(res, 400, { error: 'طلب غير صالح' });
  }
});

// نبض البوتات
setInterval(() => {
  for (const [c, room] of rooms) {
    const before = room.players.size;
    if (before > [...room.players.values()].filter((p) => !p.bot).length) pruneGone(room);
    const humans = [...room.players.values()].filter((p) => !p.bot);
    if (!humans.length) { if (room.game) GAMES[room.game.id].stop?.(room.game.s); rooms.delete(c); continue; }
    if (room.players.size !== before) broadcast(room);
    if (!humans.some((p) => isOn(room, p.id))) continue; // ما أحد يشوف؟ البوتات ترتاح
    if (room.players.size > humans.length) {
      try { BOTS.tick(room, { GAMES, coreAction }); } catch (e) { console.error('bots', e); }
    }
  }
}, 1000);

setInterval(() => {
  for (const [c, r] of rooms) if (r.clients.size === 0 && Date.now() - r.touched > 2 * 3600e3) {
    if (r.game) GAMES[r.game.id].stop?.(r.game.s);
    rooms.delete(c);
  }
}, 10 * 60e3);

// Render المجاني ينام بعد ربع ساعة بدون زوار، فنزور نفسنا كل 10 دقايق عشان يفتح على طول
if (process.env.RENDER_EXTERNAL_URL) setInterval(() => fetch(process.env.RENDER_EXTERNAL_URL + '/api/stats').catch(() => {}), 10 * 60e3);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🎮 سمرة شغالة: http://localhost:${PORT}`);
  console.log(`📱 للجوالات على نفس الشبكة: ${lanUrl()}`);
});
