// Mide cuánto cambia la imagen en un vídeo, con la misma vara que se usó para comparar con los shorts virales.
//   node .claude/skills/short-film-director/motion.mjs out/<nombre>.mp4 [más vídeos…] [--modo historia]
// --modo historia (What If Stories, ~2 min): objetivo de media 18–26 y solo se avisa de segundos quietos entre 0:04 y 0:20;
// en la historia, la burla y la frase del mentor van lentas a propósito (provisional: se ajusta con los 6 vídeos del piloto).
// "movimiento" = diferencia media de brillo entre fotogramas tomados cada 0,2 s, en una miniatura de 36x64 (0–255).
// Referencias medidas en diciembre de 2026: shorts virales de animación 22–32 (Zack D. Films, NYKentertain); coffee-never 19;
// los vídeos anteriores del canal 8–10. Más movimiento no garantiza nada (uno de 39 se quedó en 63 K visitas), pero por
// debajo de ~18 el vídeo se siente lento.
import { execFileSync } from 'node:child_process';
const historia = process.argv.includes('--modo') && process.argv[process.argv.indexOf('--modo') + 1] === 'historia';
const files = process.argv.slice(2).filter((a, i, all) => a !== '--modo' && all[i - 1] !== '--modo');
if (!files.length) { console.log('uso: motion.mjs out/<nombre>.mp4 …'); process.exit(1); }
for (const f of files) {
  const b = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', f, '-vf', 'fps=5,scale=36:64,format=gray', '-f', 'rawvideo', '-'], { maxBuffer: 1e9 });
  const n = 36 * 64, F = b.length / n, d = [];
  for (let k = 1; k < F; k++) { let s = 0; for (let i = 0; i < n; i++) s += Math.abs(b[k * n + i] - b[(k - 1) * n + i]); d.push(s / n); }
  const avg = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  const slow = [];
  for (let i = 0; i + 5 <= d.length; i += 5) if (avg(d.slice(i, i + 5)) < 8 && (!historia || (i >= 20 && i < 100))) slow.push((i / 5).toFixed(0) + ' s');
  console.log(`${f}\n  movimiento medio ${avg(d).toFixed(1)} (objetivo ${historia ? '18–26' : '22–30'}) · primer segundo ${avg(d.slice(0, 5)).toFixed(1)} (objetivo ≥ 30)`);
  console.log(`  por tramos de 10 s: ${Array.from({ length: Math.ceil(d.length / 50) }, (_, i) => avg(d.slice(i * 50, i * 50 + 50)).toFixed(0)).join(' · ')}`);
  console.log(`  segundos casi quietos (< 8)${historia ? ' entre 0:04 y 0:20' : ''}: ${slow.length ? slow.join(', ') : 'ninguno'}`);
}
