// Ayudante de la skill youtube-ficha. Desde la raíz del repo:
//   node .claude/skills/youtube-ficha/youtube.mjs suggest "history of coffee" "coffee facts"   sugerencias del buscador de YouTube
//   node .claude/skills/youtube-ficha/youtube.mjs files videos/<nombre> [--at 0]               out/<nombre>-youtube/: portada.jpg + subtitulos.srt
//   node .claude/skills/youtube-ficha/youtube.mjs check videos/<nombre>                        comprueba YOUTUBE.md contra los límites
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { basename, join } from 'node:path';

const [cmd, ...args] = process.argv.slice(2);

async function suggest(queries) {
  for (const q of queries) {
    const r = await fetch('https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&hl=en&gl=US&q=' + encodeURIComponent(q));
    if (!r.ok) { console.log(`${q}: error ${r.status}`); continue; }
    const list = JSON.parse(new TextDecoder('latin1').decode(await r.arrayBuffer()))[1];
    console.log(`${q} → ${list.length ? list.join(' | ') : '(sin sugerencias: casi nadie lo busca así)'}`);
  }
}

const stamp = s => {
  const ms = Math.round(s * 1000), p = (n, l = 2) => String(n).padStart(l, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

function files(dir) {
  const name = basename(dir), mp4 = `out/${name}.mp4`, out = `out/${name}-youtube`;
  if (!existsSync(mp4)) throw new Error(`Falta ${mp4}: renderiza antes el vídeo final`);
  mkdirSync(out, { recursive: true });
  const at = args.includes('--at') ? args[args.indexOf('--at') + 1] : '0';
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', at, '-i', mp4, '-frames:v', '1', '-q:v', '2', `${out}/portada.jpg`]);
  // Los grupos de pantalla son muy cortos: aquí se juntan en frases de hasta 84 caracteres (dos líneas) o hasta la coma si no caben.
  const { fps, groups } = JSON.parse(readFileSync(join(dir, 'captions.json'), 'utf8')), cues = [];
  const join2 = (a, b) => a + (a.endsWith('—') ? '' : ' ') + b, sentences = [[]];
  for (const g of groups) {
    const text = g.words.map(w => w.text).reduce(join2);
    sentences.at(-1).push({ from: g.from, to: g.to, text });
    if (/[.?!]$/.test(text) && !text.endsWith('...')) sentences.push([]);
  }
  const merge = l => ({ from: l[0].from, to: l.at(-1).to, text: l.map(x => x.text).reduce(join2) });
  const split = l => {
    if (l.length < 2 || merge(l).text.length <= 84) return [merge(l)];
    // corta cerca de la mitad, mejor detrás de una coma o una raya
    const total = merge(l).text.length;
    let best = 1, cost = Infinity;
    for (let k = 1; k < l.length; k++) {
      const a = merge(l.slice(0, k)).text, c = Math.abs(a.length - total / 2) - (/[,—…;:]$/.test(a) || a.endsWith('...') ? total / 4 : 0);
      if (c < cost) { cost = c; best = k; }
    }
    return [...split(l.slice(0, best)), ...split(l.slice(best))];
  };
  for (const l of sentences) if (l.length) cues.push(...split(l));
  writeFileSync(`${out}/subtitulos.srt`, cues.map((c, i) => `${i + 1}\n${stamp(c.from / fps)} --> ${stamp(c.to / fps)}\n${c.text}\n`).join('\n'));
  console.log(`${out}/portada.jpg (segundo ${at})\n${out}/subtitulos.srt (${cues.length} frases)`);
}

function check(dir) {
  const md = readFileSync(join(dir, 'YOUTUBE.md'), 'utf8').replace(/\r/g, ''), bad = [];
  const block = h => {
    const part = md.split(/^## /m).find(s => s.startsWith(h + '\n')), m = part?.match(/```text\n([\s\S]*?)\n```/);
    if (!m) bad.push(`falta el bloque de "## ${h}"`);
    return m?.[1] ?? '';
  };
  const title = block('Título'), desc = block('Descripción'), raw = block('Palabras clave'), comment = block('Comentario fijado');
  const tags = raw.split(',').map(s => s.trim()).filter(Boolean), hash = desc.match(/#[\p{L}\p{N}_]+/gu) ?? [];
  // YouTube cuenta las comas y entrecomilla las etiquetas con espacios
  const tagLen = tags.reduce((n, t) => n + t.length + (t.includes(' ') ? 2 : 0), 0) + Math.max(0, tags.length - 1);
  const rule = (ok, msg) => { if (!ok) bad.push(msg); };
  rule([...title].length <= 60, `título de ${[...title].length} caracteres: máximo de la casa 60 (YouTube 100)`);
  rule(desc.length <= 5000, `descripción de ${desc.length} caracteres: máximo 5000`);
  rule(!/[<>]/.test(title + desc + raw), 'YouTube no admite < ni >');
  rule(tagLen <= 500, `palabras clave: ${tagLen} caracteres, máximo 500`);
  rule(tags.length >= 8 && tags.length <= 15, `${tags.length} palabras clave: entre 8 y 15`);
  rule(new Set(tags.map(t => t.toLowerCase())).size === tags.length, 'hay palabras clave repetidas');
  rule(hash.length === 3, `${hash.length} hashtags en la descripción: tienen que ser 3`);
  rule(!/https?:\/\//.test(desc), 'la descripción lleva enlaces: en Shorts no se pueden pulsar');
  rule(comment.length > 0 && comment.length <= 150, `comentario fijado de ${comment.length} caracteres: máximo de la casa 150`);
  for (const f of ['miniatura.jpg', 'portada.jpg', 'subtitulos.srt']) rule(existsSync(`out/${basename(dir)}-youtube/${f}`), `falta out/${basename(dir)}-youtube/${f}`);
  console.log(`título ${[...title].length}/60 · descripción ${desc.length}/5000 · ${tags.length} palabras clave (${tagLen}/500) · ${hash.length} hashtags`);
  if (bad.length) { console.log('CORREGIR:\n- ' + bad.join('\n- ')); process.exitCode = 1; } else console.log('ficha correcta');
}

if (cmd === 'suggest' && args.length) await suggest(args);
else if (cmd === 'files' && args[0]) files(args[0]);
else if (cmd === 'check' && args[0]) check(args[0]);
else { console.log('uso: youtube.mjs suggest "<búsqueda>"… | files videos/<nombre> [--at s] | check videos/<nombre>'); process.exitCode = 1; }
