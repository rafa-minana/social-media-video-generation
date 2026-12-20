// Usage: node music.js videos/<name> [--out file.wav] [--theme <tema>]
// Música de fondo temática, sintetizada por código (determinista, sin descargas ni licencias), para cualquier vídeo.
// Lee "music" de script.json:
//   "music": { "theme": "medieval", "sections": [{ "from": "P01", "mood": "calm" }, { "from": "P11", "mood": "dark" }],
//              "volume": 0.13, "key": "D", "seed": 3 }
//   - theme: paleta de instrumentos y tempo (ver THEMES). Elige el que encaje con el tema del vídeo.
//   - sections: desde qué plano (prefijo de shot.id) cambia el ánimo (ver MOODS). Sin sections, todo "calm".
//   - volume: 0.13 por defecto (la intensidad de la casa: unos 17 dB por debajo de la voz). No lo subas sin que lo pidan.
// Escribe videos/<name>/sfx/music.wav (dura script.duration y acaba en la tónica; con script.fadeOut > 0, final cerrado:
// la tónica se apaga en los últimos max(fadeOut, 1,5) s; sin fadeOut, corte limpio para el bucle) y pone o
// actualiza su sonido en script.json: { t: 0, file: ".../sfx/music.wav", volume }.
// Ejecútalo con la voz final ya puesta (después de vo.js o de la alineación de ElevenLabs): usa la duración y los planos.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname);
const dir = process.argv[2]?.replace(/\/$/, '');
if (!dir) throw new Error('usage: node music.js videos/<name> [--out file.wav]');
const outIdx = process.argv.indexOf('--out');
const path = f => join(root, dir, f);
const script = JSON.parse(readFileSync(path('script.json'), 'utf8'));
const shots = existsSync(path('shots.json')) ? JSON.parse(readFileSync(path('shots.json'), 'utf8')) : null;
const cfg = { theme: 'piano', volume: 0.13, key: 'D', sections: [{ from: null, mood: 'calm' }], ...script.music };
const themeIdx = process.argv.indexOf('--theme'); if (themeIdx > 0) cfg.theme = process.argv[themeIdx + 1];   // para probar otro tema sin tocar script.json

// ---------------- temas: qué instrumento hace cada papel ----------------
// bass / arp / lead / pad / drums; lp = corte del paso bajo final (evita agudos que suenen a pitidos o pájaros)
export const THEMES = {
  medieval: { tempo: 80, lp: 1400, bass: 'lute', arp: 'lute', lead: 'recorder', pad: 'drone', about: 'Edad Media, castillos, campesinos, peste: laúd, flauta dulce, bordón de gaita' },
  ancient: { tempo: 84, lp: 1800, bass: 'lute', arp: 'harp', lead: 'ney', pad: 'strings', drums: true, about: 'Roma, Egipto, Grecia, imperios antiguos: arpa, flauta de caña, cuerdas, tambor grave' },
  space: { tempo: 68, lp: 2200, bass: 'sub', arp: 'bell', lead: 'sine', pad: 'warm', about: 'espacio, planetas, Luna, universo: campanas suaves, colchón cálido, bajo profundo' },
  nature: { tempo: 84, lp: 2000, bass: 'lute', arp: 'marimba', lead: 'recorder', pad: 'warm', about: 'Tierra, océanos, animales, clima: marimba, flauta, colchón cálido' },
  body: { tempo: 76, lp: 2000, bass: 'piano', arp: 'piano', lead: 'piano', pad: 'warm', about: 'cuerpo humano, salud, mente: piano íntimo con colchón' },
  tech: { tempo: 100, lp: 2400, bass: 'synth', arp: 'synth', lead: 'soft', pad: 'warm', about: 'futuro, tecnología, IA, ciencia moderna: sintetizador punteado y colchón' },
  horror: { tempo: 60, lp: 1500, bass: 'sub', arp: 'bell', lead: null, pad: 'dark', about: 'catástrofes, extinción, miedo: bordón oscuro y campanas sueltas' },
  piano: { tempo: 76, lp: 2000, bass: 'piano', arp: 'piano', lead: 'piano', pad: 'warm', about: 'comodín para cualquier tema: piano y colchón' },
};
// ---------------- ánimos: armonía (relativa a la tónica) y cuánto se mueve ----------------
// acordes como [desplazamiento en semitonos, 'm' | 'M']
export const MOODS = {
  calm: { prog: [[0, 'm'], [-2, 'M'], [0, 'm'], [-5, 'm']], arp: 'eighths', about: 'tranquilo, algo melancólico (dórico)' },
  dark: { prog: [[0, 'm'], [-4, 'M'], [-7, 'm'], [-5, 'M']], arp: 'halves', pad: 1.3, about: 'oscuro, lento, casi solo colchón' },
  tense: { prog: [[0, 'm'], [1, 'M'], [0, 'm'], [1, 'M']], arp: 'pulse', pad: 1.2, about: 'tensión, peligro, cuenta atrás (frigio)' },
  bright: { prog: [[0, 'M'], [-2, 'M'], [-7, 'M'], [0, 'M']], arp: 'eighths', melody: true, about: 'luminoso, victoria, alivio (mixolidio)' },
  hopeful: { prog: [[0, 'M'], [7, 'M'], [-3, 'm'], [5, 'M']], arp: 'eighths', melody: true, about: 'esperanza, descubrimiento' },
  epic: { prog: [[0, 'm'], [-4, 'M'], [3, 'M'], [-2, 'M']], arp: 'quarters', melody: true, drums: true, about: 'grandioso, escala enorme, revelación' },
};
const KEYS = { C: 48, 'C#': 49, D: 50, Eb: 51, E: 52, F: 53, 'F#': 54, G: 43, Ab: 44, A: 45, Bb: 46, B: 47 };

const theme = THEMES[cfg.theme] ?? (() => { throw new Error(`music.theme "${cfg.theme}" no existe: ${Object.keys(THEMES).join(', ')}`); })();
const DUR = script.duration, SR = 48000, N = Math.round(DUR * SR), L = new Float32Array(N), R = new Float32Array(N);
const BEAT = 60 / theme.tempo, BAR = 4 * BEAT, ROOT = KEYS[cfg.key] ?? 50;
let seed = (cfg.seed ?? [...dir].reduce((a, c) => a + c.charCodeAt(0), 7)) % 2147483646 + 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const hz = m => 440 * 2 ** ((m - 69) / 12);
const add = (i, s, pan) => { if (i >= 0 && i < N) { L[i] += s * (1 - pan) * 0.5; R[i] += s * (1 + pan) * 0.5; } };

// ---------------- instrumentos ----------------
function ks(t0, m, vel, pan, len, decay = 0.996, soft = 0.35) {             // cuerda punteada (laúd, arpa)
  const P = Math.max(2, Math.round(SR / hz(m))), buf = new Float32Array(P); let y = 0;
  for (let i = 0; i < P; i++) { y += soft * ((rnd() * 2 - 1) - y); buf[i] = y * 2; }
  const i0 = Math.round(t0 * SR), n = Math.round(len * SR); let p = 0, prev = 0;
  for (let i = 0; i < n; i++) { const v = buf[p]; buf[p] = decay * 0.5 * (v + buf[(p + 1) % P]); p = (p + 1) % P;
    add(i0 + i, (v + prev) * 0.5 * vel * Math.min(1, (n - i) / (0.05 * SR)), pan); prev = v; }
}
function partials(t0, m, vel, pan, len, P, attack = 0.004) {                  // suma de parciales con caída: campana, piano, marimba, synth
  const f = hz(m), i0 = Math.round(t0 * SR), n = Math.round(len * SR);
  for (let i = 0; i < n; i++) { const t = i / SR; let s = 0;
    for (const [r, a, d] of P) s += a * Math.sin(2 * Math.PI * f * r * t) * Math.exp(-t / d);
    add(i0 + i, s * vel * Math.min(1, t / attack, (len - t) / 0.08), pan); }
}
const NOTE = {
  lute: (t, m, v, p, l) => ks(t, m, v, p, l),
  harp: (t, m, v, p, l) => ks(t, m, v * 0.9, p, l, 0.997, 0.6),
  piano: (t, m, v, p, l) => partials(t, m, v * 0.7, p, l, [[1, 1, 1.4], [2, 0.45, 0.8], [3, 0.2, 0.5], [4, 0.1, 0.35], [5, 0.05, 0.25]]),
  bell: (t, m, v, p, l) => partials(t, m + 12, v * 0.5, p, l * 1.5, [[1, 1, 1.6], [2.76, 0.35, 0.7], [5.4, 0.12, 0.3]], 0.01),
  marimba: (t, m, v, p, l) => partials(t, m + 12, v * 0.7, p, Math.min(l, 1.2), [[1, 1, 0.45], [4, 0.25, 0.08], [10, 0.05, 0.02]]),
  synth: (t, m, v, p, l) => partials(t, m, v * 0.45, p, Math.min(l, 1.0), [1, 2, 3, 4, 5, 6, 7].map(k => [k, 1 / k, 0.5 / k])),
  sub: (t, m, v, p, l) => partials(t, m - 12, v * 0.9, 0, l, [[1, 1, 3], [2, 0.15, 1]], 0.05),
};
function LEAD(type, t0, m, dur, vel = 0.16) {                                  // voz sostenida: flauta, caña, seno, suave
  const f = hz(m), i0 = Math.round(t0 * SR), n = Math.round(dur * SR); let ph = 0, air = 0;
  const H = { recorder: [1, 0.18, 0.06], ney: [1, 0.3, 0.1, 0.05], sine: [1, 0.05], soft: [1, 0, 0.2, 0, 0.08], piano: null }[type];
  if (!H) return NOTE.piano(t0, m, vel * 2.2, 0.15, dur * 1.6);
  const breath = type === 'ney' ? 0.35 : type === 'recorder' ? 0.15 : 0;
  for (let i = 0; i < n; i++) { const t = i / SR, env = Math.min(1, t / 0.08, (dur - t) / 0.15);
    ph += 2 * Math.PI * f * (1 + 0.004 * Math.sin(2 * Math.PI * 5.2 * t) * Math.min(1, t / 0.4)) / SR; air += 0.05 * ((rnd() * 2 - 1) - air);
    let s = air * breath; H.forEach((a, k) => { s += a * Math.sin(ph * (k + 1)); }); add(i0 + i, s * env * vel, 0.1); }
}
function PAD(type, t0, t1, notes, vel) {                                       // colchón sostenido con fundidos
  const H = { drone: [1, 0.3, 0.12], warm: [1, 0.08], strings: [1, 0.5, 0.33, 0.25, 0.2, 0.16], dark: [1, 0.4, 0.15] }[type];
  const det = type === 'drone' ? [0] : [-0.004, 0, 0.0045];
  for (const m of notes) for (const d of det) { const f = hz(m) * (1 + d); let ph = 0;
    for (let i = Math.max(0, Math.round(t0 * SR)); i < Math.min(N, Math.round(t1 * SR)); i++) { const t = i / SR;
      const env = Math.min(1, (t - t0) / 1.2, (t1 - t) / 1.2) * vel / det.length * (1 + 0.08 * Math.sin(t * 0.9 + m)); ph += 2 * Math.PI * f / SR;
      let s = 0; H.forEach((a, k) => { s += a * Math.sin(ph * (k + 1)); }); add(i, s * env, d * 60); } }
}
function drum(t0, vel = 0.5) {                                                 // tambor grave (tom) en los tiempos fuertes
  const i0 = Math.round(t0 * SR); let ph = 0, y = 0;
  for (let i = 0; i < 0.5 * SR; i++) { const t = i / SR; ph += 2 * Math.PI * (55 + 45 * Math.exp(-t / 0.05)) / SR; y += 0.1 * ((rnd() * 2 - 1) - y);
    add(i0 + i, (Math.sin(ph) + y * 0.6 * Math.exp(-t / 0.02)) * Math.exp(-t / 0.22) * vel, 0); }
}

// ---------------- secciones en el tiempo ----------------
const startOf = id => { if (!id) return 0; const s = shots?.shots.find(x => x.id.startsWith(id)); if (!s) throw new Error(`music.sections: no hay plano "${id}"`); return s.from / shots.fps; };
const secs = cfg.sections.map((s, i) => ({ ...s, t0: i === 0 ? 0 : Math.max(0, startOf(s.from) - 0.3) }))
  .map((s, i, a) => ({ ...s, t1: a[i + 1]?.t0 ?? DUR }));
const chordNotes = ([off, q]) => { const r = ROOT + off; return [r, r + 7, r + 12, r + (q === 'm' ? 15 : 16), r + 19]; };
const ARP = { eighths: [0, 2, 3, 4, 3, 2, 1, 2], quarters: [2, 3, 4, 3] };
const melodyPool = q => q === 'm' ? [0, 3, 5, 7, 10, 12] : [0, 2, 4, 7, 9, 12];

for (const sec of secs) {
  const mood = MOODS[sec.mood] ?? (() => { throw new Error(`mood "${sec.mood}" no existe: ${Object.keys(MOODS).join(', ')}`); })();
  const padNotes = [ROOT - 12, ROOT - 5];
  PAD(theme.pad, sec.t0 - 0.6, sec.t1 + 0.8, sec.mood === 'dark' || sec.mood === 'tense' ? [...padNotes, ROOT] : padNotes, 0.05 * (mood.pad ?? 1));
  let mel = ROOT + 24 + (mood.prog[0][1] === 'm' ? 3 : 4);
  for (let bar = 0, t = sec.t0; t < sec.t1 - 0.2; bar++, t += BAR) {
    const last = t + BAR >= DUR - 0.01;                                        // el último compás del vídeo cae en la tónica (bucle o final cerrado)
    const ch = last ? [0, mood.prog[0][1]] : mood.prog[bar % mood.prog.length], cn = chordNotes(ch);
    const inSec = tt => tt < sec.t1 - 0.05 && tt < DUR;
    NOTE[theme.bass](t, cn[0], 0.42, -0.2, BAR * 0.9);
    if (mood.arp === 'eighths' || mood.arp === 'quarters') {
      const pat = ARP[mood.arp], step = BAR / pat.length;
      pat.forEach((k, j) => { const tt = t + j * step; if (inSec(tt)) NOTE[theme.arp](tt, cn[k], j % 4 === 0 ? 0.34 : 0.26, 0.25, 1.6); });
    } else if (mood.arp === 'halves') {
      [[2, 2], [3, 3]].forEach(([b, k]) => { const tt = t + b * BEAT; if (inSec(tt)) NOTE[theme.arp](tt, cn[k], 0.2, 0.3, 2.2); });
    } else if (mood.arp === 'pulse') {
      for (let j = 0; j < 8; j++) { const tt = t + j * BEAT / 2; if (inSec(tt)) NOTE[theme.arp](tt, cn[2], j % 2 ? 0.16 : 0.26, 0.2, 0.5); }
    }
    if ((mood.drums || theme.drums) && sec.mood !== 'calm') [0, 2].forEach(b => inSec(t + b * BEAT) && drum(t + b * BEAT, b ? 0.3 : 0.45));
    if (mood.melody && theme.lead && bar % 2 === 1) {                           // frase de flauta/voz cada dos compases, por grados
      const pool = melodyPool(ch[1]).map(x => ROOT + 24 + ch[0] + x);
      for (let q = 0; q < 4; q++) { const tt = t + q * BEAT, d = q === 3 ? 1.8 : 0.95;
        const target = mel + (rnd() < 0.5 ? -2 : 2); mel = pool.reduce((best, x) => Math.abs(x - target) < Math.abs(best - target) ? x : best, pool[0]);
        if (inSec(tt + d * BEAT * 0.5)) LEAD(theme.lead, tt, mel, d * BEAT); }
    }
  }
}

// ---------------- mezcla: paso bajo cálido, reverb corta, nivel igualado ----------------
for (const ch of [L, R]) for (let pass = 0; pass < 3; pass++) { let y = 0; const k = 1 - Math.exp(-2 * Math.PI * theme.lp / SR); for (let i = 0; i < N; i++) { y += k * (ch[i] - y); ch[i] = y; } }
for (const [d, g] of [[0.031, 0.22], [0.047, 0.18], [0.071, 0.14], [0.113, 0.1], [0.167, 0.07]]) {
  const o = Math.round(d * SR); for (let i = N - 1; i >= o; i--) { L[i] += R[i - o] * g; R[i] += L[i - o] * g * 0.9; } }
const fade = Math.round(0.03 * SR); for (let i = 0; i < fade; i++) { const k = i / fade; L[i] *= k; R[i] *= k; L[N - 1 - i] *= k; R[N - 1 - i] *= k; }
// final cerrado (script.fadeOut > 0): la música se apaga sobre la tónica en vez de cortar
if (script.fadeOut) { const n = Math.min(N, Math.round(Math.max(script.fadeOut, 1.5) * SR)); for (let i = 0; i < n; i++) { const k = (i / n) ** 1.5; L[N - 1 - i] *= k; R[N - 1 - i] *= k; } }
// mismo nivel medio para todos los temas (-15.8 dB RMS: la música de black-death-never, aprobada a volume 0.13),
// así la intensidad bajo la voz es la misma sea cual sea el tema; el pico nunca pasa de -1 dBFS
let peak = 1e-9, sum = 0; for (let i = 0; i < N; i++) { peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); sum += L[i] * L[i] + R[i] * R[i]; }
const RMS_TARGET = 10 ** (-15.8 / 20), rms = Math.sqrt(sum / (2 * N)) || 1e-9;
const g = Math.min(RMS_TARGET / rms, 0.89 / peak), b = Buffer.alloc(44 + N * 4);
b.write('RIFF', 0); b.writeUInt32LE(36 + N * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { b.writeInt16LE(Math.round(L[i] * g * 32767), 44 + i * 4); b.writeInt16LE(Math.round(R[i] * g * 32767), 46 + i * 4); }

if (outIdx > 0) { writeFileSync(process.argv[outIdx + 1], b); }
else {
  mkdirSync(path('sfx'), { recursive: true }); writeFileSync(path('sfx/music.wav'), b);
  const file = `${dir}/sfx/music.wav`;
  script.sounds = [{ t: 0, file, volume: cfg.volume }, ...script.sounds.filter(s => !s.file.endsWith('/music.wav'))];
  writeFileSync(path('script.json'), JSON.stringify(script, null, 1) + '\n');
}
console.log(`music ${cfg.theme} · ${DUR}s · ` + secs.map(s => `${s.mood} ${s.t0.toFixed(1)}→${s.t1.toFixed(1)}`).join(' · ') + ` · volume ${cfg.volume}`);
