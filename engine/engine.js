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

// optional visual style (engine/styles/<name>/style.js): ?style= wins over script.style; none = legacy look
const styleName = new URLSearchParams(location.search).get('style') || script.style;
const styleMod = styleName ? await import(`/engine/styles/${styleName}/style.js`) : null;
const meta = styleMod?.meta ?? {};
const [RW, RH] = meta.resolution ?? [W, H];

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: meta.antialias ?? true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(RW, RH, false); // CSS keeps the canvas at 1080x1920; a smaller buffer is upscaled
if (RW < W) canvas.classList.add('pixelated');
const scene = new THREE.Scene();
let camera;
if (meta.projection === 'orthographic') {
  const h = meta.orthoHeight ?? 10; // world units visible top to bottom
  camera = new THREE.OrthographicCamera(-h * W / H / 2, h * W / H / 2, h / 2, -h / 2, 0.1, 1e5);
} else {
  camera = new THREE.PerspectiveCamera(script.fov ?? meta.fov ?? 70, W / H, 0.1, 1e7);
}
if (meta.css) document.head.append(Object.assign(document.createElement('style'), { textContent: meta.css }));
if (meta.fonts) {
  const base = `/engine/styles/${styleName}/`;
  for (const [family, f] of Object.entries(meta.fonts)) {
    const { url, weight = 'normal' } = typeof f === 'string' ? { url: f } : f;
    const face = new FontFace(family, `url(${base}${url})`, { weight: String(weight) });
    document.fonts.add(await face.load());
  }
}
const style = styleMod ? styleMod.setup({ THREE, scene, camera, renderer, script, meta }) : null;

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

const world = build({ THREE, scene, camera, renderer, script, counterAt, shots, style });
const $title = document.querySelector('#title span');
const $label = document.querySelector('#counter .label');
const $value = document.querySelector('#counter .value');
const $caption = document.getElementById('caption');
const $counter = document.getElementById('counter');
const $fade = document.getElementById('fade');
// meta.titleKicker: "What If X?" (and "Why Are You X?") is drawn as a small kicker ("What If") over the main line, each in its own <b>
const tm = meta.titleKicker && script.title.match(/^(what if|why (?:is|are|did|does) (?:your|you)|why(?= japanese))\s+(.+)$/i);
if (tm) $title.replaceChildren(...[['k', tm[1]], ['m', tm[2]]].map(([c, s]) => Object.assign(document.createElement('b'), { className: c, textContent: s })));
else $title.textContent = script.title;
document.body.dataset.style = meta.name ?? 'none';
await document.fonts.ready;

// the 3D image: meta.stepFps (e.g. clay: 12) holds each pose for several frames, like stop-motion;
// captions, counter and fade below keep the real clock so they stay in sync with the voice
function drawScene(t) {
  const cam = cameraAt(t);
  camera.position.set(...cam.pos);
  camera.lookAt(...cam.look);
  const sh = shots?.find(s => t >= s.start && t < s.end) ?? shots?.at(-1);
  const shot = sh && { ...sh, t: t - sh.start }; // shot-local time, like renderAt(t) per shot
  style?.frame?.(t, shot);
  world.update?.(t, shot);
}

window.renderFrame = t => {
  // shot.stepFps overrides the style's step (e.g. 30 for a fast hook); never step back past the cut, so cuts land on their frame
  const cur = shots?.find(s => t >= s.start - 1e-6 && t < s.end - 1e-6), step = cur?.stepFps ?? meta.stepFps;
  const sceneT = step ? Math.max(cur ? cur.start + 1e-6 : 0, Math.floor(t * step + 1e-6) / step) : t;
  drawScene(sceneT);

  const ct = script.counter, key = ct.keys.findLast(k => k.t <= t) ?? ct.keys[0];
  const v = counterAt(t).toLocaleString('en-US', { maximumFractionDigits: ct.decimals ?? 0 });
  $value.textContent = (key.format ?? ct.format ?? '{v}' + (ct.unit ? ' ' + ct.unit : '')).replace('{v}', v);
  $label.textContent = key.label ?? ct.label;
  $counter.style.visibility = key.show === false ? 'hidden' : 'visible';
  // meta.titleHold: the title is big during the hook and shrinks after titleHold s. Loop videos (no fadeOut) grow it back just before
  // the end so the loop has no jump; closed endings (fadeOut > 0) keep it small. CSS reads it as --tk (0 = big, 1 = small);
  // a font-size change, not a transform (see the caption pop below)
  if (meta.titleHold) {
    const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
    const regrow = script.fadeOut ? 0 : sm((t - script.duration + 0.4) / 0.35);
    document.documentElement.style.setProperty('--tk', (sm((t - meta.titleHold) / 0.35) * (1 - regrow)).toFixed(4));
  }
  $fade.style.opacity = script.fadeOut ? Math.min(1, Math.max(0, (t - script.duration + script.fadeOut) / script.fadeOut)) : 0;

  const c = captions.find(c => t >= c.start && t < c.end);
  // captions.json words: only words marked em get the accent, the rest stay plain
  // the space between words sits outside the spans, so a style can underline or box a word without its space
  $caption.replaceChildren(...(c?.words ?? (c ? [{ text: c.text }] : [])).flatMap((w, i) => {
    const s = document.createElement('span');
    s.textContent = w.text;
    if (w.em) s.className = 'em';
    return i ? [' ', s] : [s];
  }));
  const pop = c ? Math.min(1, (t - c.start) / 0.15) : 1;
  // pop-in via font-size, not transform: Chrome may keep a transformed layer's old raster between frames
  $caption.style.fontSize = `${(meta.captionSize ?? 78) * (0.85 + 0.15 * ease.out(pop))}px`;

  if (style?.render) style.render(renderer, scene, camera);
  else renderer.render(scene, camera);
  // everything this frame's pixels depend on: render.js copies the previous image when two frames in a row share it
  return [sceneT, $value.textContent, $label.textContent, $counter.style.visibility,
    document.documentElement.style.getPropertyValue('--tk'), $fade.style.opacity, $caption.innerHTML, $caption.style.fontSize].join('|');
};
// read-only handles for the contact checker (.claude/skills/short-film-director/contacts.mjs)
window.__debug = { THREE, scene, camera, shots };
window.engineReady = true;
