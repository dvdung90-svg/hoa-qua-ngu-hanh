/* Âm thanh tổng hợp bằng WebAudio, không cần file nhạc. */
(function (root) {
'use strict';
let ac, mg, sg, timer, song = null, step = 0, at = 0;
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
const S = { sfxOn: true, musOn: true };
S.unlock = () => { if (!ac) { const X = root.AudioContext || root.webkitAudioContext; if (!X) return; ac = new X(); mg = ac.createGain(); mg.gain.value = .13; mg.connect(ac.destination); sg = ac.createGain(); sg.gain.value = .28; sg.connect(ac.destination); } if (ac.state === 'suspended' && !document.hidden) ac.resume(); };
function tone(f, t, d, type, v, out, f2) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); }
function noise(t, d, v, fr) { const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = fr; g.gain.value = v; s.connect(f).connect(g).connect(sg); s.start(t); }
const FX = {
  tap: t => tone(660, t, .07, 'triangle', .5, sg, 880), hit: t => { noise(t, .1, .9, 900); tone(190, t, .1, 'square', .25, sg, 80); }, crit: t => { noise(t, .18, 1.2, 1500); tone(320, t, .16, 'square', .35, sg, 70); },
  heal: t => [72, 76, 79].forEach((n, i) => tone(hz(n), t + i * .06, .2, 'sine', .4, sg)), shield: t => tone(330, t, .25, 'triangle', .5, sg, 520), die: t => tone(300, t, .35, 'sawtooth', .3, sg, 60),
  K: t => [84, 91].forEach((n, i) => tone(hz(n), t + i * .05, .3, 'triangle', .5, sg)), M: t => [67, 71, 74, 79].forEach((n, i) => tone(hz(n), t + i * .05, .2, 'sine', .5, sg)), T: t => { tone(900, t, .3, 'sine', .4, sg, 300); tone(1200, t + .1, .25, 'sine', .3, sg, 500); }, H: t => { noise(t, .45, 1.3, 420); tone(120, t, .4, 'sawtooth', .25, sg, 300); }, D: t => { noise(t, .4, 1.6, 140); tone(80, t, .4, 'sine', .9, sg, 40); }, X: t => tone(500, t, .5, 'sawtooth', .3, sg, 90),
  warn: t => [0, .18].forEach(x => tone(440, t + x, .13, 'square', .25, sg)), win: t => [72, 76, 79, 84, 79, 84].forEach((n, i) => tone(hz(n), t + i * .12, .28, 'triangle', .6, sg)), lose: t => [67, 64, 60].forEach((n, i) => tone(hz(n), t + i * .22, .4, 'sine', .5, sg)),
  up: t => [72, 79, 84].forEach((n, i) => tone(hz(n), t + i * .07, .2, 'triangle', .55, sg)), evo: t => [60, 64, 67, 72, 76, 79, 84, 88].forEach((n, i) => tone(hz(n), t + i * .08, .5, 'triangle', .45, sg)), coin: t => [88, 93].forEach((n, i) => tone(hz(n), t + i * .06, .16, 'square', .18, sg)),
};
S.sfx = n => { if (!ac || !S.sfxOn || !FX[n] || ac.state !== 'running') return; FX[n](ac.currentTime); };
// Nhạc nền: ngũ cung, mỗi bài 32 nhịp
const SONG = {
  home: { bpm: 108, lead: [76, 0, 79, 81, 84, 0, 81, 79, 76, 0, 74, 72, 74, 0, 0, 0, 72, 0, 74, 76, 79, 0, 76, 74, 72, 0, 69, 67, 72, 0, 0, 0], bass: [48, 55, 45, 52, 41, 48, 43, 50], type: 'triangle' },
  battle: { bpm: 146, lead: [69, 69, 72, 0, 74, 72, 69, 0, 76, 0, 74, 72, 74, 0, 69, 0, 69, 69, 72, 0, 74, 76, 79, 0, 76, 74, 72, 74, 69, 0, 0, 0], bass: [45, 45, 41, 43, 45, 45, 43, 45], type: 'square', drum: 1 },
  boss: { bpm: 158, lead: [64, 0, 64, 67, 0, 64, 70, 69, 64, 0, 64, 67, 72, 0, 70, 67, 64, 0, 64, 67, 0, 64, 74, 72, 70, 69, 67, 0, 64, 0, 64, 0], bass: [40, 40, 43, 41, 40, 40, 46, 45], type: 'sawtooth', drum: 1 },
};
function tick() {
  if (!ac || !song || !S.musOn || ac.state !== 'running') return;
  const q = 30 / song.bpm; if (at < ac.currentTime) at = ac.currentTime + .05;
  while (at < ac.currentTime + .25) { const i = step % 32, n = song.lead[i]; if (n) tone(hz(n), at, q * 1.6, song.type, song.type === 'triangle' ? .5 : .16, mg); if (i % 2 === 0) tone(hz(song.bass[i >> 2] + (i % 4 ? 12 : 0)), at, q * 1.8, 'triangle', .5, mg); if (song.drum && i % 4 === 0) tone(130, at, .1, 'sine', .9, mg, 45); step++; at += q; }
}
S.music = n => { if (song === SONG[n]) return; song = SONG[n] || null; step = 0; at = 0; if (!timer) timer = setInterval(tick, 90); };
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
root.Snd = S;
})(this);
