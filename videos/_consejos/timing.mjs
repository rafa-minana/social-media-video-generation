// Monta shots.json, captions.json, script.json y STORYBOARD.md de un consejo absurdo a partir de la voz real.
// S = [[id, sección, voz, revela, acción, encuadre, bug]]; FIX = [[palabra, segundo, nº]]; fx = ({ sfx, T }) => sonidos
import fs from 'fs';
export function buildTiming({ slug, title, hilo, SECS, S, CAMS, ZX, DUR0, EMW, FIX = [], fx }) {
const dir = new URL('../' + slug + '/', import.meta.url);
S.forEach(x => { x[7] ??= 'corte duro'; });
const norm = s => s.replace(/["“”]/g, '').replace(/\s+/g, ' ').trim();
const voz = norm(fs.readFileSync(new URL('VOZ.txt', dir), 'utf8'));
if (norm(S.map(s => s[2]).join(' ')) !== voz) throw new Error('la voz de los planos no coincide con VOZ.txt');
const has = f => fs.existsSync(new URL(f, dir));
const FPS = 30, fr = t => Math.round(t * FPS), key = x => x.toLowerCase().replace(/[^a-z0-9]/g, '');
const words = fs.readFileSync(new URL('VOZ.txt', dir), 'utf8').split(/\s+/).filter(Boolean).map(text => ({ text }));
const real = has('vo/whisper.json');
let DUR;
if (real) { // ancla cada palabra a whisper; las que no casan se reparten entre las vecinas
  const j = JSON.parse(fs.readFileSync(new URL('vo/whisper.json', dir), 'utf8')).transcription.map(x => ({ k: key(x.text), s: x.offsets.from / 1000, e: x.offsets.to / 1000 })).filter(x => x.k);
  DUR = DUR0;
  let c = 0, n = 0; words.forEach(w => { for (let q = c; q < Math.min(c + 5, j.length); q++) if (j[q].k === key(w.text)) { w.s = j[q].s; c = q + 1; n++; break; } });
  for (let i = 0; i < words.length; i++) if (words[i].s === undefined) { let e = i; while (e < words.length && words[e].s === undefined) e++; const a = i ? words[i - 1].s : 0, b = e < words.length ? words[e].s : DUR; const m = e - i + (i ? 1 : 0); for (let q = i; q < e; q++) words[q].s = a + (b - a) * (q - i + (i ? 1 : 0)) / m; i = e; }
  console.log('palabras ancladas a la voz:', n + '/' + words.length);
  if (n < words.length * 0.85) throw new Error('demasiadas palabras sin anclar: revisa la voz o el texto');
} else { DUR = Math.ceil(words.length / 2.9); words.forEach((w, i) => { w.s = i * DUR / words.length; }); }
words[0].s = 0; for (const [x, q, n = 0] of FIX) { const w = words.filter(w => w.text === x)[n]; if (!w) throw new Error('sin palabra ' + x); w.s = q; }
 words.forEach((w, i) => { if (i && w.s < words[i - 1].s) throw new Error('tiempo hacia atrás en ' + w.text); });

// planos
let wi = 0; const starts = S.map(x => { const i = wi; wi += x[2].split(/\s+/).length; return i; });
const shots = S.map((x, i) => {
  const pid = 'P' + String(i + 1).padStart(2, '0'), [zone, mood, p0, l0, p1, l1, ease] = CAMS[pid], o = v => [v[0] + ZX[zone], v[1], v[2]];
  return { id: pid + '-' + x[0], zone, mood, from: fr(words[starts[i]].s), to: i + 1 < S.length ? fr(words[starts[i + 1]].s) : fr(DUR), cut: 'hard', reveals: x[3], action: x[4],
    camera: { from: { pos: o(p0), look: o(l0) }, pos: o(p1), look: o(l1), ease: ease ?? 'out' }, focus: { what: x[3], x: 0.5, y: 0.48 }, stepFps: 30 };
});
shots.forEach(q => { if (q.to <= q.from) throw new Error('plano vacío ' + q.id); });
fs.writeFileSync(new URL('shots.json', dir), JSON.stringify({ fps: FPS, shots }, null, 1));
// subtítulos: 1–4 palabras, corta en puntuación y en cada plano
const EM = new Set(EMW.split(' '));
const cutAt = new Set(starts), weak = new Set(['the', 'a', 'an', 'of', 'to', 'in', 'and', 'for', 'with', 'is', 'one']);
const groups = []; let g = [];
words.forEach((w, i) => { g.push(i); const t = g.map(k => words[k].text).join(' '), nx = words[i + 1];
  if (!nx || cutAt.has(i + 1) || (g.length === 3 && key(w.text) === 'up') || /[.,:?!]["”]?$/.test(w.text) || ((g.length >= 4 || (t + ' ' + nx.text).length > 22) && !weak.has(key(w.text)) && !(/[.,:?!]["”]?$/.test(nx.text) && (t + ' ' + nx.text).length <= 25))) { groups.push(g); g = []; } });
for (let i = groups.length - 1; i > 0; i--) { const a = groups[i - 1], b = groups[i], T = g => g.map(k => words[k].text).join(' '); if (b.length === 1 && !cutAt.has(b[0]) && !/[.,:?!]["”]?$/.test(T(a)) && (T(a) + ' ' + T(b)).length <= 24) { a.push(...b); groups.splice(i, 1); } }   // nada de palabras sueltas
const caps = groups.map((q, gi) => { const from = fr(words[q[0]].s), to = groups[gi + 1] ? fr(words[groups[gi + 1][0]].s) : fr(DUR); let em = false;
  return { from, to, words: q.map((k, n) => { const e = !em && EM.has(key(words[k].text)); em ||= e; return { text: words[k].text, from: fr(words[k].s), to: n + 1 < q.length ? fr(words[q[n + 1]].s) : to, ...(e ? { em: true } : {}) }; }) }; });
fs.writeFileSync(new URL('captions.json', dir), JSON.stringify({ fps: FPS, groups: caps }, null, 1));
const V = 'videos/' + slug + '/', V0 = 'videos/_consejos/sfx/';
const T = id => shots.find(q => q.id.startsWith(id)).from / FPS, W = (x, n = 0) => words.filter(w => key(w.text) === x)[n].s;
const sfx = (t, n, volume) => { const file = n.startsWith('@') ? 'sounds/' + n.slice(1) + '.wav' : V0 + n + '.wav'; if (!fs.existsSync(new URL('../../' + file, import.meta.url))) throw new Error('sin sonido ' + n); return { t: +Math.max(0, t).toFixed(3), file, volume }; };
const SFX = fx({ sfx, T, W }).flat().filter(x => x.t < DUR);
const sounds = [...(has('sfx/music.wav') ? [{ t: 0, file: V + 'sfx/music.wav', volume: 0.13 }] : []), ...(has('vo/voz.mp3') ? [{ t: 0, file: V + 'vo/voz.mp3', volume: 1, vo: true }] : []), ...(SFX)];
fs.writeFileSync(new URL('script.json', dir), JSON.stringify({ style: 'clay', title, duration: DUR, fov: 60, fadeOut: 0, voice: { name: 'ElevenLabs', rate: 0, lead: 0, tail: 0 }, camera: { pos: shots[0].camera.from.pos, look: shots[0].camera.from.look }, counter: { label: '', keys: [{ t: 0, value: 0, show: false }, { t: DUR, value: 0, show: false }] }, sounds }, null, 1));
// STORYBOARD.md
const ts = q => '0:' + (q / FPS).toFixed(1).padStart(4, '0'), secs = SECS;
let md = '# ' + title + ': storyboard\n\nEstilo **clay**. ' + S.length + ' planos, ' + DUR.toFixed(1) + ' s. ' + (real ? 'Tiempos de la voz final.' : '**Tiempos estimados** por palabras: se clavan a la voz real cuando llegue.') + ' ' + hilo + '\n', last = 0;
S.forEach((x, i) => { if (x[1] !== last) md += '\n## ' + (last = x[1]) + ' · ' + secs[last] + '\n'; const q = shots[i];
  md += '\n### ' + q.id + ' · ' + ts(q.from) + '–' + ts(q.to) + ' · corte duro\n- revela: ' + x[3] + '\n- acción: ' + x[4] + '\n- cámara: ' + x[5] + '\n- voz: ' + norm(x[2]) + '\n' + (x[6] ? '- Bug: ' + x[6] + '\n' : '') + '- pasa al siguiente por: ' + x[7] + '\n'; });
fs.writeFileSync(new URL('director/STORYBOARD.md', dir), md);
const L = shots.map(q => (q.to - q.from) / FPS);
console.log(S.length, 'planos ·', DUR, 's · media', (DUR / S.length).toFixed(2), 's · máx', Math.max(...L).toFixed(2), 's · mín', Math.min(...L).toFixed(2), 's ·', caps.length, 'grupos');
shots.forEach((q, i) => { if (L[i] > 2) console.log('  > 2 s:', q.id, L[i].toFixed(2)); });
console.log(caps.map(c => c.words.map(w => w.text).join(' ')).join(' | '));
}
