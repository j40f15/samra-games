// أصوات خفيفة مولّدة بالمتصفح (بدون ملفات صوت) — تقدر تطفيها من زر 🔊
let soundOn = localStorage.getItem('samra-sound') !== 'off', actx = null;

function tone(freq, dur, type = 'sine', vol = 0.05, when = 0) {
  const t = actx.currentTime + when, o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
}

const SFX = {
  tap: () => tone(620, 0.06, 'triangle', 0.035),
  swipe: () => tone(480, 0.05, 'sine', 0.025),
  join: () => [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'sine', 0.06, i * 0.09)),
  notify: () => { tone(880, 0.09, 'sine', 0.035); tone(1175, 0.12, 'sine', 0.035, 0.08); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.06, i * 0.12)),
};

function play(name) {
  if (!soundOn) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    SFX[name]?.();
  } catch {}
}

function syncSoundBtns() {
  document.querySelectorAll('.snd-btn').forEach((b) => { b.textContent = soundOn ? '🔊' : '🔇'; b.title = soundOn ? 'اطفِ الصوت' : 'شغّل الصوت'; });
}
function toggleSound() {
  soundOn = !soundOn; localStorage.setItem('samra-sound', soundOn ? 'on' : 'off');
  syncSoundBtns(); play('tap');
}

document.addEventListener('pointerdown', (e) => { if (e.target.closest('.btn:not(.snd-btn), .theme-opt, .gal-dots i')) play('tap'); }, true);
document.addEventListener('DOMContentLoaded', syncSoundBtns);
