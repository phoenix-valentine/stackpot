// An original little tune for the trailer, made of maths. 120 beats a minute, C major, like the game's sounds. -> music.f32 (stereo, 48 kHz)
const fs = require('fs'), SR = 48000, BAR = 2, B = 0.5, BARS = 28, LEN = BARS * BAR, N = LEN * SR, L = new Float32Array(N), R = new Float32Array(N), WL = new Float32Array(N), WR = new Float32Array(N);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, hz = m => 440 * 2 ** ((m - 69) / 12);
function add(t, dur, g, pan, wet, f) { const s = Math.round(t * SR), n = Math.min(Math.round(dur * SR), N - s), l = g * Math.cos((pan + 1) * Math.PI / 4) * 1.41, r = g * Math.sin((pan + 1) * Math.PI / 4) * 1.41;
  for (let i = 0; i < n; i++) { const v = f(i / SR) * Math.min(1, (n - i) / 400); L[s + i] += v * l; R[s + i] += v * r; WL[s + i] += v * l * wet; WR[s + i] += v * r * wet; } }
const S = Math.sin, P2 = Math.PI * 2, E = Math.exp;
const marimba = (t, m, g, p = 0) => { const w = P2 * hz(m); add(t, 0.7, g, p, 0.25, x => (S(w * x) * E(-x * 7) + 0.28 * S(w * 3.93 * x) * E(-x * 22) + 0.08 * S(w * 9.2 * x) * E(-x * 60)) * Math.min(1, x * 700)); };
const bell = (t, m, g, p = 0) => { const w = P2 * hz(m); add(t, 1.6, g, p, 0.5, x => (S(w * x) * E(-x * 3.2) + 0.3 * S(w * 2.756 * x) * E(-x * 6) + 0.1 * S(w * 5.4 * x) * E(-x * 14)) * Math.min(1, x * 500)); };
const bass = (t, m, d, g) => { const w = P2 * hz(m); add(t, d, g, 0, 0, x => (S(w * x) + 0.35 * S(2 * w * x) * E(-x * 5) + 0.12 * S(3 * w * x) * E(-x * 9)) * Math.min(1, x * 200) * E(-x * 2.2)); };
const pad = (t, m, d, g, p) => { const w = P2 * hz(m); add(t, d + 0.4, g, p, 0.6, x => (S(w * x) + 0.5 * S(w * 1.003 * x) + 0.2 * S(2 * w * x)) * Math.min(1, x * 3) * Math.min(1, (d + 0.4 - x) * 2.5)); };
const kick = (t, g) => add(t, 0.3, g, 0, 0, x => S(P2 * (48 * x + 9 * (1 - E(-x * 32)))) * E(-x * 11) * Math.min(1, x * 900));
const noise = (t, d, g, k, p, hp) => { let a = 0, b = 0; add(t, d, g, p, 0.12, x => { const n = rnd() * 2 - 1; a += (n - a) * hp; b = n - a; return b * E(-x * k) * Math.min(1, x * 900); }); };
const shaker = (t, g) => noise(t, 0.07, g, 60, 0.35, 0.75), clap = (t, g) => { noise(t, 0.16, g, 26, -0.1, 0.3); noise(t + 0.012, 0.14, g * 0.7, 30, 0.15, 0.3); };
const CH = [[48, 52, 55], [43, 47, 50], [45, 48, 52], [41, 45, 48]];                 // C  G  Am  F, one a bar
const TUNE = [[76, 0, 79, 76, 0, 72, 74, 76], [74, 0, 79, 74, 0, 71, 74, 0], [72, 0, 76, 72, 0, 69, 72, 76], [77, 0, 76, 74, 0, 72, 74, 0]];
const TUNE2 = [[79, 0, 84, 79, 76, 0, 79, 84], [83, 0, 79, 83, 86, 0, 83, 79], [84, 0, 81, 84, 88, 0, 84, 81], [81, 0, 84, 81, 86, 84, 83, 0]];
// energy of every bar: 0 thin ... 3 full
const EN = [3, 1, 1, 1, 2, 2, 2, 2, 3, 3, 2, 2, 2, 0, 0, 3, 3, 3, 3, 3, 2, 2, 2, 2, 3, 3, 3, -1];
for (let b = 0; b < BARS; b++) { const t = b * BAR, c = CH[b % 4], e = EN[b], tune = e >= 3 ? TUNE2[b % 4] : TUNE[b % 4];
  if (e < 0) { [48, 55, 60, 64, 67, 72].forEach((m, i) => marimba(t + i * 0.03, m, 0.16, (i - 2.5) / 5)); bell(t, 84, 0.12); bell(t + 0.06, 79, 0.09); bass(t, 36, 1.8, 0.3); c && [60, 64, 67].forEach((m, i) => pad(t, m, 1.1, 0.03, i - 1)); continue; }
  c.forEach((m, i) => pad(t, m + 12, BAR, 0.018 + 0.006 * e, (i - 1) * 0.7));
  if (e >= 1) { [0, 1.5, 2, 3.5].forEach((q, i) => bass(t + q * B, c[0] - 12 + (i === 3 ? 7 : 0), 0.45, 0.24)); } else bass(t, c[0] - 12, 1.8, 0.2);
  const arp = [0, 1, 2, 1, 0, 1, 2, 1]; for (let k = 0; k < 8; k++) marimba(t + k * B / 2, c[arp[k]] + 12, 0.055 + 0.012 * e, k % 2 ? 0.4 : -0.4);
  tune.forEach((m, k) => { if (m) { marimba(t + k * B / 2, m, e >= 2 ? 0.13 : 0.1, 0.1); if (e >= 3) bell(t + k * B / 2, m, 0.045, -0.2); } });
  if (e >= 1) for (let k = 0; k < 8; k++) shaker(t + k * B / 2, k % 2 ? 0.05 : 0.03);
  if (e >= 2) { for (let q = 0; q < 4; q += e >= 3 ? 1 : 2) kick(t + q * B, 0.42); [1, 3].forEach(q => clap(t + q * B, 0.075)); }
  if (b === 14) for (let k = 0; k < 16; k++) { clap(t + k * B / 4, 0.01 + k * 0.004); marimba(t + k * B / 4, [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96][k], 0.03 + k * 0.005, 0); }   // the climb into the finale
}
// a small room: four echoes per side with damping
for (const [w, o, ds] of [[WL, L, [0.0297, 0.0411, 0.0533, 0.0671]], [WR, R, [0.0313, 0.0437, 0.0501, 0.0709]]]) for (const d of ds) { const n = Math.round(d * SR), buf = new Float32Array(n); let lp = 0; for (let i = 0, j = 0; i < N; i++, j = (j + 1) % n) { const y = buf[j]; lp += (y - lp) * 0.45; buf[j] = w[i] + lp * 0.74; o[i] += y * 0.22; } }
const out = new Float32Array(N * 2); let pk = 0; for (let i = 0; i < N; i++) { out[2 * i] = L[i]; out[2 * i + 1] = R[i]; pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); }
fs.writeFileSync('music.f32', Buffer.from(out.buffer)); console.log('music', LEN, 's, peak', pk.toFixed(2));
