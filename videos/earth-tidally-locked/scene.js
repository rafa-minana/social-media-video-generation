// "What If One Side of Earth Never Saw Night?" — world for the shots in shots.json.
// build() once, update(t, shot) per frame. Everything is a pure function of t (seeded rng, no deltas, no state between frames).
// Five places in one scene, 200 m apart: table (model), day side, night side, twilight ring, red-dwarf world.
import { rng } from '/engine/kit.js';

const TAU = Math.PI * 2, deg = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const outCubic = k => 1 - (1 - k) ** 3, inQuad = k => k * k;
const X = { table: 0, day: 200, night: 400, ring: 600, exo: 800 };
const locOf = id => {
  const n = +id.slice(1, 3);
  if (n <= 10 || n === 20 || n === 21) return 'table';
  if (n === 11) return 'day';
  if (n === 13 || n === 14 || n === 18 || n === 19) return 'night';
  if (n === 22 || n === 23) return 'exo';
  return 'ring';
};
const sunVec = (az, el) => [Math.sin(az * deg) * Math.cos(el * deg), Math.sin(el * deg), -Math.cos(az * deg) * Math.cos(el * deg)];

// ---------- textures (canvas, seeded) ----------
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(THREE, c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
function vnoise(x, y) { // cheap value noise in 0..1
  const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
}
function landTexture(THREE, rand) { // r = land mask, g = variation
  const W = 1024, H = 512, c = canvas(W, H), g = c.getContext('2d'), img = g.createImageData(W, H);
  const blobs = Array.from({ length: 30 }, () => ({ x: rand() * W, y: H * (0.12 + rand() * 0.76), sx: 30 + rand() * 90, sy: 20 + rand() * 55, a: 0.7 + rand() * 0.6 }));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0;
    for (const b of blobs) { let dx = Math.abs(x - b.x); dx = Math.min(dx, W - dx); const dy = y - b.y; r += b.a * Math.exp(-((dx / b.sx) ** 2 + (dy / b.sy) ** 2)); }
    r += 0.3 * (vnoise(x / 22, y / 22) - 0.5) + 0.15 * (vnoise(x / 8, y / 8) - 0.5);
    const i = (y * W + x) * 4;
    img.data[i] = clamp(r * 0.9) * 255; img.data[i + 1] = vnoise(x / 30 + 9, y / 30) * 255; img.data[i + 2] = 0; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return tex(THREE, c, false);
}
function cloudTexture(THREE, rand) { // alpha only; long streaks near the equator so the wind reads
  const c = canvas(1024, 512), g = c.getContext('2d');
  for (let i = 0; i < 150; i++) {
    const eq = rand() < 0.45, y = eq ? 256 + (rand() - 0.5) * 150 : rand() * 512, w = (eq ? 60 + rand() * 260 : 30 + rand() * 110), h = 5 + rand() * 16;
    const x = rand() * 1024, a = 0.3 + rand() * 0.5;
    for (const ox of [-1024, 0, 1024]) {
      g.save(); g.translate(x + ox, y); g.scale(w, h);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore();
    }
  }
  return tex(THREE, c, false);
}
function moonTexture(THREE, rand) {
  const c = canvas(1024, 512), g = c.getContext('2d');
  g.fillStyle = '#aaa7a0'; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 700; i++) { // craters everywhere
    const x = rand() * 1024, y = rand() * 512, r = 1.5 + rand() ** 3 * 22;
    g.fillStyle = 'rgba(70,70,70,0.30)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  // the near face (+z of the sphere is at u=.25): dark maria, so "the same face" is recognisable
  for (const [dx, dy, rx, ry] of [[-50, -50, 70, 55], [40, -20, 60, 70], [-20, 40, 55, 40], [60, 55, 40, 35], [-85, 10, 35, 45]]) {
    g.fillStyle = 'rgba(60,62,70,0.75)'; g.beginPath(); g.ellipse(256 + dx, 256 + dy, rx, ry, 0.4, 0, TAU); g.fill();
  }
  return tex(THREE, c);
}
function woodTexture(THREE, rand) {
  const c = canvas(512, 512), g = c.getContext('2d');
  g.fillStyle = '#7a5230'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${rand() < 0.5 ? '40,20,5' : '170,120,70'},${0.06 + rand() * 0.14})`; g.fillRect(0, rand() * 512, 512, 1 + rand() * 4); }
  const t = tex(THREE, c); t.repeat.set(3, 1); return t;
}
function speckleTexture(THREE, rand) {
  const c = canvas(256, 256), g = c.getContext('2d');
  g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) { const v = 120 + rand() * 135; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(rand() * 256, rand() * 256, 1 + rand() * 4, 1 + rand() * 4); }
  return tex(THREE, c);
}
function windowTexture(THREE, rand) {
  const c = canvas(64, 128), g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 64, 128);
  for (let y = 4; y < 124; y += 8) for (let x = 4; x < 60; x += 8) if (rand() < 0.42) { g.fillStyle = rand() < 0.2 ? '#ffe2a0' : '#ff9a3c'; g.fillRect(x, y, 4, 5); }
  return tex(THREE, c);
}
function spiralTexture(THREE, rand) { // storm: three arms, calm eye in the middle
  const S = 1024, c = canvas(S, S), g = c.getContext('2d');
  for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 1500; i++) {
    const k = i / 1500, r = 70 + k * 440, a = arm * TAU / 3 + k * 5.2 + (rand() - 0.5) * 0.35 * (0.3 + k);
    const x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r, s = 10 + k * 34 + rand() * 18;
    const gr = g.createRadialGradient(x, y, 0, x, y, s);
    gr.addColorStop(0, `rgba(255,255,255,${0.10 + rand() * 0.10})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill();
  }
  g.globalCompositeOperation = 'destination-out'; // eye
  let gr = g.createRadialGradient(S / 2, S / 2, 20, S / 2, S / 2, 95); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  gr = g.createRadialGradient(S / 2, S / 2, 380, S / 2, S / 2, 512); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); // soft edge
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  return tex(THREE, c, false);
}
function glowTexture(THREE) {
  const c = canvas(256, 256), g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(255,255,255,0.7)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  return tex(THREE, c, false);
}

// ---------- shaders ----------
const NOISE = `float h3(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x), f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x), f.y), f.z); }`;
const SKY_W = `uniform vec3 sunDir; uniform float az;
float sunSide(vec3 d){ if (az < .5) return 1.; vec2 a = normalize(d.xz + 1e-5), b = normalize(sunDir.xz + 1e-5); return smoothstep(-.55, .9, dot(a, b)); }`;

function makeSky(THREE) {
  const v = c => ({ value: new THREE.Vector3(...c) });
  const u = { top: v([0, 0, 0]), mid: v([0, 0, 0]), low: v([0, 0, 0]), top2: v([0, 0, 0]), mid2: v([0, 0, 0]), low2: v([0, 0, 0]),
    sunDir: v([0, 1, 0]), sunCol: v([1, 1, 1]), glowAmt: { value: 0 }, glowK: { value: 30 }, az: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(50000, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 top,mid,low,top2,mid2,low2,sunCol; uniform float glowAmt, glowK; varying vec3 vD; ${SKY_W}
      vec3 grad(vec3 t, vec3 m, vec3 l, float h){ float k = clamp(h,0.,1.); return mix(mix(l,m,smoothstep(0.,.12,k)),t,smoothstep(.12,.6,k)); }
      void main(){ float w = sunSide(vD);
        vec3 c = mix(grad(top2,mid2,low2,vD.y), grad(top,mid,low,vD.y), w);
        c += sunCol * glowAmt * pow(max(dot(vD, normalize(sunDir)), 0.), glowK);
        gl_FragColor = vec4(c, 1.); }`,
  }));
  m.renderOrder = -10; m.frustumCulled = false;
  return m;
}
function makeStars(THREE, rand, n) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), thr = new Float32Array(n), base = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    let y; do { y = rand() * 2 - 1; } while (y < -0.05);
    const a = rand() * TAU, r = Math.sqrt(1 - y * y), R = 46000;
    pos.set([Math.cos(a) * r * R, y * R, Math.sin(a) * r * R], i * 3);
    const tint = rand(), b = 0.5 + rand() ** 3 * 0.5;
    base.set(tint < 0.2 ? [1, 0.85, 0.7] : tint < 0.55 ? [0.8, 0.88, 1] : [1, 1, 1], i * 3);
    for (let k = 0; k < 3; k++) base[i * 3 + k] *= b;
    size[i] = 2.2 + rand() ** 3 * 4; thr[i] = rand();
  }
  col.set(base);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const u = { vis: { value: 1 }, sizeMul: { value: 1 }, kill: { value: 0 }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, az: { value: 0 } };
  const pts = new THREE.Points(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, uniforms: u,
    vertexShader: `attribute float size; attribute vec3 color; varying vec3 vC; varying float vW, vH; uniform float kill, sizeMul; ${SKY_W}
      void main(){ vC = color; vec3 d = normalize(position); vW = 1. - kill * sunSide(d); vH = smoothstep(0., .05, d.y);
        gl_PointSize = size * sizeMul; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: 'uniform float vis; varying vec3 vC; varying float vW, vH; void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5,.15,d); gl_FragColor = vec4(vC, a * vis * vW * vH); }',
  }));
  pts.renderOrder = -9; pts.frustumCulled = false;
  return { pts, base, col: geo.attributes.color, thr, n, u };
}
function makeMilky(THREE) {
  const u = { amt: { value: 0 }, n: { value: new THREE.Vector3(1, 0.25, 0.15).normalize() } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(48000, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: u,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform float amt; uniform vec3 n; varying vec3 vD; ${NOISE}
      void main(){ float b = dot(vD, n); float band = exp(-b*b*28.);
        float f = .5*n3(vD*5.) + .3*n3(vD*11.) + .2*n3(vD*23.);
        float dust = smoothstep(.55, .8, n3(vD*7. + 3.)) * exp(-b*b*90.);
        float core = exp(-b*b*160.);
        vec3 c = vec3(.62,.68,.9) * band * (.18 + .85*f) + vec3(1.,.85,.6) * core * .22 * f;
        c *= (1. - .7*dust);
        gl_FragColor = vec4(c * amt, 1.); }`,
  }));
  m.renderOrder = -9.5; m.frustumCulled = false;
  return { mesh: m, u };
}

// globe / water / clouds share one tiny lit shader so they all get the same soft terminator
const PLANET_VS = `uniform sampler2D uMap; uniform int uMode; uniform float uBump; varying vec3 vNW; varying vec2 vUv;
  void main(){ vUv = uv; vNW = normalize(mat3(modelMatrix) * normal); vec3 p = position;
    if (uMode == 0) { float m = smoothstep(.46,.58,texture2D(uMap, uv).r); p *= 1. + uBump * m; }
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
const PLANET_FS = `uniform sampler2D uMap; uniform int uMode; uniform vec3 uColor, uLight, uLightCol, uAmb; uniform float uAlpha, uS; varying vec3 vNW; varying vec2 vUv;
  void main(){ vec3 n = normalize(vNW); float lit = smoothstep(-.06, .3, dot(n, uLight)); vec3 shade = uAmb + uLightCol * lit;
    vec3 base = uColor; float a = uAlpha;
    if (uMode == 0) { vec4 t = texture2D(uMap, vUv); float land = smoothstep(.46,.58,t.r);
      vec3 green = vec3(.2,.4,.16), brown = vec3(.5,.36,.2), dry = vec3(.46,.31,.18);
      vec3 lc = mix(mix(green, brown, .25 + .6*t.g), dry * (.8 + .4*t.g), uS);
      vec3 sea = mix(vec3(.18,.15,.12), dry*.7, uS);
      base = mix(sea, lc, land); }
    if (uMode == 2) { a = texture2D(uMap, vUv).a * uAlpha; base = vec3(1.); }
    gl_FragColor = vec4(base * shade, a); }`;

function pinMesh(THREE, len, r, dir) {
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0xe01818, roughness: 0.35, emissive: 0x401010 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.35, r * 0.35, len, 8), mat); stem.position.y = len / 2;
  const head = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat); head.position.y = len;
  stem.castShadow = head.castShadow = true;
  g.add(stem, head);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return g;
}

export function build({ THREE, scene, camera, renderer, script, shots }) {
  const rand = rng(1969);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const ST = pre => shots.find(s => s.id.startsWith(pre)).start;
  const T = { p03: ST('P03'), p05: ST('P05'), p08: ST('P08'), p10: ST('P10'), p14: ST('P14'), p19: ST('P19'), p22: ST('P22'),
    freeze: script.counter.keys.find(k => k.format === 'NO SUNRISE').t };
  T.slap = T.p03 + 1.15;
  const OMEGA = 1.8;

  scene.fog = new THREE.Fog(0x000000, 1e6, 2e6);

  // ----- sky, stars, milky way, sun -----
  const sky = makeSky(THREE), stars = makeStars(THREE, rng(7), 3600), milky = makeMilky(THREE);
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }));
  const glowTex = glowTexture(THREE);
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  const skyRig = new THREE.Group();
  skyRig.add(sky, stars.pts, milky.mesh, sunDisc, sunGlow);
  scene.add(skyRig);

  // ----- lights (counts never change) -----
  const hemi = new THREE.HemisphereLight(0xffffff, 0x333333, 1);
  const key = new THREE.DirectionalLight(0xffffff, 1);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
  scene.add(hemi, key, key.target);

  // ----- ground and scatter shared by the outdoor places -----
  const speck = speckleTexture(THREE, rand); speck.repeat.set(1400, 1400);
  const groundMat = new THREE.MeshStandardMaterial({ map: speck, color: 0x886644, roughness: 1, emissiveMap: speck });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(ground);
  const iceField = new THREE.Mesh(new THREE.PlaneGeometry(3000, 6000), new THREE.MeshStandardMaterial({ map: speck, color: 0x34465e, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  iceField.rotation.x = -Math.PI / 2; iceField.receiveShadow = true;
  scene.add(iceField);

  const rockGeo = new THREE.IcosahedronGeometry(1, 1), rocks = [];
  for (const side of [0, 1]) {
    const m = new THREE.MeshStandardMaterial({ color: 0x77553a, roughness: 1, flatShading: true }), n = 420;
    const im = new THREE.InstancedMesh(rockGeo, m, n), d = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const r = 22 + rand() ** 1.7 * 700, a = rand() * TAU, s = 0.25 + rand() ** 3 * 3.2;
      const z = Math.sin(a) * r, x = side ? -(Math.abs(Math.cos(a) * r) + 12) : Math.abs(Math.cos(a) * r) + 2; // side 1 left of the ring line (ice), side 0 right of it
      d.position.set(x, s * 0.25, z); d.scale.set(s * (1 + rand()), s * (0.5 + rand() * 0.6), s * (1 + rand())); d.rotation.set(0, rand() * TAU, 0); d.updateMatrix();
      im.setMatrixAt(i, d.matrix);
    }
    im.castShadow = im.receiveShadow = true; im.frustumCulled = false;
    scene.add(im); rocks.push(im);
  }

  // ----- TABLE: globe, moon, lamps, hand -----
  const gTable = new THREE.Group(); scene.add(gTable);
  const G = new THREE.Vector3(0, 1.1, -1.2), RG = 0.2;
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTexture(THREE, rand), roughness: 0.6 });
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(5, 0.06, 2.6), woodMat); tableTop.position.set(1, 0.82, -1.1); tableTop.receiveShadow = true;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x2a2220, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 10), new THREE.MeshStandardMaterial({ color: 0x8a7060, roughness: 1 })); wall.position.set(0, 5, -3.6);
  gTable.add(tableTop, floor, wall);
  const legMat = new THREE.MeshStandardMaterial({ color: 0x3a2814, roughness: 0.8 });
  for (const [x, z] of [[-1.3, 0.1], [3.3, 0.1], [-1.3, -2.3], [3.3, -2.3]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.8, 0.08), legMat); l.position.set(x, 0.4, z); gTable.add(l); }

  const shared = { uLight: { value: new THREE.Vector3(1, 0, 0) }, uLightCol: { value: new THREE.Vector3(1, 1, 1) }, uAmb: { value: new THREE.Vector3(0.05, 0.06, 0.1) } };
  const pm = (o) => new THREE.ShaderMaterial({ transparent: !!o.transparent, depthWrite: !o.transparent, vertexShader: PLANET_VS, fragmentShader: PLANET_FS,
    uniforms: { ...shared, uMap: { value: o.map ?? null }, uMode: { value: o.mode }, uBump: { value: o.bump ?? 0 }, uColor: { value: new THREE.Color(...(o.color ?? [1, 1, 1])) }, uAlpha: { value: o.alpha ?? 1 }, uS: { value: 0 } } });
  const landMat = pm({ map: landTexture(THREE, rng(11)), mode: 0, bump: 0.045 });
  const waterMat = pm({ mode: 1, color: [0.06, 0.28, 0.62], alpha: 0.82, transparent: true });
  const cloudMat = pm({ map: cloudTexture(THREE, rng(5)), mode: 2, alpha: 0.5, transparent: true });
  const globe = new THREE.Group(); globe.position.copy(G); globe.scale.setScalar(RG);
  const landMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 80), landMat); landMesh.castShadow = true;
  const water = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), waterMat);
  const pinDir = new THREE.Vector3(1, 0.15, 0).normalize();
  const pin = pinMesh(THREE, 0.62, 0.07, pinDir); pin.position.copy(pinDir).multiplyScalar(0.98);
  globe.add(landMesh, water, pin);
  const clouds = new THREE.Group(); clouds.position.copy(G); clouds.scale.setScalar(RG * 1.06);
  clouds.add(new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), cloudMat));
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 10), new THREE.MeshStandardMaterial({ color: 0x555a60, metalness: 0.6, roughness: 0.4 })); stand.position.set(0, 0.9, -1.2);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.02, 32), new THREE.MeshStandardMaterial({ color: 0x555a60, metalness: 0.6, roughness: 0.4 })); base.position.set(0, 0.86, -1.2); base.castShadow = true;
  gTable.add(globe, clouds, stand, base);

  const lampSun = new THREE.Group(), lampRed = new THREE.Group();
  const bulb = (r, c) => new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), new THREE.MeshBasicMaterial({ color: c, fog: false }));
  const post = () => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.4, 8), legMat); p.position.y = -0.2; return p; };
  lampSun.add(bulb(0.09, 0xfff0c0), post()); lampSun.position.set(1.3, 1.25, -1.2);
  lampRed.add(bulb(0.14, 0xff3a1a), post()); lampRed.position.set(0.75, 1.2, -1.2);
  gTable.add(lampSun, lampRed);

  // moon on a wire ring, tidally locked: the maria face and the pin always look at Earth
  const moon = new THREE.Group(), moonR = 0.055;
  const moonBall = new THREE.Mesh(new THREE.SphereGeometry(moonR, 48, 24), new THREE.MeshStandardMaterial({ map: moonTexture(THREE, rng(3)), roughness: 1 })); moonBall.castShadow = true;
  const moonPin = pinMesh(THREE, moonR * 0.95, moonR * 0.22, new THREE.Vector3(0, 0, 1)); moonPin.position.set(0, 0, moonR * 0.92);
  moon.add(moonBall, moonPin);
  const wire = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.0025, 6, 128), new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 0.7, roughness: 0.4 }));
  wire.rotation.x = Math.PI / 2; wire.position.copy(G);
  const wireG = new THREE.Group(); wireG.add(wire);
  for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.5, p = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, G.y - 0.85, 6), legMat); p.position.set(Math.sin(a) * 0.55, 0.85 + (G.y - 0.85) / 2, G.z + Math.cos(a) * 0.55); wireG.add(p); }
  gTable.add(moon, wireG);

  // hand (blocky on purpose: it only has to land on the globe)
  const hand = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ color: 0xd9a07c, roughness: 0.8 });
  const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.05, 6, 12), skin); palm.scale.set(1.5, 1, 0.6); hand.add(palm);
  [-0.033, -0.011, 0.011, 0.033].forEach((x, i) => { const L = 0.05 - Math.abs(i - 1.5) * 0.006, f = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, L, 4, 8), skin); f.position.set(x, 0.085 + L / 2, 0); hand.add(f); });
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.04, 4, 8), skin); thumb.position.set(-0.06, 0.01, 0); thumb.rotation.z = 0.8; hand.add(thumb);
  hand.children.forEach(c => { c.castShadow = true; });
  gTable.add(hand);

  // ----- DAY: pole + sundial ticks + storm spiral -----
  const gDay = new THREE.Group(); scene.add(gDay);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.6, 12), new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 0.6 })); pole.position.set(X.day, 1.3, -4); pole.castShadow = true; gDay.add(pole);
  const tickMat = new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 1 });
  for (let k = 0; k < 24; k++) { const a = k * TAU / 24, tk = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.22), tickMat); tk.position.set(X.day + Math.sin(a) * 1.5, 0.007, -4 + Math.cos(a) * 1.5); tk.rotation.y = a; tk.receiveShadow = true; gDay.add(tk); }
  const spiral = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshBasicMaterial({ map: spiralTexture(THREE, rng(21)), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, color: 0xf2f2ee }));
  spiral.position.set(X.day, 1800, -500); gDay.add(spiral);

  // ----- NIGHT: dark sea, ice plates -----
  const gNight = new THREE.Group(); scene.add(gNight);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(220, 400), new THREE.MeshStandardMaterial({ color: 0x03060c, roughness: 0.12, metalness: 0.7 })); sea.rotation.x = -Math.PI / 2; sea.position.set(X.night, 0.02, -212); sea.receiveShadow = true; gNight.add(sea);
  const NP = 640, plates = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xcfe4f4, roughness: 0.35 }), NP);
  const plateData = Array.from({ length: NP }, () => { const z = -(12.5 + rand() ** 1.2 * 95); return { x: (rand() - 0.5) * 200, z, w: 5 + rand() * 9, d: 5 + rand() * 9, y: rand() * TAU, dist: -z }; });
  plates.frustumCulled = false; plates.receiveShadow = true; gNight.add(plates);
  const dummy = new THREE.Object3D();

  // ----- RING: cities, street -----
  const gRing = new THREE.Group(); scene.add(gRing);
  const winTex = windowTexture(THREE, rng(9));
  const cityMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 1.1 });
  const bl = [];
  for (let c = 0; c < 20; c++) {
    const cz = -48 - c * 70 - rand() * 25, cx = (rand() - 0.5) * 90;
    for (let b = 0; b < 30; b++) {
      const x = cx + (rand() - 0.5) * 110, z = cz + (rand() - 0.5) * 60;
      if (Math.abs(x) < 26 && z > -160) continue;
      bl.push({ x, z, w: 6 + rand() * 9, d: 6 + rand() * 9, h: 6 + rand() ** 2 * 56 });
    }
  }
  const cities = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cityMat, bl.length), tint = new THREE.Color();
  bl.forEach((b, i) => { dummy.position.set(b.x, b.h / 2, b.z); dummy.scale.set(b.w, b.h, b.d); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); cities.setMatrixAt(i, dummy.matrix); tint.setHSL(0.07 + rand() * 0.06, 0.2, 0.3 + rand() * 0.25); cities.setColorAt(i, tint); });
  cities.castShadow = cities.receiveShadow = true; cities.frustumCulled = false; gRing.add(cities);

  // ----- EXO: dark plants along the ring -----
  const gExo = new THREE.Group(); scene.add(gExo);
  const NPL = 420, plants = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1, 6), new THREE.MeshStandardMaterial({ color: 0x0c0710, roughness: 0.9 }), NPL);
  for (let i = 0; i < NPL; i++) {
    const h = 1.5 + rand() ** 2 * 5, w = 0.5 + rand() * 1.1; let x = (rand() - 0.5) * 90; const z = 8 - rand() * 320; if (Math.abs(x) < 4 && z > -60) x += 8;
    dummy.position.set(x, h / 2, z); dummy.scale.set(w, h, w); dummy.rotation.set((rand() - 0.5) * 0.2, rand() * TAU, (rand() - 0.5) * 0.2); dummy.updateMatrix(); plants.setMatrixAt(i, dummy.matrix);
  }
  plants.castShadow = plants.receiveShadow = true; plants.frustumCulled = false; gExo.add(plants);

  const V = (a) => new THREE.Vector3(...a);
  const SUN = {
    day: { dir: sunVec(0, 74), ang: 1.4, col: [1, 0.97, 0.86], glow: 7, glowA: 0.9 },
    ring: { dir: sunVec(50, 5), ang: 2.3, col: [1, 0.62, 0.25], glow: 16, glowA: 0.8 },
    exo: { dir: sunVec(30, 4), ang: 4, col: [1, 0.2, 0.08], glow: 11, glowA: 0.3 },
  };
  const SKYS = {
    table: { a: [[0.05, 0.05, 0.08], [0.12, 0.1, 0.1], [0.22, 0.15, 0.1]], az: 0 },
    day: { a: [[0.22, 0.42, 0.85], [0.55, 0.7, 0.9], [0.92, 0.9, 0.82]], az: 0 },
    night: { a: [[0, 0.004, 0.02], [0.012, 0.02, 0.055], [0.03, 0.05, 0.1]], az: 0 },
    ring: { a: [[0.2, 0.22, 0.42], [0.75, 0.46, 0.34], [1, 0.62, 0.25]], b: [[0, 0.01, 0.04], [0.02, 0.03, 0.08], [0.1, 0.07, 0.1]], az: 1 },
    exo: { a: [[0.06, 0, 0.02], [0.4, 0.06, 0.06], [0.9, 0.2, 0.08]], b: [[0, 0, 0.01], [0.02, 0, 0.03], [0.14, 0.03, 0.05]], az: 1 },
  };
  const FOG = { table: [0x000000, 1e6, 2e6], day: [0xd9d6c6, 400, 3500], night: [0x050a14, 120, 1800], ring: [0x4c2a1c, 200, 2600], exo: [0x2a0808, 120, 2200] };

  return {
    update(t, shot) {
      const id = shot.id, loc = locOf(id), lt = shot.t;
      for (const [k, g] of Object.entries({ table: gTable, day: gDay, night: gNight, ring: gRing, exo: gExo })) g.visible = k === loc;
      const outdoor = loc !== 'table';
      const cam = camera.position;
      skyRig.position.copy(cam);

      // sky + stars + milky way
      const S = SKYS[loc], u = sky.material.uniforms;
      const sun = SUN[loc];
      let sdir = sun ? sun.dir.slice() : [0, 1, 0], sAng = sun?.ang ?? 0, glowA = sun?.glowA ?? 0;
      if (id.startsWith('P22')) { // the red star rises while it grows
        const k = clamp((t - T.p22) / (shots.find(s => s.id.startsWith('P23')).start - T.p22));
        sdir = sunVec(30, lerp(-2.6, 4, smooth(0, 1, k))); sAng = lerp(0.2, 4, k * k); glowA = lerp(0.1, 0.3, k);
      }
      if (id.startsWith('P24')) { glowA = 3; sAng = 6; } // blinding
      u.top.value.set(...S.a[0]); u.mid.value.set(...S.a[1]); u.low.value.set(...S.a[2]);
      const b = S.b ?? S.a; u.top2.value.set(...b[0]); u.mid2.value.set(...b[1]); u.low2.value.set(...b[2]);
      u.az.value = S.az; u.sunDir.value.set(...sdir); u.sunCol.value.set(...(sun?.col ?? [0, 0, 0])); u.glowAmt.value = glowA * 0.35; u.glowK.value = sun ? 18 : 30;
      stars.u.vis.value = loc === 'night' || loc === 'ring' || loc === 'exo' ? 1 : 0;
      stars.u.kill.value = loc === 'ring' ? 1 : loc === 'exo' ? 0.8 : 0;
      stars.u.sizeMul.value = id.startsWith('P18') || id.startsWith('P19') ? 2.1 : 1.2; stars.u.az.value = S.az; stars.u.sunDir.value.set(...sdir);
      milky.u.amt.value = id.startsWith('P18') || id.startsWith('P19') ? 1.15 : loc === 'night' ? 0.35 : loc === 'ring' ? 0.4 : loc === 'exo' ? 0.35 : 0;
      // stars turn red during P19 (most of them, not all)
      const pp = id.startsWith('P19') ? clamp(lt / (shot.end - shot.start)) * 0.85 : 0, cA = stars.col.array;
      for (let i = 0; i < stars.n; i++) {
        const r = clamp((pp - stars.thr[i]) / 0.12);
        cA[i * 3] = stars.base[i * 3] * lerp(1, 1.05, r); cA[i * 3 + 1] = stars.base[i * 3 + 1] * lerp(1, 0.32, r); cA[i * 3 + 2] = stars.base[i * 3 + 2] * lerp(1, 0.25, r);
      }
      stars.col.needsUpdate = true;
      // sun disc + glow
      sunDisc.visible = sunGlow.visible = !!sun;
      if (sun) {
        const D = 9000, d = V(sdir).normalize();
        sunDisc.position.copy(d).multiplyScalar(D); sunDisc.scale.setScalar(D * Math.tan(sAng * deg)); sunDisc.material.color.set(...(id.startsWith('P24') ? [1, 0.95, 0.8] : sun.col));
        sunGlow.position.copy(d).multiplyScalar(D); sunGlow.scale.setScalar(D * Math.tan(sun.glow * deg) * 2 * (id.startsWith('P24') ? 3.2 : 1));
        sunGlow.material.color.set(...sun.col).multiplyScalar(id.startsWith('P24') ? 2.6 : 1); sunGlow.material.opacity = Math.min(1, glowA);
      }

      // fog + ground
      const f = FOG[loc]; scene.fog.color.set(f[0]); scene.fog.near = f[1]; scene.fog.far = f[2];
      ground.visible = outdoor; iceField.visible = loc === 'ring'; rocks.forEach(r => { r.visible = outdoor; });
      ground.position.set(X[loc], 0, 0); iceField.position.set(X.ring - 8 - 1500, 0.004, 0);
      rocks.forEach(r => r.position.set(X[loc], 0, 0));
      const gc = { day: 0x9a7650, night: 0xaec5dc, ring: 0x6b4a30, exo: 0x2c1a22 }[loc], rc = { day: 0x8a6240, night: 0xb9d0e6, ring: 0x6d4b30, exo: 0x261a20 }[loc];
      if (outdoor) { groundMat.color.set(gc); groundMat.emissive.set(gc).multiplyScalar({ day: 0.05, night: 0.1, ring: 0.3, exo: 0.55 }[loc]); rocks[0].material.color.set(rc); rocks[1].material.color.set(loc === 'ring' ? 0x4a5d78 : rc); }
      if (loc === 'night') { ground.position.y = 0; }

      // lights
      let hs, hg, hi, kc, ki, kd, focus;
      if (loc === 'table') {
        const red = id.startsWith('P20') || id.startsWith('P21');
        const lamp = red ? lampRed.position : lampSun.position;
        const ld = lamp.clone().sub(G).normalize(); // exact lamp direction, used by the globe shader
        shared.uLight.value.copy(ld);
        shared.uLightCol.value.set(...(red ? [1.3, 0.42, 0.2] : [1, 0.92, 0.75]));
        shared.uAmb.value.set(...(red ? [0.07, 0.03, 0.05] : [0.06, 0.07, 0.11]));
        hs = red ? 0x6a3038 : 0x8a8aa0; hg = red ? 0x341818 : 0x5a4030; hi = red ? 0.9 : 0.8;
        kc = red ? 0xff4a22 : 0xffe0b0; ki = red ? 1.6 : 2.6; kd = new THREE.Vector3(ld.x, 0.32, ld.z).normalize(); focus = G;
        lampSun.visible = !red; lampRed.visible = red;
        key.shadow.camera.left = key.shadow.camera.bottom = -2.2; key.shadow.camera.right = key.shadow.camera.top = 2.2; key.shadow.camera.near = 0.5; key.shadow.camera.far = 40;
        key.position.copy(G).addScaledVector(kd, 10);
      } else {
        kd = V(sdir).normalize(); focus = new THREE.Vector3(cam.x, 0, cam.z);
        if (loc === 'day') { hs = 0x9bb4e8; hg = 0x8a6a48; hi = 1.0; kc = 0xfff2dc; ki = 3.6; }
        else if (loc === 'night') { hs = 0x23325a; hg = 0x10162a; hi = 1.5; kc = 0x9fb4ff; ki = 0.5; kd = new THREE.Vector3(-0.3, 0.8, 0.5).normalize(); }
        else if (loc === 'ring') { hs = 0x5a5070; hg = 0x6a3c1c; hi = 1.2; kc = 0xff9448; ki = 3.8; }
        else { hs = 0x4a1a2a; hg = 0x30101a; hi = 0.9; kc = 0xff4a22; ki = 2.4 * clamp((sdir[1] + 0.05) / 0.08); }
        key.shadow.camera.left = key.shadow.camera.bottom = -45; key.shadow.camera.right = key.shadow.camera.top = 45; key.shadow.camera.near = 10; key.shadow.camera.far = 1400;
        key.position.copy(focus).addScaledVector(kd, 600);
      }
      key.target.position.copy(focus); key.target.updateMatrixWorld();
      key.shadow.camera.updateProjectionMatrix();
      key.color.set(kc ?? 0xffffff); key.intensity = ki ?? 1;
      hemi.color.set(hs); hemi.groundColor.set(hg); hemi.intensity = hi;

      // ---------- table animation ----------
      if (loc === 'table') {
        const theta = tt => {
          if (tt < T.slap) return OMEGA * (tt - T.p03);
          const ths = OMEGA * (T.slap - T.p03);
          if (tt < T.p05) return ths;
          const fin = ths + ((TAU - (ths % TAU)) % TAU) + TAU;
          return ths + (fin - ths) * outCubic(clamp((tt - T.p05) / (T.freeze - T.p05)));
        };
        const th = theta(t), ths = OMEGA * (T.slap - T.p03);
        globe.rotation.y = th;
        clouds.rotation.y = t < T.slap ? th : t < T.p05 ? ths + 3.4 * (t - T.slap) : th;
        clouds.visible = t < T.freeze + 4;
        const s = smooth(T.p08, T.p10 + 2.2, t);
        water.scale.set(lerp(1.07, 0.97, s), lerp(1.0, 1.13, s), lerp(1.07, 0.97, s));
        landMat.uniforms.uS.value = s;
        const red = id.startsWith('P20') || id.startsWith('P21');
        // moon (P01 only)
        const showMoon = id.startsWith('P01');
        moon.visible = wireG.visible = showMoon;
        const al = 0.25 + 0.5 * t;
        moon.position.set(G.x + Math.sin(al) * 0.55, G.y, G.z + Math.cos(al) * 0.55);
        moon.rotation.y = al + Math.PI; // +z of the moon looks at Earth
        // hand (P03 only)
        hand.visible = id.startsWith('P03');
        const q = clamp((t - T.p03) / (T.slap - T.p03));
        const C = new THREE.Vector3(0.1, 1.12, -1.03), S0 = new THREE.Vector3(0.42, 0.95, -0.55);
        const pos = t < T.slap ? S0.clone().lerp(C, inQuad(q)) : C.clone().add(new THREE.Vector3(0.12, -0.05, 0.14).multiplyScalar(outCubic(clamp((t - T.slap) / 0.7))));
        hand.position.copy(pos); hand.rotation.set(-0.25, -0.35, 0.1);
        void red;
      }

      // ---------- outdoor animation ----------
      if (loc === 'day') spiral.rotation.set(Math.PI / 2, 0, -0.32 * t);
      if (loc === 'night') {
        const front = id.startsWith('P14') ? 2 + 11 * lt : 0;
        for (let i = 0; i < NP; i++) {
          const p = plateData[i], k = clamp((front - p.dist) / 5 + 0.15) * (front > p.dist ? 1 : 0);
          dummy.position.set(X.night + p.x, 0.045, p.z); dummy.rotation.set(0, p.y, 0);
          dummy.scale.set(p.w * k, 0.06, p.d * k); dummy.updateMatrix(); plates.setMatrixAt(i, dummy.matrix);
        }
        plates.instanceMatrix.needsUpdate = true;
        gNight.visible = true;
      }
      if (loc === 'ring') gRing.position.set(X.ring, 0, 0);
      if (loc === 'exo') gExo.position.set(X.exo, 0, 0);
    },
  };
}
