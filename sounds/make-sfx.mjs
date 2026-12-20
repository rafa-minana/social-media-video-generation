// Usage: node sounds/make-sfx.mjs [nombre…]
// Efectos sintetizados por código (deterministas, sin descargas ni licencias) para las onomatopeyas de los guiones:
// splash (agua), splat (algo blando que cae), bell (campana), thud (golpe sordo), gasp (alguien coge aire de golpe).
// Escribe sounds/<nombre>.wav a 48 kHz, estéreo, 16 bits, como el resto de sounds/. Sin nombres, los hace todos.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SR = 48000, TAU = Math.PI * 2;
let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
// filtro de dos polos (RBJ): 'lp' paso bajo, 'bp' paso banda; devuelve una función por muestra
function biquad(type, f, q = 0.7) {
  const w = TAU * f / SR, a = Math.sin(w) / (2 * q), c = Math.cos(w);
  const [b0, b1, b2] = type === 'lp' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : [a, 0, -a];
  const [a0, a1, a2] = [1 + a, -2 * c, 1 - a];
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return x => { const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}
const env = (t, att, dec) => (t < att ? t / att : Math.exp(-(t - att) / dec));

const SFX = {
  // campana: parciales inarmónicos de campana de bronce, cada uno con su caída
  bell(n) {
    const f = 620, parts = [[0.5, 0.35, 2.4], [1, 1, 1.9], [1.19, 0.5, 1.5], [1.56, 0.35, 1.1], [2, 0.45, 0.9], [2.74, 0.25, 0.6], [3.76, 0.15, 0.4]];
    return n.map((_, i) => { const t = i / SR; return parts.reduce((s, [r, g, d]) => s + g * Math.sin(TAU * f * r * t) * env(t, 0.002, d), 0) * 0.32; });
  },
  // golpe sordo: seno grave que baja de tono + chasquido corto filtrado
  thud(n) {
    const lp = biquad('lp', 900); let ph = 0;
    return n.map((_, i) => { const t = i / SR, fr = 40 + 70 * Math.exp(-t / 0.05); ph += TAU * fr / SR;
      return Math.sin(ph) * env(t, 0.002, 0.16) * 0.9 + lp(rnd()) * env(t, 0.001, 0.02) * 0.6; });
  },
  // algo blando y húmedo que cae: ruido grave muy corto + dos burbujas que suben de tono
  splat(n) {
    const lp = biquad('lp', 1300), bubbles = [[0.03, 380], [0.07, 520]];
    return n.map((_, i) => { const t = i / SR;
      let s = lp(rnd()) * env(t, 0.003, 0.05) * 1.1;
      for (const [t0, f] of bubbles) if (t > t0) { const u = t - t0; s += Math.sin(TAU * f * (1 + 4 * u) * u) * env(u, 0.002, 0.03) * 0.35; }
      return s * 0.8; });
  },
  // salpicón: golpe de agua (ruido en banda) + lluvia de gotas cortas que suben de tono
  splash(n) {
    const bp = biquad('bp', 1400, 0.6), lp = biquad('lp', 500);
    const drops = Array.from({ length: 26 }, () => [0.06 + (rnd() + 1) * 0.4, 700 + (rnd() + 1) * 900, 0.25 + (rnd() + 1) * 0.2]);
    return n.map((_, i) => { const t = i / SR, w = rnd();
      let s = bp(w) * env(t, 0.006, 0.28) * 1.4 + lp(w) * env(t, 0.004, 0.12) * 1.2;
      for (const [t0, f, g] of drops) if (t > t0 && t < t0 + 0.08) { const u = t - t0; s += Math.sin(TAU * f * (1 + 6 * u) * u) * env(u, 0.001, 0.012) * g; }
      return s * 0.7; });
  },
  // coger aire de golpe: soplo filtrado por dos formantes de vocal abierta que sube y se corta
  gasp(n) {
    const f1 = biquad('bp', 750, 4), f2 = biquad('bp', 1250, 5), f3 = biquad('bp', 2600, 3);
    const dur = n.length / SR;
    return n.map((_, i) => { const t = i / SR, w = rnd();
      const e = t < 0.22 ? (t / 0.22) ** 1.6 : Math.max(0, 1 - (t - 0.22) / 0.08);
      return (f1(w) * 1.0 + f2(w) * 0.8 + f3(w) * 0.35) * e * 2.2 * (t < dur ? 1 : 0); });
  },
};
const LEN = { bell: 3.0, thud: 0.6, splat: 0.4, splash: 1.3, gasp: 0.4 };

for (const name of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SFX)) {
  if (!SFX[name]) throw new Error(`no existe "${name}": ${Object.keys(SFX).join(', ')}`);
  seed = [...name].reduce((a, c) => a + c.charCodeAt(0) * 31, 7);
  const N = Math.round(LEN[name] * SR), x = SFX[name](new Array(N).fill(0));
  const fade = Math.round(0.01 * SR); for (let i = 0; i < fade; i++) x[N - 1 - i] *= i / fade;
  const peak = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1, g = 0.89 / peak;          // pico a -1 dBFS, como el resto
  const b = Buffer.alloc(44 + N * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + N * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) { const v = Math.round(x[i] * g * 32767); b.writeInt16LE(v, 44 + i * 4); b.writeInt16LE(v, 46 + i * 4); }
  writeFileSync(join(import.meta.dirname, `${name}.wav`), b);
  console.log(`sounds/${name}.wav · ${LEN[name]} s`);
}
