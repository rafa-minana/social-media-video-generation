// Usage: node vo.js videos/<name>
// Scratch voiceover with macOS `say`: one clip per caption, then captions are re-timed back to back
// (clip + pause), and every sound / counter key / shot moves with the caption it sat in.
// Captions come from captions.json (groups of words, in frames) when it exists, else from script.json captions.
// shortcut: macOS system voice, swap clips in videos/<name>/vo/ for a real recording or TTS when the script is final.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const root = resolve(import.meta.dirname);
const dir = process.argv[2]?.replace(/\/$/, '');
if (!dir) throw new Error('usage: node vo.js videos/<name>');
const path = f => join(root, dir, f);
const readOptional = f => existsSync(path(f)) ? JSON.parse(readFileSync(path(f), 'utf8')) : null;
const script = JSON.parse(readFileSync(path('script.json'), 'utf8'));
const capsJson = readOptional('captions.json'), shotsJson = readOptional('shots.json');
const { name: voice = 'Daniel', rate = 165, volume = 1, lead = 0.3, tail = 0.5 } = script.voice ?? {};
const fps = capsJson?.fps;

// one unit per caption, in seconds, whichever file the captions live in
const units = capsJson
  ? capsJson.groups.map(g => ({ g, start: g.from / fps, end: g.to / fps, text: g.words.map(w => w.text).join(' '), pause: g.pause }))
  : script.captions.map(c => ({ c, start: c.start, end: c.end, text: c.vo ?? c.text, pause: c.pause }));
const old = units.map(u => ({ start: u.start, end: u.end }));

rmSync(path('vo'), { recursive: true, force: true });
mkdirSync(path('vo'));
let t = lead;
const voSounds = units.map((u, i) => {
  const rel = join(dir, 'vo', `${String(i).padStart(2, '0')}.wav`);
  execFileSync('say', ['-v', voice, '-r', String(rate), '--file-format=WAVE', '--data-format=LEI16@48000', '-o', join(root, rel), u.text]);
  u.dur = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', join(root, rel)]));
  u.start = +t.toFixed(3);
  u.end = t = +(t + u.dur + (u.pause ?? 0.15)).toFixed(3);
  return { t: u.start, file: rel, volume, vo: true };
});
script.duration = Math.max(60, Math.ceil(t + tail));

// write the new times back
for (const u of units) {
  if (u.c) { u.c.start = u.start; u.c.end = u.end; continue; }
  const f = x => Math.round(x * fps);
  u.g.from = f(u.start); u.g.to = f(u.end);
  // shortcut: word times split the clip by character count; use a forced aligner (whisper) on the final voice for exact words
  const total = u.g.words.reduce((n, w) => n + w.text.length + 1, 0);
  let acc = 0;
  for (const w of u.g.words) {
    w.from = f(u.start + u.dur * acc / total);
    acc += w.text.length + 1;
    w.to = f(u.start + u.dur * acc / total);
  }
}

// keep a timestamp at the same offset inside the caption it belonged to (clamped to the new caption)
const remap = x => {
  const i = old.findLastIndex(o => o.start <= x);
  if (i < 0) return x;
  return +Math.min(units[i].start + (x - old[i].start), units[i].end - 0.01).toFixed(3);
};
script.sounds = [...script.sounds.filter(s => !s.vo).map(s => ({ ...s, t: remap(s.t) })), ...voSounds].sort((a, b) => a.t - b.t);
script.counter.keys.forEach(k => { k.t = remap(k.t); });
if (shotsJson) {
  const sf = shotsJson.fps, shots = shotsJson.shots;
  shots.forEach(s => { s.from = Math.round(remap(s.from / sf) * sf); });
  shots.forEach((s, i) => { s.to = shots[i + 1]?.from ?? Math.round(script.duration * sf); }); // stay back to back
}

// one caption / sound / key / shot per line keeps the json files easy to read and diff
const isList = v => Array.isArray(v) && v.some(x => x && typeof x === 'object' && !Array.isArray(x));
const hasList = v => isList(v) || (v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).some(hasList));
const pretty = (v, ind = '') =>
  isList(v) ? `[\n${v.map(x => `${ind}  ${JSON.stringify(x)}`).join(',\n')}\n${ind}]`
  : hasList(v) ? `{\n${Object.entries(v).map(([k, x]) => `${ind}  ${JSON.stringify(k)}: ${pretty(x, ind + '  ')}`).join(',\n')}\n${ind}}`
  : JSON.stringify(v);
const write = (f, data) => {
  const json = pretty(data);
  if (JSON.stringify(JSON.parse(json)) !== JSON.stringify(data)) throw new Error('formatter changed the data'); // self-check
  writeFileSync(path(f), json + '\n');
};
write('script.json', script);
if (capsJson) write('captions.json', capsJson);
if (shotsJson) write('shots.json', shotsJson);
console.log(`voiced ${units.length} captions, narration ends at ${t.toFixed(2)}s, duration ${script.duration}s`);
