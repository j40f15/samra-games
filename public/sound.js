// أصوات سمرة: عود، دربكة، ورق — تنصنع بالمتصفح بدون ملفات. تقدر تطفيها من زر 🔊
let soundOn = localStorage.getItem('samra-sound') !== 'off', actx = null, master = null, noiseBuf = null;

function ctx() {
  if (!actx) {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    master = actx.createDynamicsCompressor();
    master.threshold.value = -18; master.ratio.value = 4;
    const out = actx.createGain(); out.gain.value = 0.9;
    master.connect(out).connect(actx.destination);
    noiseBuf = actx.createBuffer(1, actx.sampleRate * 0.5, actx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (actx.state === 'suspended') actx.resume();
  return actx;
}

// نقرة عود: خوارزمية الوتر المنتوف (Karplus-Strong) بصوت دافي
const oudCache = new Map();
function oud(freq, when = 0, vol = 0.32, dur = 1.1) {
  const sr = actx.sampleRate, key = Math.round(freq);
  let buf = oudCache.get(key);
  if (!buf) {
    const n = Math.floor(sr * dur), p = Math.max(2, Math.round(sr / freq));
    buf = actx.createBuffer(1, n, sr);
    const d = buf.getChannelData(0), ring = new Float32Array(p);
    for (let i = 0; i < p; i++) ring[i] = (Math.random() * 2 - 1) * (1 - i / p * 0.6);
    let idx = 0, prev = 0;
    for (let i = 0; i < n; i++) {
      const cur = ring[idx], nxt = ring[(idx + 1) % p];
      const v = 0.996 * (0.5 * (cur + nxt));
      ring[idx] = v; d[i] = cur * 0.7 + prev * 0.3; prev = cur;
      idx = (idx + 1) % p;
    }
    oudCache.set(key, buf);
  }
  const t = actx.currentTime + when, s = actx.createBufferSource(), g = actx.createGain(), f = actx.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 2600; f.Q.value = 0.7;
  s.buffer = buf; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur);
}

// دربكة: «دم» غامق و«تك» حاد
function doum(when = 0, vol = 0.55) {
  const t = actx.currentTime + when, o = actx.createOscillator(), g = actx.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(62, t + 0.18);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
  o.connect(g).connect(master); o.start(t); o.stop(t + 0.35);
}
function noise(when, dur, vol, type, freq, q = 1) {
  const t = actx.currentTime + when, s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 0.3); s.stop(t + dur + 0.02);
}
function tak(when = 0, vol = 0.35) {
  noise(when, 0.07, vol, 'bandpass', 3200, 1.2);
  const t = actx.currentTime + when, o = actx.createOscillator(), g = actx.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(700, t); o.frequency.exponentialRampToValueAtTime(380, t + 0.04);
  g.gain.setValueAtTime(vol * 0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  o.connect(g).connect(master); o.start(t); o.stop(t + 0.08);
}
// رق: خشخشة الصنوج
const riq = (when = 0, vol = 0.12) => { noise(when, 0.16, vol, 'highpass', 7000, 0.5); noise(when + 0.02, 0.12, vol * 0.6, 'bandpass', 9500, 3); };

// مقام حجاز على درجة ري (D): ري، مي♭، فا#، صول، لا، سي♭، دو، ري
const HIJAZ = [293.7, 311.1, 370, 392, 440, 466.2, 523.3, 587.3];

const SFX = {
  tap: () => tak(0, 0.18),
  swipe: () => riq(0, 0.06),
  pop: () => { tak(0, 0.22); riq(0.01, 0.05); },
  notify: () => { doum(0, 0.45); tak(0.14, 0.25); },
  join: () => { [0, 2, 4].forEach((n, i) => oud(HIJAZ[n], i * 0.11, 0.28)); riq(0.3, 0.08); },
  win: () => {
    // إيقاع مقسوم مع جملة حجاز صاعدة
    [[0, 'd'], [0.18, 't'], [0.36, 't'], [0.54, 'd'], [0.72, 't'], [0.9, 'd'], [1.08, 't'], [1.26, 'r']].forEach(([w, k]) => (k === 'd' ? doum(w) : k === 't' ? tak(w) : riq(w, 0.14)));
    [0, 1, 2, 3, 4, 7].forEach((n, i) => oud(HIJAZ[n], 0.05 + i * 0.18, 0.3, i === 5 ? 1.6 : 0.9));
  },
};

function play(name) {
  if (!soundOn) return;
  try { ctx(); SFX[name]?.(); } catch {}
}

function syncSoundBtns() {
  document.querySelectorAll('.snd-btn').forEach((b) => { b.textContent = soundOn ? '🔊' : '🔇'; b.title = soundOn ? 'اطفِ الصوت' : 'شغّل الصوت'; });
}
function toggleSound() {
  soundOn = !soundOn; localStorage.setItem('samra-sound', soundOn ? 'on' : 'off');
  syncSoundBtns(); play('join');
}

document.addEventListener('pointerdown', (e) => { if (e.target.closest('.btn:not(.snd-btn), .theme-opt, .pc-play, .pen-o')) play('tap'); }, true);
document.addEventListener('DOMContentLoaded', syncSoundBtns);
