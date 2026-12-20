// "Line art": minimal black-and-white motion graphics. Pure black, hairline white strokes of constant pixel width,
// solid white dots, pulse rings, lines that draw themselves, one quiet lowercase line of text.
// Inspired by the dan-koe, minimalistic-graphics and graph skills of claude-animation-skills (MIT).
// invert: true in script.styleOptions (or ?invert) gives black on white, the look of the graph skill.
import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { clamp, easeInOut, easeOut, canvasTexture, viewmodel } from '../common.js';

export const meta = {
  name: 'lineart', fov: 50, captionSize: 60,
  fonts: { LineInter: { url: 'fonts/inter-500.woff2', weight: 500 } },
  css: `#caption { font-family: 'LineInter', sans-serif; font-weight: 500; text-transform: lowercase; -webkit-text-stroke: 0; color: var(--la-fg, #f4f4f4); }
    #caption .em { color: var(--la-fg, #f4f4f4); text-decoration: underline; text-underline-offset: 10px; text-decoration-thickness: 3px; }
    #title span { font-family: 'LineInter', sans-serif; font-weight: 500; text-transform: lowercase; background: none; color: var(--la-fg, #f4f4f4); }
    #counter .value { font-family: 'LineInter', sans-serif; font-weight: 500; -webkit-text-stroke: 0; color: var(--la-fg, #f4f4f4); }
    #counter .label { text-shadow: none; color: var(--la-fg, #f4f4f4); }`,
};

export function setup({ scene, camera, renderer, script }) {
  const invert = !!(script.styleOptions?.invert || new URLSearchParams(location.search).has('invert'));
  const BG = invert ? 0xffffff : 0x000000, FG = invert ? 0x111111 : 0xf4f4f4;
  document.documentElement.style.setProperty('--la-fg', invert ? '#111' : '#f4f4f4');
  const FOCUS = 0xfffff0; // mesh(geo, palette.focus) = a solid filled shape instead of an outline
  const res = new THREE.Vector2(renderer.domElement.width, renderer.domElement.height);
  const lineMats = new Map();
  // width in pixels at 1080 wide: 3 = hairline
  const lineMat = (width = 3, color = FG) => {
    const k = width + ':' + color;
    if (!lineMats.has(k)) lineMats.set(k, new LineMaterial({ color, linewidth: width, resolution: res, worldUnits: false }));
    return lineMats.get(k);
  };
  const fill = new THREE.MeshBasicMaterial({ color: BG, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const solid = new THREE.MeshBasicMaterial({ color: FG });
  const mat = color => (color === FOCUS ? solid : fill);

  // any 3D shape reads as a line drawing: its hard edges in white over a black fill that hides what is behind it
  function mesh(geo, color = FG, { width = 3, angle = 25 } = {}) {
    const m = new THREE.Mesh(geo, mat(color));
    if (color !== FOCUS) {
      const e = new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(geo, angle));
      m.add(new LineSegments2(e, lineMat(width)));
    }
    return m;
  }
  const outline = (m, { width = 3 } = {}) => { m.add(new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(m.geometry, 25)), lineMat(width))); return m; };

  // a polyline that draws itself: drawLine(points, { width }) -> Line2 with .update(t, t0, dur)
  function drawLine(points, { width = 3, color = FG } = {}) {
    const geo = new LineGeometry(); geo.setPositions(points.flatMap(p => [p.x ?? p[0], p.y ?? p[1], p.z ?? p[2] ?? 0]));
    const l = new Line2(geo, lineMat(width, color)); l.computeLineDistances();
    const n = points.length - 1;
    l.update = (t, t0 = 0, dur = 1) => { geo.instanceCount = Math.round(n * easeInOut((t - t0) / dur)); l.visible = geo.instanceCount > 0; };
    return l;
  }
  const dotGeo = new THREE.CircleGeometry(1, 48);
  const dot = (r = 0.08) => { const m = new THREE.Mesh(dotGeo, solid); m.scale.setScalar(r); return m; };
  // ring(r): a circle outline; ring.update(t, t0) makes it a pulse that grows and fades out
  function ring(r = 0.3, { width = 3, pulse = 0.6 } = {}) {
    const pts = Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r, 0]; });
    const geo = new LineGeometry(); geo.setPositions(pts.flat());
    const m = new LineMaterial({ color: FG, linewidth: width, resolution: res, transparent: true });
    const l = new Line2(geo, m);
    l.update = (t, t0 = 0) => { const k = (t - t0) / pulse; l.visible = k >= 0 && k <= 1; l.scale.setScalar(1 + 1.5 * easeOut(k)); m.opacity = 1 - clamp(k); };
    return l;
  }
  // branchTree({ depth, len }): one dot grows into a tree that splits in two at every step; .update(t) in seconds
  function branchTree({ depth = 5, len = 1.2, spread = 0.5, stepDur = 0.45 } = {}) {
    const g = new THREE.Group(), segs = [], tips = [];
    (function grow(x, y, a, l, d) {
      const x2 = x + Math.sin(a) * l, y2 = y + Math.cos(a) * l;
      const line = drawLine([[x, y, 0], [x + (x2 - x) * .5, y + (y2 - y) * .5, 0], [x2, y2, 0]], { width: 3 });
      line.depth = depth - d; g.add(line); segs.push(line);
      if (d === 1) { const t = dot(0.05); t.position.set(x2, y2, 0.01); t.depth = depth; g.add(t); tips.push(t); return; }
      grow(x2, y2, a - spread * (0.6 + d / depth * .4), l * 0.72, d - 1);
      grow(x2, y2, a + spread * (0.6 + d / depth * .4), l * 0.72, d - 1);
    })(0, 0, 0, len, depth);
    const root = dot(0.07); g.add(root);
    g.update = t => {
      for (const s of segs) s.update(t, s.depth * stepDur, stepDur);
      for (const p of tips) { const k = clamp((t - depth * stepDur) / 0.3); p.visible = k > 0; p.scale.setScalar(0.05 * (0.4 + 0.6 * easeOut(k))); }
    };
    return g;
  }
  // steps(n): hairline steps rising one by one, each step.width x step.height
  function steps({ n = 6, w = 0.5, h = 0.3, stepDur = 0.3 } = {}) {
    const pts = [[0, 0, 0]];
    for (let i = 0; i < n; i++) { pts.push([i * w, (i + 1) * h, 0], [(i + 1) * w, (i + 1) * h, 0]); }
    const l = drawLine(pts);
    const g = new THREE.Group(); g.add(l);
    g.update = t => l.update(t, 0, n * stepDur);
    return g;
  }
  // lineGraph({ values, w, h }): a smooth line draws itself with a number that counts up with its tip
  function lineGraph({ values = [1, 2, 4, 8], w = 3, h = 2, dur = 2.4, format = v => Math.round(v).toLocaleString('en-US') } = {}) {
    const max = Math.max(...values), min = Math.min(0, ...values);
    const curve = new THREE.CatmullRomCurve3(values.map((v, i) => new THREE.Vector3(i / (values.length - 1) * w, (v - min) / (max - min) * h, 0)), false, 'centripetal');
    const pts = curve.getPoints(160);
    const g = new THREE.Group();
    const axis = drawLine([[0, h * 1.05, 0], [0, 0, 0], [w * 1.03, 0, 0]], { width: 2 }); axis.update(1, 0, 0.001); g.add(axis);
    const line = drawLine(pts, { width: 4 }); g.add(line);
    const tip = dot(0.06); g.add(tip);
    // the number: a canvas sprite redrawn only when the shown value changes
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const num = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    num.scale.set(1.6, 0.5, 1); g.add(num);
    let shown = null;
    g.update = t => {
      const k = easeInOut(t / dur); line.update(t, 0, dur);
      const p = curve.getPoint(clamp(k)); tip.position.copy(p); tip.visible = t > 0;
      num.position.set(p.x, p.y + 0.45, 0);
      const v = format(values[0] + (values.at(-1) - values[0]) * k);
      if (v !== shown) {
        shown = v; const c = cv.getContext('2d'); c.clearRect(0, 0, 512, 160);
        c.fillStyle = invert ? '#111' : '#f4f4f4'; c.font = '500 120px LineInter'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(v, 256, 84); tex.needsUpdate = true;
      }
    };
    return g;
  }

  function backdrop() { scene.background = new THREE.Color(BG); }
  const lights = () => new THREE.Group();
  // the ground is a single horizon line far away plus nothing else: quiet
  function ground({ size = 400 } = {}) {
    const g = new THREE.Group();
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size), fill); floor.rotation.x = -Math.PI / 2; g.add(floor);
    const hz = drawLine([[-size / 2, 0.001, -size / 4], [size / 2, 0.001, -size / 4]], { width: 2 }); hz.update(1, 0, 0.001); g.add(hz);
    return g;
  }
  // a stick figure in hairlines: circle head, straight limbs
  function person() {
    const p = new THREE.Group();
    const L = pts => { const l = drawLine(pts); l.update(1, 0, 0.001); p.add(l); };
    L([[0, 0.9, 0], [0, 1.4, 0]]); L([[-0.22, 0, 0], [0, 0.9, 0], [0.22, 0, 0]]); L([[-0.3, 1.0, 0], [0, 1.3, 0], [0.3, 1.0, 0]]);
    const head = ring(0.16); head.update = null; head.position.y = 1.58; p.add(head);
    return p;
  }
  function hands() {
    const g = viewmodel(camera, scene);
    const hand = mesh(new THREE.BoxGeometry(0.1, 0.06, 0.3));
    hand.position.set(0.17, -0.22, -0.7); hand.rotation.set(0.3, -0.3, 0); hand.scale.setScalar(0.7);
    g.add(hand);
    return hand;
  }
  const appear = (obj, tl, start = 0, dur = 0.4) => {
    const k = clamp((tl - start) / dur); obj.scale.setScalar(Math.max(1e-4, easeOut(k))); obj.visible = k > 0; return k;
  };

  return {
    name: 'lineart',
    palette: { bg: BG, ink: FG, fg: FG, focus: FOCUS, light: FG, shadow: BG, base: [FG, FG, FG, FG] },
    mat, mesh, outline, backdrop, lights, ground, person, hands, appear,
    drawLine, dot, ring, branchTree, steps, lineGraph, invert,
  };
}
