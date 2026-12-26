// Revisión plano a plano: un fotograma de CADA plano, en hojas de 6×3 para mirarlas una a una.
//   node .claude/skills/short-film-director/review.mjs videos/<nombre>                  # desde scene.js (antes del render completo)
//   node .claude/skills/short-film-director/review.mjs videos/<nombre> --video          # desde out/<nombre>.mp4 (después)
//   node .claude/skills/short-film-director/review.mjs videos/<nombre> --only P41,P42   # solo esos planos (para comprobar arreglos)
//   node .claude/skills/short-film-director/review.mjs videos/<nombre> --at 0.15,0.85   # varios momentos por plano (fracción del plano)
// Escribe out/<nombre>/review/hoja-N.png y out/<nombre>/review/indice.txt (qué plano es cada casilla, por fila y columna).
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, basename } from 'node:path';

const dir = process.argv[2];
if (!dir) { console.log('uso: node review.mjs videos/<nombre> [--video] [--only P01,P02] [--at 0.5]'); process.exit(1); }
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const name = basename(dir), out = join('out', name, 'review'), cells = join(out, 'cells');
const { fps = 30, shots } = JSON.parse(readFileSync(join(dir, 'shots.json'), 'utf8'));
const only = arg('--only')?.split(',').map(s => s.trim().toUpperCase());
const fracs = (arg('--at') ?? '0.5').split(',').map(Number);
const list = shots.filter(s => !only || only.includes(s.id.split('-')[0].toUpperCase()));
const items = list.flatMap(s => fracs.map(f => ({ id: s.id, t: +((s.from + (s.to - s.from) * f) / fps).toFixed(2) })));
// dos planos no pueden compartir segundo redondeado a centésimas en render.js: se separan un fotograma
for (let i = 1; i < items.length; i++) if (items[i].t <= items[i - 1].t) items[i].t = +(items[i - 1].t + 1 / fps).toFixed(2);

rmSync(out, { recursive: true, force: true }); mkdirSync(cells, { recursive: true });
if (process.argv.includes('--video')) {
  const mp4 = join('out', name + '.mp4'); if (!existsSync(mp4)) { console.log('falta ' + mp4); process.exit(1); }
  items.forEach((it, i) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(it.t), '-i', mp4, '-frames:v', '1', '-vf', 'scale=270:480', join(cells, `${String(i).padStart(3, '0')}.png`)]));
} else {
  const stills = join('out', name, 'stills'); rmSync(stills, { recursive: true, force: true });
  execFileSync('node', ['render.js', dir, '--at', items.map(i => i.t).join(',')], { stdio: ['ignore', 'ignore', 'inherit'] });
  items.forEach((it, i) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', join(stills, `${it.t.toFixed(2)}.png`), '-vf', 'scale=270:480', join(cells, `${String(i).padStart(3, '0')}.png`)]));
}
const PER = 18, COLS = 6, idx = [];
for (let h = 0; h * PER < items.length; h++) {
  const part = items.slice(h * PER, h * PER + PER), n = part.length, ins = [];
  part.forEach((_, k) => ins.push('-i', join(cells, `${String(h * PER + k).padStart(3, '0')}.png`)));
  const layout = part.map((_, k) => `${(k % COLS) * 270}_${Math.floor(k / COLS) * 480}`).join('|');
  const filter = n === 1 ? 'null' : part.map((_, k) => `[${k}]`).join('') + `xstack=inputs=${n}:layout=${layout}:fill=black`;
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...ins, '-filter_complex', filter, join(out, `hoja-${h + 1}.png`)]);
  idx.push(`hoja-${h + 1}.png`, ...part.map((it, k) => `  fila ${Math.floor(k / COLS) + 1}, col ${k % COLS + 1}: ${it.id} (${it.t}s)`));
}
writeFileSync(join(out, 'indice.txt'), idx.join('\n') + '\n');
console.log(idx.join('\n'));
console.log(`\n${items.length} fotogramas en ${Math.ceil(items.length / PER)} hojas: ${out}/hoja-N.png. Mira CADA casilla con la lista "Revisión exhaustiva" de SKILL.md.`);
