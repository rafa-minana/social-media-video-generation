// Builds captions.json, shots.json and script.json for black-death-never from the measured speech segments of vo/voz.mp3.
// Segment times come from ffmpeg silencedetect (n=-38dB, d=0.12) on the final voice: group times are real,
// word times inside a segment are split by characters (estimate) until whisper word timestamps replace them.
// Usage: node videos/black-death-never/director/build-timing.mjs [whisper.json]
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const dir = join(import.meta.dirname, '..');
const FPS = 30, DURATION = 60.4;
const f = s => Math.round(s * FPS);

// [start, end, groups] per speech segment; groups split by " | ", words marked *em*
const segs = [
  [0.00, 1.30, 'What would you lose | without the *plague?*'],
  [1.77, 2.58, 'No Black Death.'],
  [2.81, 3.61, 'Nobody dies.'],
  [4.11, 4.70, 'Short answer?'],
  [5.15, 5.69, 'Your *freedom.*'],
  [6.16, 7.00, 'Maybe your paycheck.'],
  [7.50, 8.25, 'Sounds backwards.'],
  [8.74, 9.37, "Here's the *bill.*"],
  [9.89, 10.42, 'Year one.'],
  [10.74, 11.35, "You're a *serf.*"],
  [11.64, 13.30, "You can't leave without | your lord's say-so."],
  [13.78, 14.51, 'Part of every week,'],
  [14.69, 16.38, 'you plow *his* fields | for free.'],
  [16.84, 17.73, 'Mud to the ankles.'],
  [18.24, 18.77, 'Year ten.'],
  [19.05, 19.89, 'Europe is *packed.*'],
  [20.29, 22.02, 'Too many mouths, | not enough land.'],
  [22.45, 23.19, 'Workers are cheap,'],
  [23.42, 24.55, 'so your pay stays *flat.*'],
  [25.08, 26.24, 'Why would your lord | pay more?'],
  [26.77, 27.38, 'Year fifty.'],
  [27.75, 28.66, 'In the real timeline,'],
  [28.86, 30.31, 'the plague killed | a *third* of Europe...'],
  [30.58, 31.26, 'maybe *half.*'],
  [31.59, 32.80, 'Survivors got leverage.'],
  [33.11, 33.97, 'Wages *climbed.*'],
  [34.43, 35.01, 'In yours?'],
  [35.32, 37.62, 'Your grandkids plow | the same mud | for the same lord.'],
  [38.11, 38.47, 'But wait.'],
  [38.83, 39.72, 'Year one-fifty.'],
  [40.07, 43.21, 'Some historians think | pricey workers pushed | Europe toward | *machines...*'],
  [43.55, 44.91, 'maybe even | the *printing* press.'],
  [45.37, 46.10, 'Without the plague,'],
  [46.24, 47.31, 'that push | could come *late.*'],
  [47.82, 51.54, 'So the *deadliest* | pandemic Europe | ever saw | might be why | you\'re paid | by the *hour,*'],
  [51.81, 52.01, 'not'],
  [52.15, 53.13, '*owned* by a lord.'],
  [53.61, 54.26, 'Grim trade.'],
  [54.80, 55.84, 'Pick your timeline | below.'],
  [56.37, 58.00, 'Historians still fight | over it today,'],
  [58.34, 60.39, 'which leaves | history\'s *strangest* | question hanging:'],
];

// split each segment into groups and words, time by character share
const groups = [];
for (const [s, e, text] of segs) {
  const gs = text.split(' | ').map(g => g.split(' ').map(w => ({ text: w.replace(/\*/g, ''), em: /^\*.*\*$/.test(w) || undefined })));
  const total = gs.flat().reduce((n, w) => n + w.text.length + 1, 0);
  let acc = 0;
  for (const words of gs) {
    for (const w of words) {
      w.seg = [s, e];
      w.s = s + (e - s) * acc / total; acc += w.text.length + 1; w.e = s + (e - s) * acc / total;
    }
    groups.push(words);
  }
}

// whisper (optional): replace word times with real ones, matched in order
const wjson = process.argv[2];
if (wjson && existsSync(wjson)) {
  const norm = x => x.toLowerCase().replace(/[^a-z0-9']/g, '');
  const tokens = JSON.parse(readFileSync(wjson, 'utf8')).transcription
    .flatMap(seg => seg.tokens ?? [])
    .filter(t => !t.text.startsWith('['))
    .map(t => ({ text: t.text, s: t.offsets.from / 1000, e: t.offsets.to / 1000 }));
  // merge sub-word tokens into words (a token starting with a space starts a new word)
  const wwords = [];
  for (const t of tokens) {
    if (t.text.startsWith(' ') || !wwords.length) wwords.push({ ...t, text: t.text.trim() });
    else { wwords.at(-1).text += t.text; wwords.at(-1).e = t.e; }
  }
  let j = 0, hit = 0;
  for (const w of groups.flat()) {
    for (let k = j; k < Math.min(j + 4, wwords.length); k++) {
      if (norm(wwords[k].text) === norm(w.text) || norm(wwords[k].text).startsWith(norm(w.text).slice(0, 4))) {
        // whisper token times drift at segment edges: keep them inside the measured speech segment
        const [a, b] = w.seg, cl = x => Math.min(b, Math.max(a, x));
        w.s = cl(wwords[k].s); w.e = Math.max(w.s + 0.04, cl(wwords[k].e)); j = k + 1; hit++; break;
      }
    }
  }
  console.log(`whisper matched ${hit}/${groups.flat().length} words`);
}

const capGroups = groups.map((words, i) => {
  const next = groups[i + 1]?.[0].s ?? DURATION;
  const from = f(words[0].s), to = Math.max(from + 1, Math.min(f(next), f(words.at(-1).e + 0.35)));
  return {
    from, to,
    words: words.map(w => ({ text: w.text, from: Math.max(from, f(w.s)), to: Math.min(to, Math.max(f(w.s) + 1, f(w.e))), ...(w.em ? { em: true } : {}) })),
  };
});
// each word lasts until the next one starts (whisper token ends are unreliable)
capGroups.forEach(g => g.words.forEach((w, k) => { w.to = Math.max(w.from + 1, g.words[k + 1]?.from ?? g.to); }));
// no overlaps
capGroups.forEach((g, i) => { if (i && g.from < capGroups[i - 1].to) capGroups[i - 1].to = g.from; capGroups[i - 1]?.words.forEach(w => { w.to = Math.min(w.to, capGroups[i - 1].to); w.from = Math.min(w.from, w.to - 1); }); });

// shots: [id, start s, cut, reveals, action, camera, focus]
const P = (x, y, z) => [x, y, z];
const shotDefs = [
  ['P01-rata', 0.00, 'hard', 'la peste viene directa a ti… y pasa de largo', 'la rata ya corre por el callejón hacia tu puerta; gira en seco y desaparece', { from: { pos: P(0, 1.6, 0.8), look: P(0, 1.3, -8) }, pos: P(0, 1.6, 0.5), ease: 'out' }, ['la rata', 0.5, 0.55]],
  ['P02-grillete', 0.63, 'hard', 'lo que pierdes: tu moneda se vuelve grillete', 'la moneda de tu mano se dobla con pop hasta ser un grillete rosa', { from: { pos: P(0, 1.6, 0.2), look: P(0.2, 0.9, -0.6) }, pos: P(0, 1.55, 0.05), ease: 'out' }, ['la mano', 0.5, 0.5]],
  ['P03-mapa-sin-peste', 1.77, 'hard', 'en esta línea nadie muere de peste', 'mapa de Europa en cartulina: los puntos rosas de la peste saltan fuera uno a uno', { from: { pos: P(100, 3.2, 0.01), look: P(100, 0, 0) }, pos: P(100, 2.6, 0.01) }, ['el mapa', 0.5, 0.45]],
  ['P04-el-precio', 4.11, 'continuo', 'el precio: tu libertad y tu sueldo', 'sobre el mapa caen dos sellos de papel: un grillete y una moneda', { pos: P(100, 2.9, 0.6), look: P(100, 0.5, -0.2) }, ['los dos sellos', 0.5, 0.5]],
  ['P05-la-factura', 7.50, 'hard', 'te pasan la cuenta', 'un pergamino-factura se desenrolla hacia la cámara con sello de cera rosa', { from: { pos: P(100, 1.0, 2.6), look: P(100, 0.85, 0) }, pos: P(100, 0.95, 2.0), ease: 'out' }, ['la factura', 0.5, 0.5]],
  ['P06-siervo', 9.89, 'hard', 'eres siervo: campo y castillo son de otro', 'caminas tras el arado en el barro; castillo con bandera rosa al fondo', { from: { pos: P(0, 1.6, -30), look: P(0, 2.5, -80) }, pos: P(0, 1.6, -31.5), bob: 0.04, ease: 'linear' }, ['el castillo', 0.5, 0.42]],
  ['P07-barrera', 11.64, 'continuo', 'no puedes irte', 'giras la vista al camino: una barrera rosa baja y se cierra con pop', { pos: P(0, 1.6, -32), look: P(8, 1.2, -36) }, ['la barrera', 0.55, 0.5]],
  ['P08-semana', 13.78, 'hard', 'parte de tu semana es suya, gratis', 'tira de 7 cartulinas-días en el suelo; varias se voltean en rosa con la bandera del señor', { from: { pos: P(3, 1.6, -30), look: P(3, 0, -31.5) }, pos: P(3, 1.3, -30.6) }, ['la tira de días', 0.5, 0.5]],
  ['P09-barro', 16.84, 'continuo', 'el trabajo te hunde', 'tus botas de papel se hunden en el barro azul a pasos', { pos: P(3, 1.6, -30.5), look: P(3, 0, -30.9) }, ['las botas', 0.5, 0.58]],
  ['P10-aldea-llena', 18.24, 'hard', 'Europa está llena', 'casas y vecinos brotan con pop hasta llenar la aldea; tú eres el vecino rosa', { from: { pos: P(0, 4, -20), look: P(0, 1, -40) }, pos: P(0, 7, -15), ease: 'out' }, ['la aldea', 0.5, 0.5]],
  ['P11-franjas', 20.29, 'hard', 'no hay tierra para todos', 'cenital: el campo se corta en franjas cada vez más finas; tu franja rosa se estrecha', { from: { pos: P(20, 12, -39.99), look: P(20, 0, -40) }, pos: P(20, 8, -39.99) }, ['tu franja', 0.5, 0.5]],
  ['P12-una-moneda', 22.45, 'hard', 'tu paga no sube', 'una sola moneda rosa cae en tu palma; nada más cae', { from: { pos: P(0, 1.6, -30), look: P(0.2, 0.9, -30.6) }, pos: P(0, 1.55, -30.1) }, ['la moneda', 0.5, 0.5]],
  ['P13-ventana', 25.08, 'hard', 'el señor no tiene motivo para pagarte más', 're-gancho: miras arriba de golpe al castillo enorme; se enciende la ventana rosa con su silueta', { from: { pos: P(0, 1.6, -60), look: P(0, 4, -70) }, look: P(0, 9, -70), ease: 'out' }, ['la ventana', 0.5, 0.4]],
  ['P14-un-tercio', 26.77, 'hard', 'en la historia real murió de un tercio a la mitad', 'panel izquierdo "historia real": 6 figuras de papel; 2 caen planas y una tercera (rosa) se tambalea', { from: { pos: P(198, 0.9, 3.4), look: P(198, 0.35, 0) }, pos: P(198, 0.8, 3.0) }, ['las figuras', 0.4, 0.5]],
  ['P15-sueldos', 31.59, 'continuo', 'los supervivientes cobraron más', 'delante de las figuras en pie, una pila de monedas rosa sube a pasos', { pos: P(198, 0.7, 1.6), look: P(198, 0.3, 0.5) }, ['la pila', 0.4, 0.5]],
  ['P16-tus-nietos', 34.43, 'hard', 'en tu línea nada cambia en tres generaciones', 'pan al panel derecho "tu línea": tú, tu hijo y tu nieto (rosa) tras el mismo arado y el mismo castillo', { from: { pos: P(202, 0.7, 2.1), look: P(202, 0.4, 0) }, pos: P(202, 0.62, 1.6) }, ['el nieto', 0.6, 0.5]],
  ['P17-but-wait', 38.11, 'hard', 'hay un giro', 're-gancho: caída brusca al taller vacío, el contador salta a 150; el banco de trabajo rosa', { from: { pos: P(300, 3.5, 4), look: P(300, 1, 0) }, pos: P(300, 1.7, 2), ease: 'out' }, ['el banco', 0.5, 0.5]],
  ['P18-imprenta', 40.07, 'continuo', 'mano de obra cara → máquinas → quizá la imprenta (hipótesis)', 'la imprenta rosa se monta pieza a pieza con pop', { pos: P(301.5, 1.6, 1.8), look: P(300, 1.1, 0) }, ['la imprenta', 0.5, 0.5]],
  ['P19-se-pliega', 45.37, 'continuo', 'sin peste, ese empujón llega tarde', 'falta la última pieza: la imprenta se pliega como papel y se tumba', { pos: P(301.2, 1.5, 1.4), look: P(300, 1, 0) }, ['la imprenta', 0.5, 0.5]],
  ['P20-rata-gigante', 47.82, 'hard', 'el peor desastre de Europa', 'mapa de nuevo: la sombra de una rata rosa enorme cruza Europa entera', { from: { pos: P(100, 2.2, 0.01), look: P(100, 0, 0) }, pos: P(100, 4, 0.01) }, ['la rata', 0.5, 0.45]],
  ['P21-reloj-grillete', 49.80, 'hard', 'quizá por eso cobras por horas y no eres de nadie', 'en tu mano, un reloj de fichar rosa se vuelve grillete y vuelve a reloj', { from: { pos: P(0, 1.6, -29), look: P(0.2, 0.9, -29.6) }, pos: P(0, 1.55, -29.1) }, ['el reloj-grillete', 0.5, 0.5]],
  ['P22-elige', 53.61, 'hard', 'tú eliges línea', 'los dos paneles lado a lado; dos flechas rosas bajan hacia los comentarios', { from: { pos: P(200, 1.1, 3.2), look: P(200, 0.8, 0) }, pos: P(200, 1.2, 4.0) }, ['las flechas', 0.5, 0.6]],
  ['P23-bucle', 56.37, 'hard', 'la pregunta sigue abierta: vuelve la rata', 'push desde dentro de casa hasta el umbral, moneda en la mano; la rata asoma por la esquina del callejón', { from: { pos: P(0, 1.6, 3), look: P(0, 1.3, -8) }, pos: P(0, 1.6, 0.8), ease: 'in' }, ['la esquina del callejón', 0.5, 0.55]],
];
const shots = shotDefs.map(([id, s, cut, reveals, action, camera, [what, x, y]], i) => ({
  id, from: f(s), to: shotDefs[i + 1] ? f(shotDefs[i + 1][1]) : f(DURATION), cut, reveals, action, camera, focus: { what, x, y },
}));

const key = (t, value, show) => ({ t, value, label: 'YEAR', format: '{v}', ...(show === false ? { show: false } : {}) });
const script = {
  title: 'What If the Black Death Never Happened?',
  duration: DURATION,
  fov: 70,
  fadeOut: 0,
  voice: { name: 'ElevenLabs', rate: 0, lead: 0, tail: 0 },
  camera: { pos: P(0, 1.6, 0.8), look: P(0, 1.3, -8) },
  counter: {
    label: 'YEAR',
    keys: [
      key(0, 1, false), key(9.89, 1), key(18.24, 1), key(18.24, 10), key(26.77, 10), key(26.77, 50),
      key(38.83, 50), key(38.83, 150), key(47.6, 150), key(47.6, 150, false),
    ],
  },
  sounds: [
    { t: 0, file: 'sounds/drone.wav', volume: 0.3 },
    { t: 0, file: 'videos/black-death-never/vo/voz.mp3', volume: 1, vo: true },
    { t: 0.4, file: 'sounds/whoosh.wav', volume: 0.5 },
    { t: 1.1, file: 'sounds/crack.wav', volume: 0.7 },
    { t: 8.9, file: 'sounds/tick.wav', volume: 0.6 },
    { t: 9.89, file: 'sounds/wind.wav', volume: 0.35 },
    { t: 12.3, file: 'sounds/crack.wav', volume: 0.6 },
    { t: 16.84, file: 'sounds/crackle.wav', volume: 0.35 },
    { t: 22.9, file: 'sounds/tick.wav', volume: 0.6 },
    { t: 25.08, file: 'sounds/whoosh.wav', volume: 0.55 },
    { t: 32.0, file: 'sounds/tick.wav', volume: 0.5 },
    { t: 33.2, file: 'sounds/tick.wav', volume: 0.5 },
    { t: 38.11, file: 'sounds/boom.wav', volume: 0.45 },
    { t: 46.3, file: 'sounds/crack.wav', volume: 0.6 },
    { t: 47.82, file: 'sounds/rumble.wav', volume: 0.45 },
    { t: 50.6, file: 'sounds/tick.wav', volume: 0.6 },
    { t: 56.37, file: 'sounds/wind.wav', volume: 0.3 },
    { t: 59.6, file: 'sounds/whoosh.wav', volume: 0.45 },
  ],
};

const line = v => JSON.stringify(v);
writeFileSync(join(dir, 'captions.json'), `{\n "fps": ${FPS},\n "groups": [\n${capGroups.map(g => '  ' + line(g)).join(',\n')}\n ]\n}\n`);
writeFileSync(join(dir, 'shots.json'), `{\n "fps": ${FPS},\n "shots": [\n${shots.map(s => '  ' + line(s)).join(',\n')}\n ]\n}\n`);
writeFileSync(join(dir, 'script.json'), JSON.stringify(script, null, 1) + '\n');
console.log(`${capGroups.length} caption groups, ${shots.length} shots, duration ${DURATION}s`);
