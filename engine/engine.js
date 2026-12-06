// renderFrame(t) rebuilds the whole frame from t alone: no clocks, no deltas, no unseeded randomness.
import * as THREE from 'three';

const W = 1080, H = 1920, EYE = 1.6;
const dir = new URLSearchParams(location.search).get('video');
const script = await (await fetch(`/${dir}/script.json`)).json();
// optional director files (short-film-director): shots.json and captions.json, both in frames at their own fps
const optional = async f => { const r = await fetch(`/${dir}/${f}`); return r.ok ? r.json() : null; };
const shotsJson = await optional('shots.json'), captionsJson = await optional('captions.json');
// no scene.js yet = animatic: grey blockout world that labels each shot
const { build } = await import(`/${dir}/scene.js`).catch(() => import('/engine/blockout.js'));

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(script.fov ?? 70, W / H, 0.1, 1e7);

const ease = {
  linear: x => x,
  in: x => x * x,
  out: x => 1 - (1 - x) ** 2,
  inOut: x => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2),
};
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const inSeconds = (fps, x) => ({ ...x, start: x.from / fps, end: x.to / fps });
const shots = shotsJson?.shots.map(s => inSeconds(shotsJson.fps, s));
const captions = captionsJson
  ? captionsJson.groups.map(g => ({ ...inSeconds(captionsJson.fps, g), text: g.words.map(w => w.text).join(' ') }))
  : [...script.captions].sort((a, b) => a.start - b.start);

// Each shot (or, without shots.json, each caption) moves the camera from where it was at its start to its camera at its end.
// camera.from = hard cut to that pose at caption.start; camera.bob = walking head-bob height in meters.
function cameraAt(t) {
  let s = { pos: [0, EYE, 0], look: [0, EYE, -10], ...script.camera };
  for (const c of shots ?? captions) {
    if (t < c.start) break;
    const { from, ease: e, bob, ...to } = c.camera;
    if (from) s = { ...s, ...from };
    const target = { ...s, ...to };
    if (t < c.end) {
      const k = (ease[e] ?? ease.inOut)((t - c.start) / (c.end - c.start));
      const b = bob ? bob * Math.abs(Math.sin(Math.PI * 1.8 * t)) : 0; // ~1.8 steps per second
      const pos = mix(s.pos, target.pos, k), look = mix(s.look, target.look, k);
      pos[1] += b; look[1] += b;
      return { pos, look };
    }
    s = target;
  }
  return s;
}

// Counter keys are linearly interpolated, held at the ends. Two keys at the same t make a jump.
// A key's label/format/show apply from that key on: format "DAY {v}", show:false hides the counter.
function counterAt(t) {
  const k = script.counter.keys;
  if (t <= k[0].t) return k[0].value;
  for (let i = 1; i < k.length; i++) {
    if (t < k[i].t) return k[i - 1].value + (k[i].value - k[i - 1].value) * (t - k[i - 1].t) / (k[i].t - k[i - 1].t);
  }
  return k[k.length - 1].value;
}

const world = build({ THREE, scene, camera, renderer, script, counterAt, shots });
const $title = document.querySelector('#title span');
const $label = document.querySelector('#counter .label');
const $value = document.querySelector('#counter .value');
const $caption = document.getElementById('caption');
const $counter = document.getElementById('counter');
const $fade = document.getElementById('fade');
$title.textContent = script.title;
await document.fonts.ready;

window.renderFrame = t => {
  const cam = cameraAt(t);
  camera.position.set(...cam.pos);
  camera.lookAt(...cam.look);
  const sh = shots?.find(s => t >= s.start && t < s.end) ?? shots?.at(-1);
  world.update?.(t, sh && { ...sh, t: t - sh.start }); // shot-local time, like renderAt(t) per shot

  const ct = script.counter, key = ct.keys.findLast(k => k.t <= t) ?? ct.keys[0];
  const v = counterAt(t).toLocaleString('en-US', { maximumFractionDigits: ct.decimals ?? 0 });
  $value.textContent = (key.format ?? ct.format ?? '{v}' + (ct.unit ? ' ' + ct.unit : '')).replace('{v}', v);
  $label.textContent = key.label ?? ct.label;
  $counter.style.visibility = key.show === false ? 'hidden' : 'visible';
  $fade.style.opacity = script.fadeOut ? Math.min(1, Math.max(0, (t - script.duration + script.fadeOut) / script.fadeOut)) : 0;

  const c = captions.find(c => t >= c.start && t < c.end);
  // captions.json words: only words marked em get the accent, the rest stay plain
  $caption.replaceChildren(...(c?.words ?? (c ? [{ text: c.text }] : [])).map((w, i) => {
    const s = document.createElement('span');
    s.textContent = (i ? ' ' : '') + w.text;
    if (w.em) s.className = 'em';
    return s;
  }));
  const pop = c ? Math.min(1, (t - c.start) / 0.15) : 1;
  // pop-in via font-size, not transform: Chrome may keep a transformed layer's old raster between frames
  $caption.style.fontSize = `${78 * (0.85 + 0.15 * ease.out(pop))}px`;

  renderer.render(scene, camera);
};
window.engineReady = true;
