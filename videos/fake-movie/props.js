// Piezas base (copiadas de rented-pineapple/props.js, que viene de alarm-clock-never, glasses-never y coffee-never): cajas blandas, personas de plastilina, gotas, vapor.
// Las piezas propias de family-bathwater (baño japonés, ofuro, lavadora, calle, mascotas) están en scene.js.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng } from '/engine/kit.js';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const seg = (t, a, d) => clamp((t - a) / d);
export const backOut = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
export const easeOut = k => 1 - (1 - clamp(k)) ** 3;
export const easeIn = k => clamp(k) ** 3;
// muelle amortiguado: 1 → 0 con rebotes (para golpes y gelatina)
export const spring = (t, f = 5, d = 6) => t < 0 ? 0 : Math.cos(t * f * Math.PI * 2) * Math.exp(-t * d);
export const TAU = Math.PI * 2;

export const COL = {
  cup: 0xd2382c, cupIn: 0xf3ead8, coffee: 0x3a1c0e, crema: 0x9a6236, black: 0x170d09,
  beer: 0xe6a021, foam: 0xfff6e2, stave: 0xa8713c, staveDark: 0x7d4e27, iron: 0x44464c,
  wood: 0xa06a3a, woodDark: 0x5f3d24, woodLight: 0xcf9a5c, timber: 0x4a3020, plaster: 0xeee2c6, thatch: 0x8a4a34,
  stone: 0xa19d94, cobble: 0x8f867a, brass: 0xd9a83a, gold: 0xe6b63c, wax: 0xbd2327, paper: 0xf3e6c4, ink: 0x2a1d17,
  skin: 0xf0c6a2, grass: 0x6f9a48, pig: 0xefa9a0, toast: 0xd99a50, crust: 0x9a5f2c, sludge: 0x6f7d2c, brown: 0x7a5c32,
  muscle: 0xb5484c, heart: 0xc9262e, white: 0xf7f2e8,
};
export const SKINS = [0xf0c6a2, 0xe2ad84, 0xf6d6b8, 0xc98f66, 0xeabf98];
const COATS = ['#6b4a34', '#3f5a4a', '#7a3f3a', '#4a5272', '#8a6a3a', '#5a4258', '#37585f', '#93623a'];

export function makeProps({ style: S }) {
  const prop = (geo, color, o = {}) => { const m = S.mesh(geo, color, { w: 0, ...o }); m.castShadow = m.receiveShadow = true; return m; };
  const at = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); return m; };
  // cajas con cantos redondeados : la plastilina no tiene aristas vivas
  const boxCache = new Map();
  function softBox(w, h, d, r = Math.min(w, h, d) * 0.2) {
    const key = [w, h, d, r].map(v => v.toFixed(3)).join();
    if (!boxCache.has(key)) boxCache.set(key, new RoundedBoxGeometry(w, h, d, 3, r));
    return boxCache.get(key);
  }
  const box = (w, h, d, c, x, y, z, o) => at(prop(softBox(w, h, d), c, o), x, y, z);
  const slab = (w, h, d, c, x, y, z, o) => at(prop(new THREE.BoxGeometry(w, h, d), c, { set: true, ...o }), x, y, z);
  const cyl = (rt, rb, h, c, x, y, z, n = 24) => at(prop(new THREE.CylinderGeometry(rt, rb, h, n), c), x, y, z);
  const ballGeo = new THREE.SphereGeometry(1, 20, 14);
  const ball = (r, c, x, y, z) => { const m = at(prop(ballGeo, c), x, y, z); m.scale.setScalar(r); return m; };
  const cap = (r, l, c, x, y, z) => at(prop(new THREE.CapsuleGeometry(r, l, 6, 14), c), x, y, z);
  const tube = (pts, r, c, n = 24) => prop(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, 10), c);
  const grp = (...c) => { const g = new THREE.Group(); if (c.length) g.add(...c); return g; };
  const plane = (w, d, color, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), S.mat(color, { set: true, ...o })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m; };
  const wall = (w, h, color, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), S.mat(color, { set: true, ...o })); m.receiveShadow = true; return m; };
  const glow = (geo, color) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color }));
  function tex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  const label = (text, { w = 512, h = 160, bg = '#f3e6c4', fg = '#2a1d17', size = 110, font = 'Georgia, serif', lines = null, border = null } = {}) => tex(w, h, g => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); if (border) { g.strokeStyle = border; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = lines ?? [text];
    L.forEach((l, i) => { let s = size; do { g.font = `bold ${s}px ${font}`; s -= 4; } while (g.measureText(l).width > w * 0.88 && s > 12); g.fillText(l, w / 2, h * (i + 0.5) / L.length + s * 0.03); });
  });

  // ---------- taza roja: r = radio, h = alto; .liquid (disco), .set(nivel 0..1) ----------
  function cup({ r = 0.07, h = 0.13, liquid = COL.coffee, color = COL.cup } = {}) {
    const g = grp(), t = r * 0.13, P = (x, y) => new THREE.Vector2(x, y);
    g.add(prop(new THREE.LatheGeometry([P(0.001, 0), P(r * 0.78, 0), P(r * 0.9, h * 0.04), P(r * 0.98, h * 0.16), P(r, h * 0.5), P(r, h * 0.95), P(r - t * 0.3, h), P(r - t * 0.8, h)], 40), color));
    g.add(prop(new THREE.LatheGeometry([P(r - t * 0.8, h), P(r - t, h * 0.95), P(r - t, h * 0.2), P(r * 0.7, h * 0.08), P(0.001, h * 0.08)], 40), COL.cupIn));
    const hd = prop(new THREE.TorusGeometry(h * 0.29, r * 0.16, 12, 28, Math.PI * 1.06), color); hd.rotation.z = -Math.PI * 0.53; hd.position.set(r * 1.0, h * 0.5, 0); g.add(hd);
    const lq = prop(new THREE.CylinderGeometry(r - t, r - t, h * 0.02, 36), liquid), cr = prop(new THREE.TorusGeometry((r - t) * 0.93, r * 0.035, 8, 36), COL.crema); cr.rotation.x = Math.PI / 2; cr.position.y = h * 0.012; cr.scale.z = 0.4; lq.add(cr); g.add(lq);
    g.liquid = lq; g.level = k => { lq.visible = k > 0.02; lq.position.y = h * (0.1 + 0.78 * k); }; g.level(1); g.r = r; g.h = h;
    return g;
  }
  // ---------- jarra de madera: duelas, aros de hierro y copete de espuma ----------
  function tankard({ r = 0.08, h = 0.17, foam = 1, seed = 1, face = false } = {}) {
    const g = grp(), R = rng(seed), n = 11;
    g.add(cyl(r * 0.93, r * 1.0, h * 0.96, COL.stave, 0, h * 0.48, 0, 32));
    for (let i = 0; i < n; i++) { const a = i / n * TAU, s = prop(softBox(TAU * r / n * 0.97, h, r * 0.2, r * 0.07), i % 2 ? COL.stave : 0xb67c45); s.position.set(Math.sin(a) * r * 0.97, h / 2, Math.cos(a) * r * 0.97); s.rotation.y = a; g.add(s); }
    for (const y of [0.17, 0.8]) { const b = prop(new THREE.TorusGeometry(r * 1.09, r * 0.055, 8, 40), COL.iron); b.rotation.x = Math.PI / 2; b.scale.z = 1.8; b.position.y = h * y; g.add(b); }
    const hd = tube([[r * 1.0, h * 0.8, 0], [r * 1.65, h * 0.82, 0], [r * 1.8, h * 0.5, 0], [r * 1.6, h * 0.2, 0], [r * 1.0, h * 0.2, 0]], r * 0.14, COL.staveDark); g.add(hd);
    g.add(at(prop(new THREE.CylinderGeometry(r * 0.9, r * 0.9, h * 0.02, 32), COL.beer), 0, h * 0.97, 0));
    const fm = grp(); fm.position.y = h * 0.98; g.add(fm); g.foam = fm;
    for (let i = 0; i < 17; i++) { const a = i * 2.4, q = Math.sqrt(i / 17) * r * 0.86; fm.add(ball(r * (0.3 + R() * 0.16), COL.foam, Math.cos(a) * q, r * (0.22 - 0.2 * i / 17 + R() * 0.08), Math.sin(a) * q)); }
    for (const [a, l] of [[0.5, 0.5], [-0.7, 0.32]]) { const d = cap(r * 0.12, h * l * 0.5, COL.foam, Math.sin(a) * r * 1.08, -h * l * 0.22, Math.cos(a) * r * 1.08); fm.add(d); }
    fm.visible = foam > 0; g.r = r; g.h = h;
    if (face) {   // cara pintada en el frente
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.13, r * 1.13, h * 0.62, 24, 1, true, -0.8, 1.6), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.35 }));
      m.position.y = h * 0.48; g.add(m); g.setFace = f => { m.material.map = S.characters.faceTexture({ eyeGap: 20, eyeR: 13, mouthW: 10, mouthY: 24, ...f }); m.material.needsUpdate = true; }; g.setFace({});
    }
    return g;
  }
  // ---------- el sello real: base roja con BY LAW, cuerpo de latón, mango torneado y corona ----------
  function stamp(r = 1) {
    const g = grp(), P = (x, y) => new THREE.Vector2(x * r, y * r);
    g.add(at(prop(new THREE.CylinderGeometry(r * 1.0, r * 1.04, r * 0.16, 48), COL.wax), 0, r * 0.08, 0));
    const band = tex(2048, 256, (c, w, h) => { c.fillStyle = '#d9a83a'; c.fillRect(0, 0, w, h); c.fillStyle = '#8a5f14'; c.fillRect(0, 0, w, 16); c.fillRect(0, h - 16, w, 16);
      c.fillStyle = '#3a1c0e'; c.font = 'bold 124px Arial Black, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i < 4; i++) { c.save(); c.translate(w * (i + 0.5) / 4, h / 2 + 6); c.scale(0.78, 1.25); c.fillText('BY LAW', 0, 0); c.restore(); } });
    const side = prop(new THREE.CylinderGeometry(r * 0.98, r * 1.0, r * 0.46, 64, 1, true), 0xffffff, { map: band }); side.position.y = r * 0.39; side.rotation.y = -Math.PI / 4; g.add(side);
    g.add(prop(new THREE.LatheGeometry([P(0.98, 0.62), P(0.94, 0.7), P(0.5, 0.78), P(0.34, 0.86), P(0.3, 1.0), P(0.36, 1.1), P(0.3, 1.18)], 40), COL.brass));
    g.add(prop(new THREE.LatheGeometry([P(0.3, 1.16), P(0.26, 1.3), P(0.36, 1.6), P(0.42, 1.9), P(0.36, 2.15), P(0.2, 2.28), P(0.001, 2.32)], 40), 0x7a3a20));
    return g;
  }
  // ---------- comida ----------
  function toast(burnt = false, s = 0.1) {
    const sh = new THREE.Shape(); sh.moveTo(-0.8, -0.9); sh.lineTo(0.8, -0.9); sh.lineTo(0.8, 0.35); sh.bezierCurveTo(1.15, 0.5, 1.05, 1.05, 0.55, 1.0); sh.bezierCurveTo(0.2, 1.1, -0.2, 1.1, -0.55, 1.0); sh.bezierCurveTo(-1.05, 1.05, -1.15, 0.5, -0.8, 0.35); sh.closePath();
    const e = (d, b) => new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 10 });
    const g = grp(prop(e(0.22, 0.08), burnt ? 0x120c0a : COL.crust)), a = prop(e(0.42, 0.02), burnt ? 0x4a2e1e : COL.toast); a.scale.set(0.88, 0.88, 1); a.position.z = -0.1; g.add(a); g.scale.setScalar(s);
    const w = grp(g); return w;
  }
  const bread = (s = 1) => { const g = grp(), b = ball(0.13, 0xb8743a, 0, 0.07, 0); b.scale.set(0.2, 0.09, 0.12); g.add(b); for (let i = -1; i <= 1; i++) { const c = cap(0.012, 0.09, 0xe6b878, i * 0.08, 0.15, 0); c.rotation.set(Math.PI / 2, 0, 0.5); g.add(c); } g.scale.setScalar(s); return g; };
  const cheese = (s = 1) => { const m = prop(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 28, 1, false, 0, TAU * 0.8), 0xf0bd3e); m.position.y = 0.05; const g = grp(m); for (const [x, z] of [[0.03, 0.08], [-0.07, 0.02]]) { const h = ball(0.02, 0xc98f20, x, 0.1, z); h.scale.y = 0.006; g.add(h); } g.scale.setScalar(s); return g; };
  const pie = () => { const g = grp(cyl(0.16, 0.12, 0.07, 0xb9793c, 0, 0.035, 0, 28)), t = ball(0.16, 0xdba25a, 0, 0.065, 0); t.scale.set(0.155, 0.055, 0.155); g.add(t); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.add(ball(0.028, 0xc98a44, Math.cos(a) * 0.155, 0.075, Math.sin(a) * 0.155)); } return g; };
  // engranaje
  function gear(r, n, color, d = 0.18) { const g = grp(), b = cyl(r, r, d, color, 0, 0, 0, 36); b.rotation.x = Math.PI / 2; g.add(b); for (let i = 0; i < n; i++) { const a = i / n * TAU, t = box(r * 0.24, r * 0.3, d, color, Math.sin(a) * r * 1.08, Math.cos(a) * r * 1.08, 0); t.rotation.z = -a; g.add(t); } const h = cyl(r * 0.3, r * 0.3, d * 1.3, COL.iron, 0, 0, 0); h.rotation.x = Math.PI / 2; g.add(h); return g; }
  // humo o vapor: bolas de plastilina que suben y menguan (puro en t)
  function steam(n = 6, r = 0.05, color = 0xf4efe6) {
    const g = grp(); for (let i = 0; i < n; i++) { const b = ball(r, color, 0, 0, 0); b.castShadow = false; g.add(b); }
    g.update = (t, { h = 0.5, sway = 0.06, speed = 0.7 } = {}) => g.children.forEach((b, i) => { const k = (t * speed + i / n) % 1; b.position.set(Math.sin(k * 5 + i * 2) * sway * (0.3 + k), k * h, Math.cos(k * 4 + i) * sway * 0.5); b.scale.setScalar(Math.max(1e-4, r * Math.sin(Math.PI * Math.min(1, k * 1.05)) * (0.6 + k * 0.7))); });
    g.update(0); return g;
  }
  // chorro de líquido: cilindro irregular entre dos alturas
  function stream(color, r = 0.015) { const m = prop(new THREE.CylinderGeometry(1, 1, 1, 14, 6), color), p = m.geometry.attributes.position, b = p.array.slice(); m.castShadow = false;
    m.pour = (t, x, y0, y1, z, rad = r) => { for (let i = 0; i < p.count; i++) { const w = 1 + 0.22 * Math.sin(b[i * 3 + 1] * 14 + t * 34); p.setX(i, b[i * 3] * w); p.setZ(i, b[i * 3 + 2] * w); } p.needsUpdate = true; m.position.set(x, (y0 + y1) / 2, z); m.scale.set(rad, Math.max(1e-3, y0 - y1), rad); }; return m; }
  // gotas lanzadas desde un punto (parábolas puras en t)
  function drops(n, color, { r = 0.04, v = 2, up = 2, g = 6, seed = 3, floor = null } = {}) {
    const R = rng(seed), G = grp(), P = Array.from({ length: n }, () => { const a = R() * TAU, q = 0.3 + R() * 0.9; return { x: Math.cos(a) * v * q, z: Math.sin(a) * v * q, y: up * (0.45 + R() * 0.9), r: r * (0.45 + R()) }; });
    P.forEach(p => G.add(ball(p.r, color, 0, 0, 0)));
    G.update = t => { G.visible = t > 0; G.children.forEach((b, i) => { const p = P[i]; let y = p.y * t - g * t * t / 2, hit = floor !== null && y < floor && t > 0.05; b.position.set(p.x * t, hit ? floor : y, p.z * t); const s = p.r * clamp(t / 0.05); b.scale.set(s * (hit ? 1.5 : 1), hit ? s * 0.25 : s * 1.15, s * (hit ? 1.5 : 1)); if (hit) { const th = (p.y + Math.sqrt(Math.max(0, p.y * p.y - 2 * g * floor))) / g; b.position.x = p.x * th; b.position.z = p.z * th; } }); };
    G.update(0); return G;
  }

  // ---------- gente ----------
  const people = [];
  function hatWide(tk, color = 0x2a2422) { const R = tk.R, h = grp(cyl(R * 0.62, R * 0.74, R * 0.72, color, 0, R * 1.1, 0), cyl(R * 1.42, R * 1.46, R * 0.07, color, 0, R * 0.74, 0, 36), cyl(R * 0.755, R * 0.765, R * 0.13, 0x8a6a3a, 0, R * 0.82, 0)); h.rotation.x = -0.14; tk.head.add(h); }
  function coif(tk) { const R = tk.R, m = prop(new THREE.SphereGeometry(R * 1.08, 28, 16, 0, TAU, 0, Math.PI * 0.47), COL.white); m.rotation.x = -0.45; tk.head.add(m); const b = prop(new THREE.TorusGeometry(R * 1.03, R * 0.09, 8, 32), COL.white); b.rotation.x = Math.PI / 2 - 0.45; b.position.set(0, R * 0.09, R * 0.04); tk.head.add(b); }
  function noseEars(tk, skin) { const R = tk.R; tk.head.add(ball(R * 0.13, new THREE.Color(skin).offsetHSL(-0.01, 0.06, -0.05).getHex(), 0, -R * 0.1, R * 1.02)); for (const s of [-1, 1]) tk.head.add(ball(R * 0.17, skin, s * R * 0.98, -R * 0.04, -R * 0.02)); }
  // who(i): vecino nº i, con abrigo, cuello blanco y sombrero/cofia según i
  function folk(i, o = {}) {
    const woman = o.woman ?? i % 4 === 2, skin = o.skin ?? SKINS[i % SKINS.length];
    const p = S.person({ color: COATS[i % COATS.length], lower: woman ? COATS[(i + 3) % COATS.length] : '#3a2c22', belt: '#2a1d15', collar: '#f3ecdc', skin, seed: i * 1.7 + 0.3, hair: woman ? 'short' : ['bowl', 'short', 'bowl', 'bald'][i % 4], hairColor: [0x4a2e1c, 0x8a5a2c, 0x241813, 0xa8a097][i % 4], moustache: !woman && i % 3 === 1 ? '#4a2e1c' : undefined, size: [0.42 + (i * 7 % 5) * 0.03, 0.56 + (i * 3 % 4) * 0.02, 0.5], ...o });
    const tk = p.userData.toon; noseEars(tk, skin); if (o.bare) { /* sin sombrero */ } else if (woman) coif(tk); else if (i % 4 !== 1) hatWide(tk, [0x2a2422, 0x4a3524, 0x33383f][i % 3]);
    plump(p, skin, new THREE.Color(o.color ?? COATS[i % COATS.length]).getHex(), o.lowerHex ?? (woman ? new THREE.Color(COATS[(i + 3) % COATS.length]).getHex() : 0x4a3828), COL.white); people.push(p); return p;
  }
  // tú: siempre igual (pelo castaño revuelto, azul)
  function you(o = {}) {
    const p = S.person({ color: '#3b6fb6', lower: '#2f4a78', skin: COL.skin, hair: 'short', hairColor: 0x6a3f22, seed: 2, ...o }), tk = p.userData.toon, R = tk.R; noseEars(tk, COL.skin);
    for (const [x, y, z, a] of [[0.1, 1.05, 0.2, 0.4], [-0.25, 1.02, 0.1, -0.5], [0.35, 0.95, -0.1, 0.8], [-0.02, 1.08, -0.2, -0.1], [-0.45, 0.86, -0.1, -1]]) { const t = cap(R * 0.1, R * 0.26, 0x6a3f22, x * R, y * R, z * R); t.rotation.z = -a; tk.head.add(t); }
    plump(p, COL.skin, new THREE.Color(o.color ?? '#3b6fb6').getHex(), o.lower ? new THREE.Color(o.lower).getHex() : 0x2f4a78, o.collar ? COL.white : null); people.push(p); return p;
  }
  // brazos, piernas y manos de plastilina gordita en lugar de los palitos negros del kit
  const LG = { up: new THREE.CapsuleGeometry(0.052, 0.2, 6, 14), lo: new THREE.CapsuleGeometry(0.046, 0.15, 6, 14), th: new THREE.CapsuleGeometry(0.075, 0.18, 6, 14), cf: new THREE.TorusGeometry(0.046, 0.016, 8, 18) };
  function plump(p, skin, sleeve, leg, cuff = null) {
    const tk = p.userData.toon, off = g => g.children.forEach(c => { if (c.isMesh) c.visible = false; });
    for (const k of ['l', 'r']) { const hand = tk.hands[k], el = hand.parent, sh = el.parent; off(hand); off(el); off(sh); sh.add(at(prop(LG.up, sleeve), 0, -0.12, 0)); el.add(at(prop(LG.lo, sleeve), 0, -0.08, 0)); hand.add(ball(0.06, skin, 0, 0, 0), ball(0.026, skin, k === 'l' ? -0.045 : 0.045, 0.005, 0.03)); if (cuff !== null) { const c = at(prop(LG.cf, cuff), 0, -0.165, 0); c.rotation.x = Math.PI / 2; el.add(c); } }
    for (const hp of tk.hips.children) if (hp !== tk.torso && hp.isGroup) { const kn = hp.children.find(c => c.isGroup); off(hp); off(kn); hp.add(at(prop(LG.th, leg), 0, -tk.LL * 0.24, 0)); const c = at(prop(LG.lo, leg), 0, -tk.LL * 0.2, 0); c.scale.x = c.scale.z = 1.25; kn.add(c); }
  }
  const pose = (p, ps) => p.userData.toon.pose(ps);
  const look = (p, f) => p.userData.toon.setFace(f);
  // sujeta un objeto en la mano y lo mantiene derecho con la pose dada
  function hold(p, obj, side = 'r') { const h = p.userData.toon.hands[side]; h.add(obj); obj.userData.side = side; return obj; }
  const upright = (obj, ps, tilt = 0) => { const a = ps[obj.userData.side === 'r' ? 'ra' : 'la'] ?? [0.18, 0.05, 0.15]; obj.rotation.set(a[1] + a[2] - (ps.lean?.[0] ?? 0) + tilt, 0, 0); };
  const face = (obj, tx, tz) => { obj.rotation.y = Math.atan2(tx - obj.position.x, tz - obj.position.z); };
  function pig(s = 1) {
    const g = grp(), b = ball(1, COL.pig, 0, 0.3, 0); b.scale.set(0.21, 0.19, 0.32); g.add(b); const hd = grp(); hd.position.set(0, 0.36, 0.3); g.add(hd); g.headG = hd;
    const h = ball(0.15, COL.pig, 0, 0, 0); hd.add(h); const sn = cyl(0.065, 0.07, 0.07, 0xe0897f, 0, -0.02, 0.16); sn.rotation.x = Math.PI / 2; hd.add(sn); for (const x of [-1, 1]) { const n = ball(0.013, 0x7a3a36, x * 0.025, -0.02, 0.195); hd.add(n, ball(0.026, 0xffffff, x * 0.065, 0.055, 0.125), ball(0.014, 0x14100e, x * 0.066, 0.056, 0.147)); const e = prop(new THREE.ConeGeometry(0.05, 0.1, 10), 0xe0897f); e.position.set(x * 0.09, 0.14, 0); e.rotation.set(0.5, 0, -x * 0.5); hd.add(e); }
    for (const [x, z] of [[-0.11, 0.17], [0.11, 0.17], [-0.11, -0.17], [0.11, -0.17]]) g.add(cyl(0.04, 0.045, 0.2, 0xe0897f, x, 0.1, z, 12)); const tl = prop(new THREE.TorusGeometry(0.035, 0.012, 8, 18, 5), 0xe0897f); tl.position.set(0, 0.36, -0.33); tl.rotation.y = 1.2; g.add(tl); g.scale.setScalar(s); return g;
  }

  // ---------- casa de entramado: fachada hacia +z, piso volado, tejado a dos aguas ----------
  function house(w, seed, { door = true, shop = null, h1 = 2.3, h2 = 2.0 } = {}) {
    const g = grp(), R = rng(seed), pl = [0xeee2c6, 0xe6cfa2, 0xf2ead8, 0xdcc3a0][seed % 4], tb = [COL.timber, 0x3a2820, 0x5a3a26][seed % 3], d = 3, j = 0.32;
    g.add(slab(w, h1, d, seed % 3 === 1 ? 0xa8664a : pl, 0, h1 / 2, -d / 2)); g.add(slab(w + 0.06, h2, d, pl, 0, h1 + h2 / 2, -d / 2 + j));
    const b = (bw, bh, x, y, z, r = 0) => { const m = box(bw, bh, 0.09, tb, x, y, z); m.rotation.z = r; g.add(m); };
    b(w + 0.14, 0.17, 0, h1, j + 0.02); b(w + 0.1, 0.13, 0, h1 + h2 - 0.04, j + 0.02); for (const x of [-w / 2 + 0.06, 0, w / 2 - 0.06]) b(0.13, h2, x, h1 + h2 / 2, j + 0.02);
    for (const x of [-w / 2 + 0.06, w / 2 - 0.06]) b(0.14, h1, x, h1 / 2, 0.02); b(0.1, w * 0.36, -w * 0.25, h1 + 0.32, j + 0.02, 0.95); b(0.1, w * 0.36, w * 0.25, h1 + 0.32, j + 0.02, -0.95);
    for (let i = 0; i < 4; i++) g.add(box(0.1, 0.12, 0.34, tb, -w / 2 + 0.2 + i * (w - 0.4) / 3, h1 - 0.13, 0.15));
    const win = (x, y, z, ww = 0.55, hh = 0.62) => { g.add(box(ww + 0.12, hh + 0.12, 0.07, tb, x, y, z), box(ww, hh, 0.07, 0x9fc0c8, x, y, z + 0.02)); for (let i = -1; i <= 1; i++) { const a = box(0.022, hh, 0.03, 0x3a3028, x + i * ww / 4, y, z + 0.06); g.add(a); } g.add(box(ww, 0.022, 0.03, 0x3a3028, x, y, z + 0.06), box(ww + 0.2, 0.06, 0.16, tb, x, y - hh / 2 - 0.08, z + 0.05)); };
    win(-w * 0.25, h1 + h2 * 0.58, j + 0.02); win(w * 0.25, h1 + h2 * 0.58, j + 0.02); if (!shop) { win(w * 0.24, h1 * 0.56, 0.02, 0.6, 0.7); if (door) g.add(box(0.8, 1.66, 0.08, [0x5f3a22, 0x3f5a4a, 0x7a3a30][seed % 3], -w * 0.2, 0.83, 0.03), ball(0.035, COL.iron, -w * 0.2 + 0.28, 0.85, 0.1)); }
    const sh = new THREE.Shape(); const hw = w / 2 + 0.2, rh = w * 0.62; sh.moveTo(-hw + 0.2, 0); sh.lineTo(hw - 0.2, 0); sh.lineTo(0, rh - 0.18); sh.closePath();
    const gb = prop(new THREE.ExtrudeGeometry(sh, { depth: d - 0.1, bevelEnabled: false }), pl); gb.position.set(0, h1 + h2, -d + j); g.add(gb); b(0.1, rh * 0.86, 0, h1 + h2 + rh * 0.4, j); win(0.0, h1 + h2 + rh * 0.3, j, 0.36, 0.4);
    const ang = Math.atan2(rh, hw), L = Math.hypot(rh, hw) + 0.16; for (const s of [-1, 1]) { const r = box(L, 0.13, d + 0.5, [0x8f4a34, 0x7a4436, 0x9a5a3c][seed % 3], s * hw / 2, h1 + h2 + rh / 2 + 0.05, -d / 2 + j); r.rotation.z = -s * ang; g.add(r); }
    const cx = (R() < 0.5 ? -1 : 1) * w * 0.28; g.add(box(0.4, 1.3, 0.4, 0xa8573c, cx, h1 + h2 + rh * 0.72, -1.5), box(0.48, 0.12, 0.48, 0x7a3f2c, cx, h1 + h2 + rh * 0.72 + 0.66, -1.5)); g.chimney = [cx, h1 + h2 + rh * 0.72 + 0.8, -1.5];
    return g;
  }
  return { prop, at, box, slab, cyl, ball, cap, tube, grp, plane, wall, glow, tex, label, cup, tankard, stamp, toast, bread, cheese, pie, gear, steam, stream, drops, folk, you, plump, pose, look, hold, upright, face, pig, house, people, hatWide, noseEars, softBox };
}
