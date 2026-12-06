// "What If You Were Cold-Blooded Like a Reptile?" — world for the shots in shots.json.
// build() once, update(t, shot) per frame. Everything is a pure function of t (seeded rng, no deltas, no state between frames).
// Six places, 100 m apart: kitchen (x 0), bedroom (100), lizard rock (200), calendar (300), dusk outside (400), lab (500).
import { rng, sky as kitSky } from '/engine/kit.js';

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

const zoneOf = n => ([1, 2, 13, 15, 22, 24, 25].includes(n) ? 'kitchen' : n === 10 ? 'rock' : n === 14 ? 'calendar'
  : n === 16 ? 'dusk' : n >= 19 && n <= 21 ? 'lab' : 'bedroom');
// bedroom light by shot: cold winter morning, sun at the window, night, warm morning
const bedState = n => (n >= 11 && n <= 12 ? 'sun' : n === 17 || n === 18 ? 'night' : n === 23 ? 'warm' : 'cold');

// thermal-camera palette (iron): 0 = cold deep blue ... 1 = hot yellow
const IRON = [[0, [0.02, 0.03, 0.22]], [0.22, [0.1, 0.18, 0.85]], [0.42, [0.5, 0.1, 0.7]], [0.6, [0.92, 0.14, 0.25]], [0.78, [1, 0.52, 0.06]], [1, [1, 0.96, 0.6]]];
function iron(k) {
  k = clamp(k);
  for (let i = 1; i < IRON.length; i++) if (k <= IRON[i][0]) return mix3(IRON[i - 1][1], IRON[i][1], (k - IRON[i - 1][0]) / (IRON[i][0] - IRON[i - 1][0]));
  return IRON[IRON.length - 1][1];
}

// ---------- canvas textures ----------
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(THREE, c, repeat = [1, 1]) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8;
  return t;
}
function noiseTex(THREE, rand, base, spots, n, repeat) {
  const c = canvas(512, 512), g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < n; i++) { g.fillStyle = spots[Math.floor(rand() * spots.length)]; g.globalAlpha = 0.08 + rand() * 0.2; g.fillRect(rand() * 512, rand() * 512, 2 + rand() * 10, 2 + rand() * 10); }
  return tex(THREE, c, repeat);
}
function woodTex(THREE, rand, base = '#8a5a34', repeat = [4, 4]) {
  const c = canvas(512, 512), g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 180; i++) { g.fillStyle = rand() < 0.5 ? 'rgba(40,20,5,0.12)' : 'rgba(200,150,90,0.1)'; g.fillRect(0, rand() * 512, 512, 1 + rand() * 4); }
  for (let y = 0; y < 512; y += 64) { g.fillStyle = 'rgba(30,15,5,0.35)'; g.fillRect(0, y, 512, 2); }
  return tex(THREE, c, repeat);
}
function tileTex(THREE) {
  const c = canvas(256, 256), g = c.getContext('2d');
  g.fillStyle = '#d9d2c3'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#b9b1a1'; for (let i = 0; i <= 256; i += 64) { g.fillRect(i - 1, 0, 2, 256); g.fillRect(0, i - 1, 256, 2); }
  return tex(THREE, c, [10, 10]);
}
function scaleTex(THREE, rand) { // lizard skin: olive with darker scales and pale bands
  const c = canvas(512, 512), g = c.getContext('2d');
  g.fillStyle = '#5f6d33'; g.fillRect(0, 0, 512, 512);
  for (let b = 0; b < 6; b++) { g.fillStyle = 'rgba(190,180,110,0.12)'; g.fillRect(0, b * 86 + 20, 512, 18); }
  for (let y = 0; y < 512; y += 9) for (let x = (y / 9) % 2 ? 4.5 : 0; x < 512; x += 9) {
    const v = rand(); g.fillStyle = v < 0.15 ? 'rgba(25,30,10,0.55)' : v < 0.3 ? 'rgba(150,150,70,0.4)' : 'rgba(40,45,15,0.25)';
    g.beginPath(); g.arc(x, y, 3.6, 0, TAU); g.fill();
  }
  return tex(THREE, c, [5, 5]);
}
function eyeTex(THREE) {
  const c = canvas(256, 256), g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  gr.addColorStop(0, '#f2c14a'); gr.addColorStop(0.7, '#b8741a'); gr.addColorStop(1, '#4a2a08');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#080604'; g.beginPath(); g.ellipse(128, 128, 14, 90, 0, 0, TAU); g.fill(); // slit pupil
  return tex(THREE, c);
}
function shadowTex(THREE) {
  const c = canvas(128, 128), g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); return t;
}
function lcdTex(THREE, big, small) {
  const c = canvas(512, 360), g = c.getContext('2d');
  g.fillStyle = '#26282b'; g.fillRect(0, 0, 512, 360);
  g.fillStyle = '#b9c8a8'; g.fillRect(24, 24, 464, 312);
  g.fillStyle = '#1b2414'; g.textAlign = 'center';
  g.font = '700 46px "Helvetica Neue",Arial'; g.fillText(small, 256, 92);
  g.font = '700 170px "Helvetica Neue",Arial'; g.fillText(big, 256, 270);
  return tex(THREE, c);
}
function cardTex(THREE, n) {
  const c = canvas(300, 340), g = c.getContext('2d');
  g.fillStyle = '#fbf7ee'; g.fillRect(0, 0, 300, 340);
  g.fillStyle = '#c43b2e'; g.fillRect(0, 0, 300, 70);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 48px "Helvetica Neue",Arial'; g.fillText('DAY', 150, 52);
  g.fillStyle = '#222'; g.font = '700 190px "Helvetica Neue",Arial'; g.fillText(String(n), 150, 290);
  return tex(THREE, c);
}
function clockTex(THREE) {
  const c = canvas(256, 256), g = c.getContext('2d');
  g.fillStyle = '#f4f1e8'; g.beginPath(); g.arc(128, 128, 124, 0, TAU); g.fill();
  g.fillStyle = '#222'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 30px "Helvetica Neue",Arial';
  for (let i = 1; i <= 12; i++) { const a = i / 12 * TAU; g.fillText(String(i), 128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); }
  return tex(THREE, c);
}

// ---------- models ----------
function makeHand(THREE, skin, sleeve) {
  const g = new THREE.Group(), cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 12);
  const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), skin); palm.scale.set(0.046, 0.017, 0.052); g.add(palm);
  const fingers = [];
  [[-0.03, 0.036, 0.032], [-0.01, 0.042, 0.036], [0.01, 0.04, 0.034], [0.03, 0.032, 0.028]].forEach(([x, l1, l2]) => {
    const base = new THREE.Group(); base.position.set(x, 0, -0.045);
    const s1 = new THREE.Mesh(cap(0.0085, l1), skin); s1.rotation.x = Math.PI / 2; s1.position.z = -l1 / 2; base.add(s1);
    const joint = new THREE.Group(); joint.position.z = -l1; base.add(joint);
    const s2 = new THREE.Mesh(cap(0.008, l2), skin); s2.rotation.x = Math.PI / 2; s2.position.z = -l2 / 2; joint.add(s2);
    g.add(base); fingers.push({ base, joint });
  });
  const thumb = new THREE.Group(); thumb.position.set(-0.044, -0.004, -0.005); thumb.rotation.y = 0.75;
  const t1 = new THREE.Mesh(cap(0.01, 0.045), skin); t1.rotation.x = Math.PI / 2; t1.position.z = -0.025; thumb.add(t1); g.add(thumb);
  const arm = new THREE.Mesh(cap(0.026, 0.12), skin); arm.rotation.x = Math.PI / 2; arm.position.z = 0.1; g.add(arm);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, 0.3, 20), sleeve); cuff.rotation.x = Math.PI / 2; cuff.position.z = 0.3; g.add(cuff);
  g.userData.curl = c => fingers.forEach(f => { f.base.rotation.x = -c * 1.35; f.joint.rotation.x = -c * 1.6; });
  return g;
}

function makePlate(THREE, M, rand) {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.018, 40), M.plate); plate.position.y = 0.009; g.add(plate);
  const food = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), rand() < 0.5 ? M.stew : M.pasta);
  food.scale.set(0.075, 0.025, 0.065); food.position.y = 0.022; g.add(food);
  for (let i = 0; i < 3; i++) {
    const v = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), M.greens);
    v.position.set((rand() - 0.5) * 0.08, 0.035, (rand() - 0.5) * 0.07); g.add(v);
  }
  return g;
}

function makeLizard(THREE, M, bodyPitch, withBody = true) {
  const root = new THREE.Group(), S = (sx, sy, sz, mat = M.lizard) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mat); m.scale.set(sx, sy, sz); return m; };
  const head = S(0.085, 0.066, 0.16); root.add(head);
  const snout = S(0.058, 0.04, 0.13); snout.position.set(0, -0.012, 0.15); root.add(snout);
  const jaw = S(0.072, 0.024, 0.16, M.belly); jaw.position.set(0, -0.045, 0.08); root.add(jaw);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.004, 6, 30, Math.PI), M.dark);
  mouth.rotation.set(Math.PI / 2, 0, Math.PI); mouth.scale.set(0.72, 2.3, 1); mouth.position.set(0, -0.03, 0.11); root.add(mouth);
  const lids = [];
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 24, 16), M.eye); eye.position.set(sx * 0.068, 0.03, 0.035); eye.rotation.y = sx * 1.1; eye.scale.setScalar(0.8); root.add(eye);
    const brow = S(0.03, 0.017, 0.045); brow.position.set(sx * 0.064, 0.05, 0.03); root.add(brow);
    const lid = S(0.027, 0.027, 0.027); lid.position.copy(eye.position); root.add(lid); lids.push(lid);
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), M.dark); nostril.position.set(sx * 0.02, 0.012, 0.27); root.add(nostril);
  }
  const body = new THREE.Group(); body.position.set(0, -0.02, -0.15); body.rotation.x = bodyPitch; root.add(body);
  if (withBody) {
    const neck = S(0.075, 0.06, 0.16); neck.position.set(0, -0.02, -0.05); body.add(neck);
    const torso = S(0.15, 0.1, 0.45); torso.position.set(0, -0.06, -0.4); body.add(torso);
    const belly = S(0.12, 0.06, 0.38, M.belly); belly.position.set(0, -0.13, -0.4); body.add(belly);
    for (const [z, sx] of [[-0.2, -1], [-0.2, 1], [-0.62, -1], [-0.62, 1]]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.15, 6, 12), M.lizard);
      leg.position.set(sx * 0.17, -0.12, z); leg.rotation.z = sx * 0.9; body.add(leg);
      const foot = S(0.05, 0.015, 0.06); foot.position.set(sx * 0.25, -0.19, z + 0.03); body.add(foot);
    }
    const tail = new THREE.CatmullRomCurve3([[0, -0.07, -0.75], [0.05, -0.1, -1.05], [0.25, -0.15, -1.35], [0.5, -0.17, -1.5]].map(p => new THREE.Vector3(...p)));
    const tg = new THREE.TubeGeometry(tail, 40, 0.055, 14), pos = tg.attributes.position; // taper toward the tip
    for (let i = 0; i < pos.count; i++) {
      const ring = Math.floor(i / 15) / 40, p = tail.getPointAt(Math.min(1, ring)), k = 1 - ring * 0.85;
      pos.setXYZ(i, p.x + (pos.getX(i) - p.x) * k, p.y + (pos.getY(i) - p.y) * k, p.z + (pos.getZ(i) - p.z) * k);
    }
    body.add(new THREE.Mesh(tg, M.lizard));
    for (let i = 0; i < 9; i++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 6), M.dark);
      sp.position.set(0, 0.07 - Math.abs(i - 3) * 0.006, -0.08 - i * 0.08); sp.rotation.x = -0.3; body.add(sp);
    }
  }
  root.userData.blink = b => lids.forEach(l => { l.scale.y = 0.027 * b + 0.0001; l.visible = b > 0.02; });
  return root;
}

function makeBrain(THREE, mat) {
  const geo = new THREE.SphereGeometry(1, 96, 64), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { // folds: sum of sines along the surface, a groove down the middle
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const fold = 0.045 * Math.sin(17 * x + 5 * Math.sin(9 * z)) * Math.sin(15 * y + 4 * Math.sin(11 * x)) + 0.025 * Math.sin(23 * z + 7 * y);
    const groove = 1 - 0.16 * Math.exp(-((x / 0.08) ** 2)) * smooth(-0.3, 0.6, y);
    const r = (1 + fold) * groove;
    p.setXYZ(i, x * r, y * r * (y < -0.3 ? 0.85 : 1), z * r);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.scale.set(0.072, 0.06, 0.088);
  const g = new THREE.Group(); g.add(m);
  return g;
}

function makeFigure(THREE, mat) {
  const g = new THREE.Group(), add = (geo, p, r = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); g.add(m); return m; };
  const head = add(new THREE.SphereGeometry(0.11, 32, 24), [0, 1.62, 0]); head.scale.set(1, 1.15, 1.05);
  add(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 16), [0, 1.47, 0]);
  const torso = add(new THREE.CapsuleGeometry(0.17, 0.42, 8, 20), [0, 1.13, 0]); torso.scale.set(1, 1, 0.62);
  for (const sx of [-1, 1]) {
    add(new THREE.CapsuleGeometry(0.045, 0.55, 6, 12), [sx * 0.24, 1.08, 0], [0, 0, sx * 0.1]);
    add(new THREE.CapsuleGeometry(0.065, 0.7, 6, 12), [sx * 0.09, 0.45, 0]);
  }
  g.userData.head = head;
  return g;
}

export function build({ THREE, scene, renderer, shots, counterAt }) {
  const rand = rng(4242);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const at = pre => shots.find(s => s.id.startsWith(pre));

  // ----- materials -----
  const std = (color, rough = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
  const M = {
    plate: std('#f4f2ec', 0.35), stew: std('#9c5a2c', 0.6), pasta: std('#e3b04b', 0.6), greens: std('#4f8a2e', 0.7),
    lizard: std('#ffffff', 0.55, { map: scaleTex(THREE, rand) }), belly: std('#c9bf88', 0.7), dark: std('#1d1f12', 0.6),
    eye: std('#ffffff', 0.15, { map: eyeTex(THREE) }), skin: std('#d9a184', 0.55), sleeve: std('#5d6f8f', 0.9),
    wood: std('#ffffff', 0.7, { map: woodTex(THREE, rand) }), tableWood: std('#ffffff', 0.6, { map: woodTex(THREE, rand, '#9b6a3e', [2, 1]) }),
    cream: std('#efe4cf'), tiles: std('#ffffff', 0.5, { map: tileTex(THREE) }), cabinet: std('#6f8f7b', 0.6), counter: std('#d8d5cf', 0.4),
    wallBed: std('#cfd6de'), duvet: std('#e8ecf2', 0.95), pillow: std('#f6f6f2', 0.95), bedFrame: std('#7a5a40', 0.7),
    snow: std('#f2f6fb', 0.95), tree: std('#3b3029', 0.9), glass: new THREE.MeshStandardMaterial({ color: '#a9c4dd', roughness: 0.05, transparent: true, opacity: 0.18, depthWrite: false }),
    frame: std('#f3f3f0', 0.5), plastic: std('#e9e9e6', 0.4), black: std('#1a1a1a', 0.5),
    rock: std('#ffffff', 0.95, { map: noiseTex(THREE, rand, '#8a7a66', ['#5a4c3c', '#b8a88f', '#6e5f4c'], 2500, [2, 2]) }),
    sand: std('#ffffff', 1, { map: noiseTex(THREE, rand, '#d7b98a', ['#b8956a', '#e8cfa3'], 3000, [30, 30]) }),
    paper: std('#ffffff', 0.9), labWall: std('#d9d6d0'), labFloor: std('#bdbab4', 0.6),
    ghost: new THREE.MeshStandardMaterial({ color: '#9fc0dc', roughness: 0.3, transparent: true, opacity: 0.28, depthWrite: false }),
    brain: std('#e3949e', 0.45, { emissive: '#ff6a5a', emissiveIntensity: 0 }),
    barFill: std('#ff8a1e', 0.4, { emissive: '#ff6a00', emissiveIntensity: 0.6 }), houses: std('#5b5047', 0.9),
    window: new THREE.MeshBasicMaterial({ color: '#ffb85a' }), ribbon: std('#ff8a1e', 0.5, { emissive: '#a04000', emissiveIntensity: 0.4 }),
  };
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex(THREE), transparent: true, depthWrite: false });
  const blob = (w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), shadowMat); m.rotation.x = -Math.PI / 2; return m; };
  const box = (w, h, d, mat, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(...p); return m; };

  // ----- lights and sky (counts never change) -----
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
  const key = new THREE.DirectionalLight(0xffffff, 1);
  const lamp = new THREE.PointLight(0xffc27a, 0, 5, 1.5);
  const skyDome = kitSky(THREE);
  scene.add(hemi, key, key.target, lamp, skyDome);
  const setSky = (top, mid, low) => { const u = skyDome.material.uniforms; u.top.value.set(...top); u.mid.value.set(...mid); u.low.value.set(...low); };

  // ----- hand (the spine of the film): one model, moved per shot -----
  const handSkin = M.skin, handHot = new THREE.MeshLambertMaterial();
  const hand = makeHand(THREE, handSkin, M.sleeve);
  const handShadow = blob(0.16, 0.34);
  scene.add(hand, handShadow);
  const handMeshes = []; hand.traverse(o => { if (o.isMesh && o.material === handSkin) handMeshes.push(o); });

  // ----- thermal registry: meshes that can switch to a flat thermal color -----
  const thermal = [];
  const reg = (obj, temp, all = false) => obj.traverse(o => { if (o.isMesh && (all || !o.material.transparent)) thermal.push({ o, std: o.material, hot: new THREE.MeshLambertMaterial(), temp }); });

  // ===== kitchen (x 0) =====
  const kitchen = new THREE.Group(); scene.add(kitchen);
  kitchen.add(box(5, 0.02, 6, M.tiles, [0, -0.01, -0.4]));
  kitchen.add(box(5, 2.8, 0.1, M.cream, [0, 1.4, -3.2]), box(0.1, 2.8, 6, M.cream, [-2.5, 1.4, -0.4]), box(0.1, 2.8, 6, M.cream, [2.5, 1.4, -0.4]), box(5, 2.8, 0.1, M.cream, [0, 1.4, 2.5]));
  kitchen.add(box(5, 0.1, 6, M.cream, [0, 2.8, -0.4]));
  kitchen.add(box(3.2, 0.9, 0.6, M.cabinet, [0.3, 0.45, -2.85]), box(3.3, 0.04, 0.64, M.counter, [0.3, 0.92, -2.85]), box(3.2, 0.7, 0.35, M.cabinet, [0.3, 1.95, -3.0]));
  kitchen.add(box(1.6, 0.04, 0.9, M.tableWood, [0, 0.73, -1.3]));
  for (const [x, z] of [[-0.72, -0.9], [0.72, -0.9], [-0.72, -1.7], [0.72, -1.7]]) kitchen.add(box(0.05, 0.71, 0.05, M.tableWood, [x, 0.355, z]));
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 32, 1, true), std('#2f3a33', 0.5, { side: THREE.DoubleSide })); shade.position.set(0, 1.75, -1.3);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff1c8' })); bulb.position.set(0, 1.67, -1.3);
  kitchen.add(shade, bulb, box(0.01, 1.0, 0.01, M.black, [0, 2.3, -1.3]));
  const mat1 = box(0.36, 0.004, 0.3, std('#b4472f', 0.9), [-0.25, 0.752, -1.25]), mat2 = box(0.36, 0.004, 0.3, std('#3f6f8a', 0.9), [0.25, 0.752, -1.3]);
  kitchen.add(mat1, mat2);
  const tower = new THREE.Group(); tower.position.set(-0.25, 0.754, -1.25);
  for (let i = 0; i < 10; i++) { const p = makePlate(THREE, M, rand); p.position.y = i * 0.045; p.rotation.y = rand() * TAU; p.position.x = (rand() - 0.5) * 0.012; tower.add(p); }
  const towerShadow = blob(0.38, 0.38); towerShadow.position.set(-0.25, 0.757, -1.25);
  const onePlate = makePlate(THREE, M, rand); onePlate.position.set(0.25, 0.754, -1.3);
  const lizK = makeLizard(THREE, M, -0.65); lizK.position.set(0.27, 0.86, -1.72); lizK.scale.setScalar(1.3);
  const lizKShadow = blob(0.45, 0.4); lizKShadow.position.set(0.27, 0.756, -1.6);
  kitchen.add(tower, towerShadow, onePlate, lizK, lizKShadow);

  // ===== bedroom (x 100) =====
  const bedroom = new THREE.Group(); scene.add(bedroom);
  const room = new THREE.Group(); bedroom.add(room);
  room.add(box(3.2, 0.02, 4.2, M.wood, [100.1, -0.01, -0.5]), box(3.2, 0.1, 4.2, M.wallBed, [100.1, 2.65, -0.5]));
  room.add(box(0.1, 2.6, 4.2, M.wallBed, [98.5, 1.3, -0.5]), box(0.1, 2.6, 4.2, M.wallBed, [101.65, 1.3, -0.5]), box(3.2, 2.6, 0.1, M.wallBed, [100.1, 1.3, 1.55]));
  // back wall with a window hole (x 99.5..100.5, y 1.0..2.1)
  room.add(box(1.0, 1.0, 0.1, M.wallBed, [99.0, 0.5, -2.55]), box(1.15, 1.0, 0.1, M.wallBed, [101.08, 0.5, -2.55]), box(1.0, 1.0, 0.1, M.wallBed, [100, 0.5, -2.55]));
  room.add(box(1.0, 2.6, 0.1, M.wallBed, [99.0, 1.3, -2.55]), box(1.15, 2.6, 0.1, M.wallBed, [101.08, 1.3, -2.55]), box(1.0, 0.55, 0.1, M.wallBed, [100, 2.375, -2.55]));
  room.add(box(1.04, 0.04, 0.12, M.frame, [100, 1.0, -2.55]), box(1.04, 0.04, 0.12, M.frame, [100, 2.1, -2.55]), box(0.04, 1.12, 0.12, M.frame, [99.5, 1.55, -2.55]), box(0.04, 1.12, 0.12, M.frame, [100.5, 1.55, -2.55]));
  room.add(box(0.025, 1.1, 0.06, M.frame, [100, 1.55, -2.55]), box(1.0, 0.025, 0.06, M.frame, [100, 1.55, -2.55]));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.1), M.glass); glass.position.set(100, 1.55, -2.53); bedroom.add(glass);
  // dresser under the window, alarm clock on it
  room.add(box(1.6, 0.98, 0.4, M.bedFrame, [100.1, 0.49, -2.3]), box(1.64, 0.03, 0.44, M.wood, [100.1, 0.995, -2.3]));
  const clock = new THREE.Group(); clock.position.set(99.72, 1.1, -2.32);
  const cBody = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 32), std('#c4473a', 0.4)); cBody.rotation.x = Math.PI / 2;
  const cFace = new THREE.Mesh(new THREE.CircleGeometry(0.075, 32), std('#ffffff', 0.6, { map: clockTex(THREE) })); cFace.position.z = 0.026;
  const hHour = box(0.008, 0.04, 0.004, M.black, [0, 0, 0.03]); hHour.geometry.translate(0, 0.02, 0); hHour.rotation.z = -7 / 12 * TAU;
  const hMin = box(0.006, 0.06, 0.004, M.black, [0, 0, 0.032]); hMin.geometry.translate(0, 0.03, 0);
  const hSec = box(0.003, 0.065, 0.003, std('#d22', 0.5), [0, 0, 0.034]); hSec.geometry.translate(0, 0.03, 0);
  for (const sx of [-1, 1]) { const bell = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 10, 0, TAU, 0, Math.PI / 2), M.plastic); bell.position.set(sx * 0.055, 0.08, 0); bell.rotation.z = -sx * 0.5; clock.add(bell); }
  clock.add(cBody, cFace, hHour, hMin, hSec); room.add(clock);
  // bed: you lie with your head at z ~0.2, looking toward -z
  room.add(box(1.6, 0.3, 2.2, M.bedFrame, [100.15, 0.2, -0.2]), box(1.5, 0.18, 2.1, M.pillow, [100.15, 0.43, -0.2]), box(1.6, 1.0, 0.08, M.bedFrame, [100.15, 0.6, 0.9]));
  const duvet = box(1.56, 0.07, 1.45, M.duvet, [100.15, 0.535, -0.5]); room.add(duvet);
  const pillow = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), M.pillow); pillow.scale.set(0.42, 0.08, 0.22); pillow.position.set(100.05, 0.56, 0.55); room.add(pillow);
  room.add(box(0.45, 0.55, 0.4, M.bedFrame, [99.1, 0.275, 0.6]));
  const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.18, 24), std('#f1e3c6', 0.8, { emissive: '#ffb860', emissiveIntensity: 0 }));
  lampShade.position.set(99.1, 0.8, 0.6); room.add(lampShade, box(0.02, 0.2, 0.02, M.black, [99.1, 0.62, 0.6]));
  // weather station on the right wall
  const station = new THREE.Group(); station.position.set(101.595, 1.52, -1.5); station.rotation.y = -Math.PI / 2;
  station.add(box(0.34, 0.26, 0.025, M.plastic, [0, 0, 0]));
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.21), new THREE.MeshBasicMaterial({ map: lcdTex(THREE, '64°F', 'INDOOR') })); lcd.position.z = 0.014; station.add(lcd);
  room.add(station);
  reg(room, 0.2);
  // per-object thermal temperatures: glass and walls colder, bed a hair warmer
  thermal.forEach(e => { if (e.o.material === M.wallBed) e.temp = 0.12; if (e.o.material === M.wood || e.o.material === M.bedFrame) e.temp = 0.16; if (e.o === duvet || e.o === pillow) e.temp = 0.24; });
  // handheld thermometer (P08)
  const probe = new THREE.Group();
  probe.add(box(0.05, 0.016, 0.15, M.plastic, [0, 0, 0]), box(0.006, 0.006, 0.09, std('#b8b8b8', 0.3, { metalness: 0.8 }), [0, 0, -0.12]));
  const probeLcd = new THREE.Mesh(new THREE.PlaneGeometry(0.042, 0.03), new THREE.MeshBasicMaterial({ map: lcdTex(THREE, '64°F', 'BODY') })); probeLcd.rotation.x = -Math.PI / 2; probeLcd.position.set(0, 0.0085, 0.02); probe.add(probeLcd);
  bedroom.add(probe);
  // outside the window: snow, trees, falling flakes
  const outside = new THREE.Group(); bedroom.add(outside);
  outside.add(box(60, 0.05, 40, M.snow, [100, -0.1, -23]));
  for (let i = 0; i < 26; i++) {
    const x = 100 + (rand() - 0.5) * 40, z = -6 - rand() * 25, h = 3 + rand() * 4;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, h, 8), M.tree); tr.position.set(x, h / 2, z); outside.add(tr);
    for (let b = 0; b < 4; b++) { const br = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.05, h * 0.4, 6), M.tree); br.position.set(x, h * (0.45 + b * 0.12), z); br.rotation.z = (rand() - 0.5) * 2; outside.add(br); }
  }
  const NF = 700, flakeSeed = Array.from({ length: NF }, () => [100 + (rand() - 0.5) * 8, rand() * 5, -3 - rand() * 10, rand() * TAU]);
  const flakeGeo = new THREE.BufferGeometry(); flakeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NF * 3), 3));
  const flakes = new THREE.Points(flakeGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.035 })); flakes.frustumCulled = false; outside.add(flakes);
  const sunPatch = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.36), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
  sunPatch.rotation.x = -Math.PI / 2; sunPatch.position.set(100.15, 1.013, -2.3); bedroom.add(sunPatch);
  // your reflection in the night window (P18)
  const reflection = new THREE.Group(); reflection.position.set(100, 0, -2.85);
  const refMat = new THREE.MeshBasicMaterial({ color: '#8fa6c8', transparent: true, opacity: 0.3, depthWrite: false });
  const rHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), refMat); rHead.position.y = 1.6; rHead.scale.set(1, 1.15, 1);
  const rBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.3, 6, 16), refMat); rBody.position.y = 1.2; rBody.scale.set(1.15, 1, 0.5);
  reflection.add(rHead, rBody); bedroom.add(reflection);

  // ===== lizard rock (x 200) =====
  const rockZone = new THREE.Group(); scene.add(rockZone);
  rockZone.add(box(80, 0.05, 80, M.sand, [200, -0.03, -20]));
  const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), M.rock); rock.scale.set(0.95, 0.5, 1.3); rock.position.set(200, 0.1, -0.35); rockZone.add(rock);
  for (let i = 0; i < 14; i++) { const r = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2 + rand() * 0.6, 1), M.rock); r.position.set(200 + (rand() - 0.5) * 18, 0, -3 - rand() * 14); rockZone.add(r); }
  const lizR = makeLizard(THREE, M, 0.08); lizR.position.set(200.05, 0.8, 0.2); lizR.rotation.y = 0.35; rockZone.add(lizR);

  // ===== calendar (x 300) =====
  const cal = new THREE.Group(); scene.add(cal);
  cal.add(box(6, 0.02, 4, M.tiles, [300, -0.01, -0.5]), box(6, 2.8, 0.1, M.cream, [300, 1.4, -1.8]));
  cal.add(box(3.4, 0.04, 1.0, M.tableWood, [300, 0.73, -0.9]));
  const cards = [];
  for (let i = 0; i < 7; i++) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.34), std('#ffffff', 0.8, { map: cardTex(THREE, i + 1) }));
    c.position.set(298.8 + i * 0.4, 0.93, -1.1); c.rotation.x = -0.22; cal.add(c); cards.push(c);
    const back = box(0.3, 0.34, 0.01, M.paper, [298.8 + i * 0.4, 0.93, -1.106]); back.rotation.x = -0.22; cal.add(back);
  }
  const calPlate = makePlate(THREE, M, rand); calPlate.position.set(298.8, 0.754, -0.72); cal.add(calPlate);
  const ribbon = box(1, 0.004, 0.05, M.ribbon, [0, 0.756, -0.84]); ribbon.geometry.translate(0.5, 0, 0); cal.add(ribbon);

  // ===== dusk outside (x 400) =====
  const dusk = new THREE.Group(); scene.add(dusk);
  dusk.add(box(400, 0.05, 400, M.snow, [400, -0.03, -150]));
  const winMats = [];
  for (let i = 0; i < 9; i++) {
    const x = 400 + (i - 4) * 9 + (rand() - 0.5) * 3, z = -35 - rand() * 30, w = 5 + rand() * 3, h = 3 + rand() * 2;
    dusk.add(box(w, h, 5, M.houses, [x, h / 2, z]));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.75, 2, 4), M.houses); roof.position.set(x, h + 1, z); roof.rotation.y = Math.PI / 4; roof.scale.z = 0.7; dusk.add(roof);
    for (let k = 0; k < 2; k++) {
      const wm = new THREE.MeshBasicMaterial({ color: '#ffb85a' }); winMats.push({ m: wm, on: rand() });
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.9), wm); win.position.set(x + (k - 0.5) * w * 0.45, h * 0.5, z + 2.51); dusk.add(win);
    }
  }
  for (let i = 0; i < 30; i++) { const h = 4 + rand() * 6, tr = new THREE.Mesh(new THREE.ConeGeometry(1 + rand(), h, 7), std('#26302a', 0.9)); tr.position.set(400 + (rand() - 0.5) * 120, h / 2, -70 - rand() * 60); dusk.add(tr); }
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(7, 32, 16), new THREE.MeshBasicMaterial({ color: '#ffd08a' })); dusk.add(sunDisc);

  // ===== lab (x 500) =====
  const lab = new THREE.Group(); scene.add(lab);
  lab.add(box(8, 0.02, 8, M.labFloor, [500, -0.01, 0]), box(8, 4, 0.1, M.labWall, [500, 2, -1.6]));
  const figure = makeFigure(THREE, M.ghost); figure.position.x = 500; lab.add(figure);
  reg(figure, 0.5, true); // the ghost figure turns opaque in thermal
  const figThermal = thermal.filter(e => figure.getObjectById(e.o.id));
  const brain = makeBrain(THREE, M.brain); lab.add(brain);
  const bar = new THREE.Group(); bar.position.set(500.28, 1.38, 0.02);
  const barFrame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.05, 0.48, 0.05)), new THREE.LineBasicMaterial({ color: '#333' })); barFrame.position.y = 0.24;
  const barFill = box(0.044, 1, 0.044, M.barFill, [0, 0, 0]); barFill.geometry.translate(0, 0.5, 0);
  bar.add(barFrame, barFill); lab.add(bar);
  const lizLab = makeLizard(THREE, M, 0, false); lizLab.position.set(500.17, 1.58, 0.05); lizLab.rotation.y = -0.6; lizLab.scale.setScalar(1.1);
  const pedestal = box(0.26, 1.48, 0.26, M.plastic, [500.17, 0.74, -0.05]);
  lab.add(lizLab, pedestal);

  const zones = { kitchen, bedroom, rock: rockZone, calendar: cal, dusk, lab };
  const zoneX = { kitchen: 0, bedroom: 100, rock: 200, calendar: 300, dusk: 400, lab: 500 };
  const tmpC = new THREE.Color();
  const heat = (m, k) => { m.color.setRGB(...iron(k), THREE.SRGBColorSpace); m.emissive.copy(m.color).multiplyScalar(0.3); }; // shaded but glowing
  const setHot = (e, k) => { e.o.material = e.hot; heat(e.hot, k); };

  return {
    update(t, shot) {
      const n = +shot.id.slice(1, 3), p = clamp(shot.t / (shot.end - shot.start)), zone = zoneOf(n);
      for (const [k, g] of Object.entries(zones)) g.visible = k === zone;
      const zx = zoneX[zone];

      // reset everything that some shot changes
      thermal.forEach(e => { e.o.material = e.std; });
      handMeshes.forEach(m => { m.material = handSkin; });
      hand.visible = handShadow.visible = false; hand.userData.curl(0.12); hand.rotation.set(0, 0, 0);
      lamp.intensity = 0; lampShade.material.emissiveIntensity = 0;
      probe.visible = sunPatch.visible = reflection.visible = flakes.visible = false;
      lizK.userData.blink(0); lizR.userData.blink(0); lizLab.userData.blink(0);
      const placeHand = (pos, rotX = 0, shadowY = null) => {
        hand.visible = true; hand.position.set(...pos); hand.rotation.x = rotX;
        if (shadowY !== null) { handShadow.visible = true; handShadow.position.set(pos[0], shadowY, pos[2] + 0.08); }
      };
      const handHeat = k => { handMeshes.forEach(m => { m.material = handHot; }); heat(handHot, k); };

      // default light rig for the zone
      key.position.set(zx + 2, 5, 3); key.target.position.set(zx, 0.8, -1);
      if (zone === 'kitchen' || zone === 'calendar') {
        hemi.color.set('#fff0d8'); hemi.groundColor.set('#6b5846'); hemi.intensity = 1.3;
        key.color.set('#ffe6c4'); key.intensity = 1.8;
        lamp.position.set(zx, 1.6, zone === 'kitchen' ? -1.3 : -0.9); lamp.color.set('#ffc98a'); lamp.intensity = 2.2;
        setSky([0.5, 0.6, 0.75], [0.6, 0.7, 0.8], [0.8, 0.8, 0.8]);
      }

      if (zone === 'kitchen') {
        const towerOn = n !== 13 && n !== 15;
        tower.visible = towerShadow.visible = towerOn;
        lizK.visible = lizKShadow.visible = onePlate.visible = n !== 15;
        if (n === 13) { lizK.visible = lizKShadow.visible = false; }
        // the lizard watches you: slow head turn, and a blink near the end of the last shot
        lizK.rotation.set(0, Math.sin(t * 0.7) * 0.06, 0);
        if (n === 25) lizK.userData.blink(smooth(0.5, 0.56, p) * (1 - smooth(0.6, 0.66, p)));
        if (n === 2) { placeHand([-0.02, 0.77, -1.0], 0, 0.756); hand.userData.curl(0.15 + 0.1 * smooth(0.6, 1, p)); }
      }

      if (zone === 'bedroom') {
        const st = bedState(n);
        if (st === 'cold') {
          hemi.color.set('#c9d6ea'); hemi.groundColor.set('#8a8c98'); hemi.intensity = 1.7;
          key.color.set('#dfe8ff'); key.intensity = 1.1; key.position.set(100.4, 4, -6); key.target.position.set(100, 0.5, -0.5);
          setSky([0.55, 0.6, 0.68], [0.7, 0.74, 0.8], [0.85, 0.87, 0.9]);
          flakes.visible = true;
        } else if (st === 'sun' || st === 'warm') {
          hemi.color.set('#ffe9cf'); hemi.groundColor.set('#5a4a3c'); hemi.intensity = 1.15;
          key.color.set('#ffd49a'); key.intensity = 3.2; key.position.set(100.8, 4.5, -7); key.target.position.set(100, 0.6, -1);
          setSky([0.25, 0.45, 0.8], [0.55, 0.7, 0.9], [0.95, 0.85, 0.7]);
          sunPatch.visible = st === 'sun';
        } else {
          hemi.color.set('#22345a'); hemi.groundColor.set('#06080f'); hemi.intensity = 0.55;
          key.color.set('#7d97cf'); key.intensity = 0.35; key.position.set(99.5, 4, -6); key.target.position.set(100, 0.5, -0.5);
          lamp.position.set(99.1, 0.85, 0.6); lamp.color.set('#ffb35c'); lamp.intensity = 1.4; lampShade.material.emissiveIntensity = 1.2;
          setSky([0.01, 0.015, 0.05], [0.03, 0.05, 0.12], [0.08, 0.1, 0.2]);
        }
        if (flakes.visible) { // falling snow, pure in t
          const a = flakeGeo.attributes.position;
          flakeSeed.forEach(([x, y, z, ph], i) => a.setXYZ(i, x + 0.15 * Math.sin(t * 0.8 + ph), ((y - t * 0.45) % 5 + 5) % 5, z));
          a.needsUpdate = true;
        }
        hSec.rotation.z = -Math.floor(t) * TAU / 60; // ticks at normal speed while you move in slow motion

        if (n === 3) { placeHand([100.25, 0.585, -0.6], 0, 0.572); handHeat(0.2); }
        if (n === 4 || n === 5) { // the whole room in thermal: same blue as you
          thermal.forEach(e => { if (!figure.getObjectById(e.o.id)) setHot(e, e.temp); });
          placeHand([100.25, 0.585, -0.6], 0); handHeat(n === 5 ? lerp(0.2, 0.22, p) : 0.2);
        }
        if (n === 8) { // thermometer in your hand reads the same as the wall
          placeHand([100.25, 0.6, -0.55], 0, 0.572); hand.userData.curl(0.55);
          probe.visible = true; probe.position.set(100.23, 0.625, -0.62); probe.rotation.set(0, 0.25, 0);
        }
        if (n === 9) { placeHand([100.2, lerp(0.6, 0.75, p), lerp(-0.55, -0.7, p)], -0.4 * p); hand.userData.curl(0.3 + 0.2 * p); }
        if (n === 11) placeHand([100.35, 1.03, -2.33], 0, 1.016);
        if (n === 12) { placeHand([100.35, 1.03, -2.33], 0, 1.016); handHeat(lerp(0.2, 0.85, smooth(0.05, 0.95, p))); }
        if (n === 17) { placeHand([100.25, 0.585, -0.6], 0, 0.572); handHeat(lerp(0.85, 0.2, smooth(0.1, 0.9, p))); hand.userData.curl(lerp(0.12, 0.05, p)); }
        if (n === 18) reflection.visible = true;
        if (n === 23) { placeHand([100.3, 1.0, -0.6], Math.PI / 2); handHeat(0.85); hand.userData.curl(smooth(0.1, 0.6, p)); }
      }

      if (zone === 'rock') {
        hemi.color.set('#cfe0ff'); hemi.groundColor.set('#8a6a44'); hemi.intensity = 1.1;
        key.color.set('#fff0d2'); key.intensity = 3.2; key.position.set(204, 8, 3); key.target.position.set(200, 0.5, 0);
        setSky([0.18, 0.38, 0.75], [0.45, 0.62, 0.85], [0.92, 0.82, 0.65]);
        lizR.rotation.y = 0.35 + 0.05 * Math.sin(t);
        lizR.userData.blink(smooth(0.7, 0.75, p) * (1 - smooth(0.78, 0.83, p)));
      }

      if (zone === 'calendar') { // one plate's worth stretches over the week
        const len = lerp(0.15, 2.45, smooth(0.05, 0.92, p));
        ribbon.position.set(298.8, 0.756, -0.84); ribbon.scale.x = len;
        cards.forEach((c, i) => { const reached = 298.8 + len >= 298.8 + i * 0.4; c.material.color.copy(tmpC.set(reached ? '#ffffff' : '#9a9a9a')); });
      }

      if (zone === 'dusk') {
        const el = lerp(2.2, -1.6, p) * Math.PI / 180, k = smooth(0, 1, p);
        sunDisc.position.set(398, 1.6 + Math.tan(el) * 420, -420);
        sunDisc.visible = el > -0.03;
        setSky(mix3([0.2, 0.3, 0.55], [0.02, 0.03, 0.1], k), mix3([0.75, 0.45, 0.35], [0.08, 0.08, 0.2], k), mix3([1, 0.55, 0.2], [0.25, 0.12, 0.15], k));
        hemi.color.set(tmpC.setRGB(...mix3([1, 0.75, 0.6], [0.15, 0.2, 0.4], k), THREE.SRGBColorSpace)); hemi.groundColor.set('#202430'); hemi.intensity = lerp(1.0, 0.45, k);
        key.color.set('#ff9a50'); key.intensity = lerp(2.2, 0, k); key.position.set(398, 3, -50); key.target.position.set(400, 0, 0);
        winMats.forEach(w => { w.m.color.set(smooth(0.2, 0.9, p) > w.on ? '#ffb85a' : '#2a2622'); });
      }

      if (zone === 'lab') {
        hemi.color.set('#ffffff'); hemi.groundColor.set('#55524c'); hemi.intensity = 1.3;
        key.color.set('#fff4e6'); key.intensity = 1.6; key.position.set(503, 5, 4); key.target.position.set(500, 1.2, 0);
        figure.visible = n !== 21; bar.visible = n === 19; lizLab.visible = pedestal.visible = n === 21;
        brain.visible = n !== 20;
        if (n === 19) { // the brain lights up and the bar fills to 20 %
          brain.position.set(500, 1.63, 0.005); brain.scale.setScalar(1);
          const v = counterAt(t) / 100;
          barFill.scale.y = Math.max(0.001, 0.48 * v); barFill.visible = v > 0.002;
          M.brain.emissiveIntensity = 0.9 * smooth(0, 0.2, v);
        }
        if (n === 20) { // thermal: the head stays hot while the body cools
          figThermal.forEach(e => setHot(e, e.o === figure.userData.head ? 0.9 : lerp(0.72, 0.22, smooth(0.05, 0.85, p))));
        }
        if (n === 21) { // without warm blood the brain shrinks to reptile size, next to the lizard
          const k = smooth(0.2, 0.9, p);
          brain.position.set(lerp(500, 499.9, k), lerp(1.6, 1.6, k), 0.05); brain.scale.setScalar(lerp(2.8, 0.6, k));
          M.brain.emissiveIntensity = lerp(0.5, 0, k);
          lizLab.userData.blink(smooth(0.88, 0.92, p) * (1 - smooth(0.94, 0.98, p)));
        }
      }
    },
  };
}
