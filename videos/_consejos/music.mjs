// Sintetizador de la música de los consejos (sale de bad-gift/director/make-music.mjs). play recibe los instrumentos y coloca las notas sobre los cortes.
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
export function makeMusic({ slug, seed: seed0 = 71, play }) {
const dir = join(import.meta.dirname, '..', slug);
const script = JSON.parse(readFileSync(join(dir, 'script.json'), 'utf8'));
const shots = JSON.parse(readFileSync(join(dir, 'shots.json'), 'utf8'));
const T = id => shots.shots.find(s => s.id.startsWith(id + '-')).from / shots.fps;
const DUR = script.duration, SR = 48000, N = Math.round(DUR * SR), TAU = Math.PI * 2;
const L = new Float32Array(N), R = new Float32Array(N);
let seed = seed0; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), ns = () => rnd() * 2 - 1;
const hz = m => 440 * 2 ** ((m - 69) / 12);
// todo lo que suena pasado el final vuelve a entrar por el principio: el bucle no corta las colas
const put = (i, s, pan) => { const k = ((i % N) + N) % N; L[k] += s * (1 - pan) * 0.5; R[k] += s * (1 + pan) * 0.5; };
// cortes de la banda: las notas no pasan de aquí
let gate = Infinity;
const lenTo = (t0, len) => Math.max(0, Math.min(len, gate - t0));

function pluck(t0, m, v = 0.4, pan = 0, len = 1.1, bend = 0) {
  len = lenTo(t0, len); const P = Math.max(2, Math.round(SR / hz(m))), b = new Float32Array(P); let y = 0; for (let i = 0; i < P; i++) { y += 0.42 * (ns() - y); b[i] = y * 2; }
  const n = Math.round(len * SR), i0 = Math.round(t0 * SR); let p = 0, prev = 0;
  for (let i = 0; i < n; i++) { const q = (p + (bend ? bend * Math.sin(i / SR * 9) : 0) + P) % P, a = Math.floor(q), x = b[p]; b[p] = 0.994 * 0.5 * (x + b[(p + 1) % P]); const s = (b[a % P] + prev) * 0.5 * v * Math.min(1, (n - i) / (0.015 * SR)); prev = b[a % P]; p = (p + 1) % P; put(i0 + i, s, pan); }
}
function bass(t0, m, v = 0.4, len = 0.3, slide = 0) { len = lenTo(t0, len); const n = Math.round(len * SR), i0 = Math.round(t0 * SR); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += TAU * hz(m + slide * t / len) / SR; const e = Math.min(1, t / 0.006) * Math.exp(-t * 3.2) * Math.min(1, (len - t) / 0.03); put(i0 + i, Math.tanh(1.9 * (Math.sin(ph) + 0.35 * Math.sin(2 * ph))) * e * v, 0); } }
function kick(t0, v = 0.8, deep = 0) { const n = Math.round((0.28 + deep) * SR), i0 = Math.round(t0 * SR); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += TAU * (46 + 115 * Math.exp(-t * 34)) / SR; put(i0 + i, (Math.sin(ph) * Math.exp(-t / (0.085 + deep * 0.5)) + ns() * 0.16 * Math.exp(-t / 0.003)) * v, 0); } }
function tom(t0, f = 120, v = 0.5, pan = 0) { const n = Math.round(0.22 * SR), i0 = Math.round(t0 * SR); let ph = 0, y = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += TAU * f * (1 + 0.5 * Math.exp(-t * 28)) / SR; y += 0.18 * (ns() - y); put(i0 + i, (Math.sin(ph) * Math.exp(-t / 0.075) + y * 0.9 * Math.exp(-t / 0.02)) * v, pan); } }
function clap(t0, v = 0.4) { for (const [d, p] of [[0, -0.4], [0.011, 0.4], [0.021, 0]]) { const n = Math.round(0.13 * SR), i0 = Math.round((t0 + d) * SR); let a = 0, b = 0; for (let i = 0; i < n; i++) { const x = ns(); a += 0.3 * (x - a); b += 0.06 * (x - b); put(i0 + i, (a - b) * v * 1.5 * Math.exp(-i / SR / (d > 0.02 ? 0.045 : 0.01)), p); } } }
function shaker(t0, v = 0.08, pan = 0.3) { const n = Math.round(0.05 * SR), i0 = Math.round(t0 * SR); let a = 0, b = 0; for (let i = 0; i < n; i++) { const x = ns(); a += 0.5 * (x - a); b += 0.2 * (x - b); put(i0 + i, (a - b) * v * Math.sin(Math.PI * i / n), pan); } }
// violín: sierra filtrada con vibrato; nunca por encima de ~900 Hz de fundamental
function fiddle(t0, m, len, v = 0.16, pan = -0.2, wob = 0) { len = lenTo(t0, len); const n = Math.round(len * SR), i0 = Math.round(t0 * SR); let p1 = 0, p2 = 0, y = 0, z = 0; for (let i = 0; i < n; i++) { const t = i / SR, f = hz(m - 0.5 * Math.exp(-t * 40)) * (1 + 0.006 * Math.sin(TAU * 5.6 * t) * Math.min(1, t / 0.2) + wob * Math.sin(TAU * 1.6 * (t0 + t))); p1 = (p1 + f / SR) % 1; p2 = (p2 + f * 1.004 / SR) % 1; const s = p1 + p2 - 1; y += 0.16 * (s - y); z += 0.16 * (y - z); put(i0 + i, z * v * 2 * Math.min(1, t / 0.025) * Math.min(1, (len - t) / 0.04), pan); } }
// metal grave (marcha del rey y golpes)
function drone(t0, t1, ms, v) { for (const m of ms) { let ph = 0; for (let i = Math.round(t0 * SR); i < Math.round(t1 * SR); i++) { const t = i / SR; ph += TAU * hz(m) / SR; put(i, (Math.sin(ph) + 0.3 * Math.sin(2 * ph) + 0.1 * Math.sin(3 * ph)) * v * Math.min(1, (t - t0) / 0.4, (t1 - t) / 0.25) * (1 + 0.15 * Math.sin(t * 2 + m)), 0); } } }
function riser(t0, t1, v = 0.25) { let y = 0, ph = 0; for (let i = Math.round(t0 * SR); i < Math.round(t1 * SR); i++) { const k = (i / SR - t0) / (t1 - t0); y += (0.02 + 0.3 * k * k) * (ns() - y); ph += TAU * (110 + 330 * k * k) / SR; put(i, (y * 1.2 + Math.sin(ph) * 0.35) * v * k * k, 0.3 * Math.sin(k * 20)); } }
function boom(t0, v = 1) { let ph = 0, y = 0; const i0 = Math.round(t0 * SR); for (let i = 0; i < 0.95 * SR; i++) { const t = i / SR; ph += TAU * (34 + 90 * Math.exp(-t * 14)) / SR; y += 0.12 * (ns() - y); put(i0 + i, (Math.tanh(1.6 * Math.sin(ph)) * Math.exp(-t / 0.24) + y * 1.3 * Math.exp(-t / 0.06)) * v * Math.min(1, (0.95 - t) / 0.1), 0); } }

// caja de música en registro medio (nada de agudos), pizzicato, contrabajo y cascabel suave
function box(t0, m, v = 0.22, pan = 0, len = 0.9) { len = lenTo(t0, len); const n = Math.round(len * SR), i0 = Math.round(t0 * SR), f = hz(m); for (let i = 0; i < n; i++) { const t = i / SR; put(i0 + i, (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * 2 * f * t) * Math.exp(-t * 6) + 0.1 * Math.sin(TAU * 4 * f * t) * Math.exp(-t * 18)) * Math.exp(-t * 4.2) * v * Math.min(1, t / 0.004, (len - t) / 0.03), pan); } }
// acordes [bajo, notas]
const CH = { C: [36, [60, 64, 67]], F: [41, [60, 65, 69]], G: [43, [59, 62, 67]], Am: [45, [60, 64, 69]], Dm: [38, [62, 65, 69]], E: [40, [59, 64, 68]] };
// tramo de t0 a t1 repartido en los tiempos de la lista: mel = [nota|0, duración en tiempos]…, ac = un acorde cada 2 tiempos
function tune(t0, t1, ac, mel, o = {}) {
  const { v = 0.24, bs = 0.3, dr = 1, pz = 0.2, bells = 1 } = o, beats = ac.length * 2, b = (t1 - t0) / beats; gate = t1 + 0.12;
  ac.forEach((c, k) => { const [r, ns3] = CH[c], t = t0 + k * 2 * b; bass(t, r, bs, b * 0.9); bass(t + b, r + 7, bs * 0.75, b * 0.8); for (const q of [0.5, 1.5]) ns3.forEach((n, i) => pluck(t + q * b, n, pz, (i - 1) * 0.4, 0.3)); if (dr) { kick(t, 0.5 * dr); clap(t + b, 0.16 * dr); } if (bells) for (let q = 0; q < 4; q++) shaker(t + q * b / 2, 0.075 * bells * (q % 2 ? 1 : 0.6), 0.35); });
  let q = 0; for (const [n, d] of mel) { if (n && q < beats) { box(t0 + q * b, n, v, -0.15, b * d + 0.5); pluck(t0 + q * b, n, v * 0.7, 0.2, 0.5); } q += d; } gate = Infinity;
}
const P = id => T(id), E1 = id => { const s = shots.shots.find(q => q.id.startsWith(id + '-')); return s.to / shots.fps; };
// koto: cuerda pulsada larga con un punteo previo. Escala de fiesta (do re mi sol la) y, con mamá, la escala oscura (la si♭ re mi fa)
const koto = (t, m, v = 0.4, pan = 0, len = 1.4) => { pluck(t - 0.035, m - 12, v * 0.35, pan, 0.3); pluck(t, m, v, pan, len, 0.6); };
const gliss = (t, ns3, d = 0.05, v = 0.3) => ns3.forEach((n, i) => koto(t + i * d, n, v, -0.4 + 0.8 * i / ns3.length, 1.0));
// taiko suave: el pulso del festival
const taiko = (t, v = 0.6) => { boom(t, v * 0.55); tom(t, 78, v * 0.7); };
function fest(t0, t1, ac, mel, o = {}) { tune(t0, t1, ac, mel, { pz: 0.12, bells: 0.8, ...o }); const b = (t1 - t0) / (ac.length * 2); let q = 0; gate = t1 + 0.12; for (const [n, d] of mel) { if (n && q < ac.length * 2) koto(t0 + q * b, n, 0.32, 0.25, b * d + 0.7); q += d; } gate = Infinity; if (o.tk !== 0) ac.forEach((_, k) => { tom(t0 + (k * 2 + 1.5) * b, 100, 0.2, -0.3); tom(t0 + (k * 2 + 1.75) * b, 116, 0.17, 0.3); }); }
const stab = (t, ns3, v = 0.2) => ns3.forEach(n => { box(t, n, v, 0, 0.5); koto(t, n, v * 1.3, 0.2, 0.5); });
const A = [[67, .5], [69, .5], [72, .5], [69, .5], [67, 1], [64, 1]], B = [[62, .5], [64, .5], [67, .5], [69, .5], [67, 2]], C = [[72, .5], [69, .5], [67, .5], [64, .5], [62, .5], [64, .5], [67, 1]];
const hit = (t, v = 1) => { boom(t, v * 0.7); tom(t, 90, v * 0.5); };
const run = (t0, t1, ns3, v = 0.3) => { let i = 0; for (let t = t0; t < t1 - 0.05; t += 0.115, i++) { const n = ns3[i % ns3.length]; bass(t, n, v, 0.1); if (i % 2 === 0) kick(t, 0.45); else shaker(t, 0.14, 0.3); pluck(t, n + 24, v * 0.6, i % 2 ? 0.35 : -0.35, 0.12); } };
// marcha de juguete: bajo-acorde a pulso b, con la melodía M en corcheas (null = silencio); empieza siempre en el corte
const march = (t0, t1, cs, M = [], o = {}) => { const { tr = 0, v = 0.3, dr = 0.6, b = 0.215, fid = 0, oct = 0 } = o; gate = t1 + 0.08; for (let i = 0; t0 + i * b < t1 - 0.04; i++) { const t = t0 + i * b, [r, ch] = CH[cs[Math.floor(i / 4) % cs.length]]; if (i % 2 === 0) { bass(t, r + tr + (i % 4 === 2 ? 7 : 0), 0.32, b * 1.5); kick(t, 0.55 * dr); } else { ch.forEach((n, j) => pluck(t, n + tr, 0.13, (j - 1) * 0.4, 0.2)); clap(t, 0.13 * dr); } shaker(t + b / 2, 0.07 * dr, 0.2); const m = M.length ? M[i % M.length] : null; if (m != null) { box(t, m + tr + oct, v, -0.12, b * 1.5); if (fid) fiddle(t, m + tr - 12, b * 0.95, fid, 0.2); } } gate = Infinity; };
const chime = (t, ns, d = 0.05, v = 0.3) => ns.forEach((n, i) => box(t + i * d, n, v, i % 2 ? 0.3 : -0.3, 0.6));
const roll = (t, n = 4, f = 80) => { for (let i = 0; i < n; i++) tom(t + i * 0.08, f + i * 14, 0.35 + i * 0.1); };
const PT = [72, null, 74, 76, 79, null, 76, null, 74, 76, 77, 74, 72, null, 67, null];
const croak = (t, v = 0.3) => { bass(t, 33, v, 0.09); bass(t + 0.1, 38, v, 0.13); fiddle(t, 45, 0.07, 0.07, 0.2); fiddle(t + 0.1, 50, 0.12, 0.08, 0.2); };

play({ P, E1, DUR, T, pluck, bass, kick, tom, clap, shaker, fiddle, drone, riser, boom, box, tune, koto, gliss, taiko, stab, hit, run, march, chime, roll, croak, CH, PT, hz });
// ---------- mezcla: agudos suaves, compresión ligera y el mismo nivel medio que music.js (−15,8 dB RMS) ----------
for (const d of [L, R]) { let y = 0, z = 0, h = d[N - 1], x0 = d[N - 1]; for (let i = 0; i < N; i++) { y += 0.52 * (d[i] - y); z += 0.62 * (y - z); const x = z; h = 0.9975 * (h + x - x0); x0 = x; d[i] = h; } }
let sum = 0; for (let i = 0; i < N; i++) sum += L[i] ** 2 + R[i] ** 2;
let g = 10 ** (-15.8 / 20) / Math.sqrt(sum / (2 * N));
for (let k = 0; k < 4; k++) { let s = 0; for (let i = 0; i < N; i++) s += Math.tanh(L[i] * g) ** 2 + Math.tanh(R[i] * g) ** 2; g *= 10 ** (-15.8 / 20) / Math.sqrt(s / (2 * N)); }
const b = Buffer.alloc(44 + N * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + N * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(N * 4, 40);
let peak = 0; for (let i = 0; i < N; i++) { const l = Math.tanh(L[i] * g) * 0.95, r = Math.tanh(R[i] * g) * 0.95; peak = Math.max(peak, Math.abs(l), Math.abs(r)); b.writeInt16LE(Math.round(l * 32767), 44 + i * 4); b.writeInt16LE(Math.round(r * 32767), 46 + i * 4); }
mkdirSync(join(dir, 'sfx'), { recursive: true }); writeFileSync(join(dir, 'sfx/music.wav'), b);
const rmsAt = (a, c) => { let s = 0; for (let i = Math.round(a * SR); i < Math.round(c * SR); i++) s += (Math.tanh(L[i] * g)) ** 2; return (10 * Math.log10(s / ((c - a) * SR) + 1e-12)).toFixed(1); };
console.log(`${slug} music.wav ${DUR}s · pico ${peak.toFixed(2)} · dB por cuartos: ${[0, 1, 2, 3].map(i => rmsAt(i * DUR / 4, (i + 1) * DUR / 4)).join(' | ')}`);
}
