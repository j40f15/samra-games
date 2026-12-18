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
  const room = { code, ver: 0, waiters: new Map(), pollAt: new Map(), hostId: null, players: new Map(), tokens: new Map(), clients: new Map(), game: null, touched: Date.now(), locked: false, lastGame: null, reacts: [], reactN: 0 };
  room.update = () => broadcast(room);
  room.addScore = (id, n) => { const p = room.players.get(id); if (p) p.score += n; };
  rooms.set(room.code, room);
  return room;
}

function addPlayer(room, name) {
  // id عام (يشوفه الكل) و token سري (بس عند صاحبه) — ما أحد يقدر يلعب باسم غيره
  const p = { id: rand(4), token: rand(16), name, score: 0, offAt: Date.now() };
  room.players.set(p.id, p);
  room.tokens.set(p.token, p.id);
  if (!room.hostId) room.hostId = p.id;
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
  if (room.hostId === id) room.hostId = [...room.players.keys()].find((k) => isOn(room, k)) || room.players.keys().next().value || null;
  if (room.game) GAMES[room.game.id].onLeave?.(room, room.game.s, id);
}

// اللي سكّر الصفحة أكثر من دقيقة ينشال، عشان ما يحجز اسمه ومكانه
function pruneGone(room) {
  for (const p of [...room.players.values()]) if (!isOn(room, p.id) && Date.now() - p.offAt > 60e3) removePlayer(room, p.id);
  if (room.hostId && !isOn(room, room.hostId)) {
    const online = [...room.players.keys()].find((k) => isOn(room, k));
    if (online) room.hostId = online;
  }
}

function viewFor(room, id) {
  const me = room.players.get(id);
  const G = room.game && GAMES[room.game.id];
  return {
    code: room.code,
    hostId: room.hostId,
    me: { id: me.id, name: me.name, isHost: room.hostId === me.id },
    players: [...room.players.values()].map((p) => ({ id: p.id, name: p.name, score: p.score, online: isOn(room, p.id) })),
    v: room.ver,
    locked: room.locked,
    lastGame: room.lastGame,
    reacts: room.reacts.filter((r) => Date.now() - r.t < 4000).map(({ n, by, e }) => ({ n, by, e })),
    game: G ? { id: room.game.id, view: G.view(room, room.game.s, me) } : null,
  };
}

// متصل = عنده بث مفتوح، أو سأل السيرفر (polling) خلال آخر 35 ثانية
const isOn = (room, id) => room.clients.has(id) || room.waiters.has(id) || Date.now() - (room.pollAt.get(id) || 0) < 35e3;

function broadcast(room) {
  room.ver++;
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
      if (room.game) GAMES[room.game.id].stop?.(room.game.s);
      room.game = { id: a.game, s: G.start(room) };
      room.lastGame = a.game;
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
      return;
    case 'giveHost':
      if (!isHost) return 'بس صاحب الغرفة';
      if (!room.players.has(a.target)) return 'اللاعب مو موجود';
      room.hostId = a.target; return;
    case 'react': {
      if (!REACTS.includes(a.e)) return 'تفاعل غير معروف';
      if (Date.now() - (p.reactAt || 0) < 600) return 'شوي شوي 😅';
      p.reactAt = Date.now();
      room.reacts.push({ n: ++room.reactN, by: p.id, e: a.e, t: Date.now() });
      if (room.reacts.length > 12) room.reacts.shift();
      return;
    }
    case 'end': {
      if (!isHost) return 'بس صاحب الغرفة يقدر ينهي اللعبة';
      if (room.game) GAMES[room.game.id].stop?.(room.game.s);
      room.game = null;
      return;
    }
    case 'game': {
      if (!room.game) return 'ما فيه لعبة شغالة';
      return GAMES[room.game.id].action(room, room.game.s, p, a.a || {}, isHost);
    }
    default: return 'أمر غير معروف';
  }
}

// ---------- HTTP ----------
function readBody(req) {
  return new Promise((resolve, reject) => {
    let d = '';
    req.on('data', (c) => { d += c; if (d.length > 10000) { reject(new Error('big')); req.destroy(); } });
    req.on('end', () => { try { resolve(JSON.parse(d || '{}')); } catch (e) { reject(e); } });
  });
}
const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); };
const cleanName = (n) => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 16);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/manifest+json' };

function auth(q) {
  const room = rooms.get(String(q.code || '').toUpperCase());
  const id = room && room.tokens.get(String(q.token || ''));
  return id ? { room, p: room.players.get(id) } : {};
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const q = Object.fromEntries(url.searchParams);
  try {
    if (req.method === 'GET' && url.pathname === '/api/games') {
      return json(res, 200, Object.entries(GAMES).map(([id, g]) => ({ id, name: g.name, emoji: g.emoji, min: g.min, max: g.max, desc: g.desc, rules: g.rules })));
    }
    if (req.method === 'GET' && url.pathname === '/api/stats') {
      let online = 0, playing = 0; const faces = [];
      for (const room of rooms.values()) {
        for (const p of room.players.values()) if (isOn(room, p.id)) { online++;  }
        if (room.game) playing++;
      }
      return json(res, 200, { online, playing, faces });
    }
    if (req.method === 'GET' && url.pathname === '/api/info') return json(res, 200, { lanUrl: lanUrl() });
    if (req.method === 'GET' && url.pathname === '/api/qr') {
      const text = String(q.text || '').slice(0, 200);
      if (!/^https?:\/\//.test(text)) return json(res, 400, { error: 'bad' });
      const svg = await QRCode.toString(text, { type: 'svg', margin: 1, color: { dark: '#14161f', light: '#ffffff' } });
      res.writeHead(200, { 'Content-Type': 'image/svg+xml' });
      return res.end(svg);
    }
    if (req.method === 'POST' && url.pathname === '/api/create') {
      const { name } = await readBody(req);
      if (!cleanName(name)) return json(res, 400, { error: 'اكتب اسمك' });
      const room = createRoom();
      const p = addPlayer(room, cleanName(name));
      return json(res, 200, { code: room.code, token: p.token });
    }
    if (req.method === 'POST' && url.pathname === '/api/join') {
      const { name, code } = await readBody(req);
      const wanted = String(code || '').toUpperCase().trim();
      if (!wanted) return json(res, 400, { error: 'اكتب كود الغرفة' });
      const room = rooms.get(wanted);
      if (room) pruneGone(room);
      if (!room) return json(res, 404, { error: 'الغرفة غير موجودة' });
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
    if (req.method === 'GET' && url.pathname === '/api/events') {
      const { room, p } = auth(q);
      if (!p) return json(res, 404, { error: 'انتهت الجلسة' });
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
      const a = await readBody(req);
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
      res.writeHead(200, { 'Content-Type': (MIME[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8' });
      return fs.createReadStream(file).pipe(res);
    }
    json(res, 404, { error: 'not found' });
  } catch (e) {
    console.error(e);
    json(res, 400, { error: 'طلب غير صالح' });
  }
});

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
