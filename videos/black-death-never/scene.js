// "What If the Black Death Never Happened?" — Papel Riso world for the shots in shots.json.
// build() once, update(t, shot) per frame. Pure function of t: seeded rng, no deltas, no state between frames.
// Zones 100 m apart: village (x 0: alley, field, castle), map (x 100), panels (x 200), workshop (x 300).
// The hand is a viewmodel parented to the camera (the engine poses the camera before update).
import { rng } from '/engine/kit.js';
import { mergeVertices } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';

// ---------- inks ----------
const PAPER = 0xf3ebdd, BLUE = 0x1f4ba8, PINK = 0xff4f9a, YELLOW = 0xffd23f, INK = 0x22203a;
// overprints (riso layers over paper): light blue wash, light yellow wash, violet (blue+pink), orange (pink+yellow)
const BLUE_WASH = 0xa9b5d6, YELLOW_WASH = 0xf6e2a0, VIOLET = 0x6b3f9e, MUD = 0x7f8fbf;

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const on2s = t => Math.floor(t * 15) / 15;                 // objects move at 15 fps
const backOut = x => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
const easeOut = x => 1 - (1 - clamp(x)) ** 3;
const shotNum = shot => Number(shot?.id.slice(1, 3) ?? 1);

// ---------- materials ----------
export function build({ THREE, scene, camera }) {
  const steps = new Uint8Array([150, 205, 255]);
  const gradientMap = new THREE.DataTexture(steps, 3, 1, THREE.RedFormat);
  gradientMap.minFilter = gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.needsUpdate = true;
  const toonCache = new Map(), flatCache = new Map();
  const toon = c => toonCache.get(c) ?? toonCache.set(c, new THREE.MeshToonMaterial({ color: c, gradientMap })).get(c);
  const flat = c => flatCache.get(c) ?? flatCache.set(c, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })).get(c);

  // ink outline: inverted hull on smoothed normals; width "boils" 12 times a second
  const boil = { value: 0 };
  const hullGeo = new WeakMap();
  const smoothHull = g => {
    if (hullGeo.has(g)) return hullGeo.get(g);
    const h = g.clone(); h.deleteAttribute('normal'); if (h.attributes.uv) h.deleteAttribute('uv');
    const m = mergeVertices(h, 1e-4); m.computeVertexNormals(); hullGeo.set(g, m); return m;
  };
  const hullMat = (color, width) => new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { color: { value: new THREE.Color(color) }, width: { value: width }, boil },
    vertexShader: 'uniform float width; uniform float boil; void main(){ float w = width * (1. + .18 * sin(boil * 7.1 + position.x * 11. + position.y * 7.)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * w, 1.); }',
    fragmentShader: 'uniform vec3 color; void main(){ gl_FragColor = vec4(color, 1.); }',
  });
  // mesh + ink hull (+ misregistered colour hull, offset in local units)
  function inked(mesh, width = 0.02, off = null, offColor = BLUE) {
    const g = smoothHull(mesh.geometry);
    mesh.add(new THREE.Mesh(g, hullMat(INK, width)));
    if (off) { const o = new THREE.Mesh(g, hullMat(offColor, width * 0.9)); o.position.set(...off); mesh.add(o); }
    return mesh;
  }
  const M = (geo, color, width = 0.02, off = null, offColor) => inked(new THREE.Mesh(geo, toon(color)), width, off, offColor);
  // flat paper cut-out with an ink border (enlarged copy just behind it)
  function cutout(shapeGeo, color, border = 1.06) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(shapeGeo, flat(color)));
    const b = new THREE.Mesh(shapeGeo, flat(INK)); b.scale.setScalar(border); b.position.z = -0.002; g.add(b);
    return g;
  }
  // re-colour every toon mesh inside a group (keeps hulls)
  function paint(obj, color) { obj.traverse(o => { if (o.isMesh && o.material.isMeshToonMaterial) o.material = toon(color); }); }
  // pop with bounce and squash, on twos
  function pop(obj, tl, start, dur = 0.3, base = 1) {
    const k = clamp((on2s(tl) - start) / dur);
    const s = backOut(k) * base;
    obj.scale.set(s * (1 + 0.15 * (1 - k)), s * (1 - 0.15 * (1 - k)), s);
    obj.visible = k > 0;
  }
  const shadowOval = (rx, rz) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0.35, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.scale.set(rx, rz, 1); m.position.y = 0.004; return m;
  };
  // slightly irregular box (paper is never perfectly cut)
  function paperBox(w, h, d, seed, jit = 0.03) {
    const g = new THREE.BoxGeometry(w, h, d, 2, 2, 2), r = rng(seed), p = g.attributes.position, seen = new Map();
    for (let i = 0; i < p.count; i++) {
      const key = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
      if (!seen.has(key)) seen.set(key, [(r() - 0.5) * jit * w, (r() - 0.5) * jit * h, (r() - 0.5) * jit * d]);
      const [a, b, c] = seen.get(key); p.setXYZ(i, p.getX(i) + a, p.getY(i) + b, p.getZ(i) + c);
    }
    g.computeVertexNormals(); return g;
  }

  // ---------- lights, background, grain ----------
  scene.background = new THREE.Color(PAPER);
  scene.add(new THREE.AmbientLight(0xffffff, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.9); sun.position.set(-4, 10, 6); scene.add(sun);
  const grain = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, uniforms: { seed: { value: 0 } },
    vertexShader: 'varying vec2 uv0; void main(){ uv0 = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform float seed; varying vec2 uv0;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + seed) * 43758.5453); }
      void main(){ float n = h(floor(uv0 * vec2(540., 960.))); gl_FragColor = vec4(vec3(0.13, 0.12, 0.23), n * 0.09); }`,
  }));
  grain.frustumCulled = false; grain.renderOrder = 999; scene.add(grain);

  const zones = { village: new THREE.Group(), map: new THREE.Group(), panel: new THREE.Group(), shop: new THREE.Group() };
  Object.values(zones).forEach(z => scene.add(z));
  zones.map.position.x = 100; zones.panel.position.x = 200; zones.shop.position.x = 300;

  // =====================================================================
  // VILLAGE (x 0): doorstep and alley (z 1 .. -14), field (z -26 .. -50), castle (z -70)
  // =====================================================================
  const V = zones.village;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), flat(YELLOW_WASH)); ground.rotation.x = -Math.PI / 2; V.add(ground);
  // alley paving: paper strip with blue stones
  const alley = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 16), flat(PAPER)); alley.rotation.x = -Math.PI / 2; alley.position.set(0, 0.002, -6); V.add(alley);
  { const r = rng(11); for (let i = 0; i < 40; i++) { const s = cutout(new THREE.CircleGeometry(0.09 + r() * 0.07, 6), BLUE_WASH, 1.12); s.rotation.x = -Math.PI / 2; s.position.set((r() - 0.5) * 2.2, 0.004, 0.5 - r() * 14); V.add(s); } }
  // house walls along the alley, with a side street on the right at z -3 .. -4.6 and the alley's end at z -14
  const wallSpecs = [[-1.5, 0.5, -14, 3.2], [1.5, 0.5, -3, 3.4], [1.5, -4.6, -14, 3.0]];
  wallSpecs.forEach(([x, z0, z1, h], i) => {
    const len = z0 - z1, w = M(paperBox(0.5, h, len, 20 + i, 0.02), i === 1 ? BLUE : BLUE, 0.03, [0.04, 0, 0], PINK);
    paint(w, BLUE); w.position.set(x + Math.sign(x) * 0.25, h / 2, (z0 + z1) / 2); V.add(w);
    // paper windows and doors
    for (let z = z0 - 0.9; z > z1 + 0.6; z -= 1.6) {
      const win = cutout(new THREE.PlaneGeometry(0.45, 0.6), YELLOW_WASH, 1.12);
      win.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; win.position.set(x - Math.sign(x) * 0.005, 1.9, z); V.add(win);
    }
  });
  const endWall = M(paperBox(4, 3.6, 0.5, 30, 0.02), BLUE, 0.03); endWall.position.set(0, 1.8, -14.3); V.add(endWall);
  // doorframe around the doorstep (frames frame 0)
  [-0.62, 0.62].forEach(x => { const p = M(paperBox(0.16, 2.3, 0.2, 40 + x * 10), INK, 0.015); paint(p, VIOLET); p.position.set(x, 1.15, 1.25); V.add(p); });
  { const lintel = M(paperBox(1.5, 0.18, 0.22, 44), VIOLET, 0.015); lintel.position.set(0, 2.35, 1.25); V.add(lintel); }
  // paper sun
  { const s = cutout(new THREE.CircleGeometry(3, 24), YELLOW, 1.05); s.position.set(-6, 14, -60); V.add(s); }

  // rat (3D, heading along -z when yaw = 0)
  function makeRat(color) {
    const g = new THREE.Group();
    const body = M(new THREE.IcosahedronGeometry(1, 1), color, 0.06, [0.05, 0.02, 0], color === PINK ? BLUE : PINK); body.scale.set(0.13, 0.1, 0.24); body.position.y = 0.11; g.add(body);
    const head = M(new THREE.ConeGeometry(0.075, 0.2, 7), color, 0.012); head.rotation.x = -Math.PI / 2; head.position.set(0, 0.12, -0.3); g.add(head);
    [-0.05, 0.05].forEach(x => { const e = M(new THREE.CylinderGeometry(0.04, 0.04, 0.01, 10), color, 0.008); e.rotation.x = Math.PI / 2; e.position.set(x, 0.19, -0.22); g.add(e); });
    const tail = M(new THREE.CylinderGeometry(0.008, 0.014, 0.42, 5), INK, 0.004); tail.rotation.x = Math.PI / 2 - 0.25; tail.position.set(0, 0.07, 0.42); g.add(tail);
    const legs = [[-0.07, -0.12], [0.07, -0.12], [-0.07, 0.12], [0.07, 0.12]].map(([x, z]) => { const l = M(new THREE.CylinderGeometry(0.015, 0.015, 0.08, 5), INK, 0.004); l.position.set(x, 0.04, z); g.add(l); return l; });
    g.userData = { body, legs };
    return g;
  }
  const rat = makeRat(PINK); V.add(rat); rat.add(shadowOval(0.16, 0.3)); rat.scale.setScalar(2.2);
  // rat path: P23 tail (enters from the alley's end) → frame 0 → P01 (turns into the side street)
  const RAT_LOOP_IN = 56.37 + 2.6;              // global time the rat appears again in P23
  function ratAt(tg) {
    // returns {x, z, yaw, visible}
    if (tg >= RAT_LOOP_IN) {                     // running in from the far end, towards you
      const k = (tg - RAT_LOOP_IN) / (60.4 - RAT_LOOP_IN);
      return { x: lerp(-0.4, 0, k), z: lerp(-11, -5.2, k), yaw: 0.05, visible: true };
    }
    if (tg < 0.63) {                             // P01: keeps running, swerves right into the side street
      const tq = on2s(tg);
      if (tq < 0.35) return { x: 0, z: lerp(-5.2, -3.9, tq / 0.35), yaw: 0, visible: true };
      const k = (tq - 0.35) / 0.28;
      return { x: lerp(0, 1.9, k), z: lerp(-4.0, -3.75, k), yaw: -Math.PI / 2 * clamp(k * 2.5), visible: true };
    }
    return { visible: false };
  }

  // field: mud strip, plough furrows
  const field = new THREE.Mesh(new THREE.PlaneGeometry(30, 26), flat(MUD)); field.rotation.x = -Math.PI / 2; field.position.set(0, 0.003, -38); V.add(field);
  for (let i = 0; i < 14; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 26), flat(BLUE)); f.rotation.x = -Math.PI / 2; f.position.set(-13 + i * 2, 0.005, -38); V.add(f); }
  // castle (z -70): towers and keep, with banner and lit window
  const castle = new THREE.Group(); castle.position.set(0, 0, -70); V.add(castle);
  { const keep = M(paperBox(10, 9, 6, 50, 0.015), BLUE, 0.12, [0.25, 0, 0], PINK); paint(keep, BLUE); keep.position.y = 4.5; castle.add(keep);
    [-6, 6].forEach((x, i) => { const tw = M(new THREE.CylinderGeometry(2, 2.2, 14, 8), BLUE, 0.12); tw.position.set(x, 7, 0); castle.add(tw);
      const roof = M(new THREE.ConeGeometry(2.5, 3.5, 8), VIOLET, 0.1); roof.position.set(x, 15.7, 0); castle.add(roof); });
    for (let i = 0; i < 5; i++) { const c = M(paperBox(1.1, 1.2, 6.2, 60 + i, 0.02), BLUE, 0.08); c.position.set(-4 + i * 2, 9.6, 0); castle.add(c); }
  }
  const pole = M(new THREE.CylinderGeometry(0.12, 0.12, 4, 6), INK, 0.03); pole.position.set(6, 19, -70); V.add(pole);
  const bannerGeo = new THREE.PlaneGeometry(3, 1.6, 6, 1);
  const banner = new THREE.Mesh(bannerGeo, flat(PINK)); banner.position.set(7.6, 20.1, -70); V.add(banner);
  const bannerBase = bannerGeo.attributes.position.array.slice();
  const castleWin = cutout(new THREE.PlaneGeometry(1.4, 2.2), YELLOW, 1.1); castleWin.position.set(0, 7, -66.98); V.add(castleWin);
  const lord = new THREE.Group(); lord.position.set(0, 6.4, -66.95); V.add(lord);
  { const hb = new THREE.Mesh(new THREE.CircleGeometry(0.32, 16), flat(INK)); hb.position.y = 0.95; lord.add(hb);
    const sb = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), flat(INK)); sb.position.y = 0.25; lord.add(sb);
    const crown = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.22), flat(YELLOW)); crown.position.set(0, 1.32, 0.001); lord.add(crown); }

  // barrier on the road (P07)
  const barrier = new THREE.Group(); barrier.position.set(8, 0, -36); barrier.rotation.y = -Math.PI / 2.6; V.add(barrier);
  { [-1.4, 1.4].forEach(x => { const p = M(paperBox(0.25, 1.4, 0.25, 70 + x, 0.03), YELLOW, 0.025); p.position.set(x, 0.7, 0); barrier.add(p); }); }
  const bar = new THREE.Group(); bar.position.set(-1.4, 1.25, 0); barrier.add(bar);
  const barMesh = M(paperBox(3.0, 0.22, 0.14, 75, 0.02), PINK, 0.025, [0.03, -0.02, 0], BLUE); barMesh.position.x = 1.5; bar.add(barMesh);

  // week: seven day cards on the ground (P08); days 1-3 flip to the lord's side
  const days = [];
  for (let i = 0; i < 7; i++) {
    const card = new THREE.Group(); card.position.set(3 - 0.69 + i * 0.23, 0.01, -31.5); V.add(card);
    const front = M(new THREE.BoxGeometry(0.19, 0.012, 0.28), PAPER, 0.008); card.add(front);
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.03), flat(INK)); mark.rotation.x = -Math.PI / 2; mark.position.y = 0.0065; card.add(mark);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.26), flat(PINK)); back.rotation.x = Math.PI / 2; back.position.y = -0.0065; card.add(back);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.05), flat(INK)); flag.rotation.x = Math.PI / 2; flag.position.set(0, -0.007, -0.02); card.add(flag);
    days.push(card);
  }
  // boots (P09)
  const boots = new THREE.Group(); boots.position.set(3, 0, -30.85); V.add(boots);
  [-0.13, 0.13].forEach(x => { const b = M(paperBox(0.14, 0.12, 0.3, 80 + x, 0.06), VIOLET, 0.012); b.position.set(x, 0.06, 0); boots.add(b);
    const leg = M(new THREE.CylinderGeometry(0.06, 0.07, 0.5, 8), PAPER, 0.01); leg.position.set(x, 0.37, 0.06); boots.add(leg); });
  const mudRing = new THREE.Mesh(new THREE.CircleGeometry(0.42, 10), flat(BLUE)); mudRing.rotation.x = -Math.PI / 2; mudRing.position.set(3, 0.006, -30.85); V.add(mudRing);

  // packed village (P10): houses and people pop in
  const crowd = [];
  { const r = rng(91);
    for (let i = 0; i < 26; i++) {
      const h = new THREE.Group(), w = 1.6 + r() * 1.4, hh = 1.4 + r() * 1.2;
      const body = M(paperBox(w, hh, 1.6, 100 + i, 0.04), r() < 0.5 ? PAPER : BLUE_WASH, 0.04); body.position.y = hh / 2; h.add(body);
      const roof = M(new THREE.ConeGeometry(w * 0.8, 1, 4), BLUE, 0.04); roof.rotation.y = Math.PI / 4; roof.position.y = hh + 0.5; h.add(roof);
      h.position.set((r() - 0.5) * 30, 0, -24 - r() * 26); h.userData.start = r() * 1.2; V.add(h); crowd.push(h);
    }
    for (let i = 0; i < 40; i++) {
      const p = new THREE.Group(), body = M(new THREE.CylinderGeometry(0.16, 0.26, 0.9, 7), BLUE_WASH, 0.02); body.position.y = 0.45; p.add(body);
      const head = M(new THREE.IcosahedronGeometry(0.17, 1), PAPER, 0.02); head.position.y = 1.07; p.add(head);
      p.position.set((r() - 0.5) * 14, 0, -26 - r() * 10); p.userData.start = 0.2 + r() * 1.3; V.add(p); crowd.push(p);
    }
  }
  const you10 = new THREE.Group(); V.add(you10); you10.position.set(0.4, 0, -27);
  { const b = M(new THREE.CylinderGeometry(0.2, 0.3, 1.0, 7), PINK, 0.03, [0.04, 0, 0], BLUE); b.position.y = 0.5; you10.add(b);
    const h = M(new THREE.IcosahedronGeometry(0.19, 1), PINK, 0.03); h.position.y = 1.18; you10.add(h); }
  // strips (P11): field cut into thinner and thinner strips; yours is pink
  const strips = [];
  for (let i = 0; i < 16; i++) { const s = M(new THREE.BoxGeometry(1, 0.05, 9), PAPER, 0.03); s.position.set(20, 0.03, -40); V.add(s); strips.push(s); }

  // =====================================================================
  // MAP (x 100): Europe on a sea-blue board, plague dots, stamps, bill, giant rat shadow
  // =====================================================================
  const Mz = zones.map;
  const table = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), flat(YELLOW_WASH)); table.rotation.x = -Math.PI / 2; Mz.add(table);
  const sea = M(new THREE.BoxGeometry(2.1, 0.03, 2.4), BLUE, 0.02); sea.position.y = 0.015; Mz.add(sea);
  const ll = (lon, lat) => new THREE.Vector2((lon - 15) * 0.034, (lat - 53) * 0.04);
  const land = (pts, color = PAPER) => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([a, b]) => ll(a, b))));
    const m = cutout(g, color, 1.0); m.rotation.x = -Math.PI / 2; m.position.y = 0.033;
    const edge = new THREE.Mesh(g, flat(INK)); edge.position.set(0.006, -0.006, -0.003); m.add(edge); // ink offset = misregistration
    Mz.add(m); return m;
  };
  land([[-9, 43], [-9, 37], [-6, 36.5], [-2, 36.7], [0, 38.5], [3, 42], [3.2, 43.3], [6, 43], [8, 44], [10, 44], [13.5, 41.5], [15.8, 38], [16.5, 39.8],
    [18.5, 40.2], [16, 41.5], [13.5, 43.7], [12.4, 45.5], [13.7, 45.6], [15, 44], [19.5, 41.8], [20, 39.5], [22, 36.8], [24, 38], [23, 40.5], [26, 40.8],
    [28, 41.5], [28, 43], [30, 45.5], [33, 46], [36, 47], [40, 47], [40, 66], [31, 70], [25, 71], [15, 68.5], [10, 63.5], [5, 61], [6, 58], [10.5, 59],
    [12.5, 56.2], [12.8, 55.4], [10, 57.6], [8, 57], [8.5, 55], [8.5, 54], [6, 53.5], [4, 52], [1.6, 51], [-1.5, 49.7], [-4.7, 48.5], [-1.2, 46], [-1.5, 43.5]]);
  land([[14, 54], [21, 54.5], [21, 57], [24, 57.5], [24, 60], [30, 60], [22, 60.3], [21.5, 63], [25, 65.5], [22, 65.8], [18, 63], [17, 61], [19, 59.5], [16.5, 56.5], [14, 55.4]], BLUE)
    .position.y = 0.036;
  land([[-5.7, 50], [1.5, 51], [1.7, 52.8], [0, 54], [-2, 57.6], [-5, 58.6], [-6.2, 56.5], [-4.8, 54.8], [-3, 54], [-4.5, 53.2], [-4.2, 51.6]]);
  land([[-10, 51.6], [-6, 52], [-6, 54], [-8, 55.2], [-10, 54]]);
  const plague = [[15.5, 38.2], [5.4, 43.3], [8.9, 44.4], [11.2, 43.8], [2.2, 41.4], [4.8, 45.8], [2.3, 48.9], [-0.1, 51.5], [6.9, 50.9], [16.4, 48.2], [10, 53.5], [5.3, 60.4]]
    .map(([a, b], i) => { const v = ll(a, b), d = M(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12), PINK, 0.008); d.position.set(v.x, 0.05, -v.y); d.userData.i = i; Mz.add(d); return d; });
  // stamps (P04): a shackle stamp (pink) and a coin stamp (yellow)
  function shackleGeo(r = 1) { return new THREE.TorusGeometry(r, r * 0.28, 8, 20, TAU * 0.78); }
  const stampA = new THREE.Group(), stampB = new THREE.Group();
  { const d = M(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 16), PINK, 0.012, [0.02, 0, 0.015], BLUE); stampA.add(d);
    const s = M(shackleGeo(0.1), INK, 0.004); s.rotation.x = -Math.PI / 2; s.position.y = 0.04; stampA.add(s);
    const d2 = M(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 16), YELLOW, 0.012); stampB.add(d2);
    const c = M(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 14), PAPER, 0.006); c.position.y = 0.04; stampB.add(c); }
  stampA.position.set(-0.3, 0.08, 0.15); stampB.position.set(0.32, 0.08, -0.05); Mz.add(stampA, stampB);
  // bill (P05): standing parchment that unrolls upwards, wax seal
  const bill = new THREE.Group(); bill.position.set(0, 0.25, 0); Mz.add(bill);
  const billSheet = new THREE.Group(); bill.add(billSheet);
  { const sheet = cutout(new THREE.PlaneGeometry(0.9, 1.3).translate(0, 0.65, 0), PAPER, 1.0); billSheet.add(sheet);
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 1.34).translate(0, 0.65, 0), flat(INK)); edge.position.z = -0.003; billSheet.add(edge);
    for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(i % 3 === 2 ? 0.35 : 0.62, 0.035), flat(INK)); l.position.set(i % 3 === 2 ? 0.12 : -0.02, 1.15 - i * 0.12, 0.002); billSheet.add(l); }
    const total = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.05), flat(INK)); total.position.set(-0.02, 0.18, 0.002); billSheet.add(total); }
  const seal = M(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 14), PINK, 0.01, [0.012, -0.01, 0], BLUE); seal.rotation.x = Math.PI / 2; seal.position.set(0.25, 0.32, 0.03); bill.add(seal);
  const roll = M(new THREE.CylinderGeometry(0.05, 0.05, 0.96, 10), YELLOW_WASH, 0.008); roll.rotation.z = Math.PI / 2; bill.add(roll);
  // giant rat shadow (P20)
  const ratShape = new THREE.Shape();
  ratShape.absellipse(0, 0, 0.55, 0.32, 0, TAU);
  const ratFlat = new THREE.Group(); Mz.add(ratFlat);
  { const body = cutout(new THREE.ShapeGeometry(ratShape), PINK, 1.04); ratFlat.add(body);
    const headS = new THREE.Shape([new THREE.Vector2(0.45, 0.2), new THREE.Vector2(0.95, 0), new THREE.Vector2(0.45, -0.2)]);
    ratFlat.add(cutout(new THREE.ShapeGeometry(headS), PINK, 1.04));
    const ear = cutout(new THREE.CircleGeometry(0.11, 12), PINK, 1.12); ear.position.set(0.48, 0.22, 0.001); ratFlat.add(ear);
    const tailS = new THREE.Shape([new THREE.Vector2(-0.5, 0.03), new THREE.Vector2(-1.4, 0.25), new THREE.Vector2(-1.45, 0.2), new THREE.Vector2(-0.5, -0.04)]);
    ratFlat.add(cutout(new THREE.ShapeGeometry(tailS), INK, 1.0));
    const eye = new THREE.Mesh(new THREE.CircleGeometry(0.035, 8), flat(INK)); eye.position.set(0.66, 0.06, 0.002); ratFlat.add(eye); }
  ratFlat.rotation.x = -Math.PI / 2;

  // =====================================================================
  // PANELS (x 200): "real history" diorama (left) vs "your timeline" (right)
  // =====================================================================
  const Pz = zones.panel;
  const pfloor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), flat(YELLOW_WASH)); pfloor.rotation.x = -Math.PI / 2; Pz.add(pfloor);
  const backL = M(paperBox(3.6, 2.6, 0.06, 201, 0.01), PAPER, 0.02); backL.position.set(-2, 1.3, -0.6); Pz.add(backL);
  const backR = M(paperBox(3.6, 2.6, 0.06, 202, 0.01), BLUE_WASH, 0.02); backR.position.set(2, 1.3, -0.6); Pz.add(backR);
  const divider = M(paperBox(0.12, 2.8, 1.6, 203, 0.01), INK, 0.01); divider.position.set(0, 1.4, 0.1); Pz.add(divider);
  { const s = cutout(new THREE.CircleGeometry(0.35, 20), YELLOW, 1.08); s.position.set(-1.1, 2.1, -0.56); Pz.add(s); }
  const person = (color, seed) => {
    const p = new THREE.Group(), b = M(paperBox(0.16, 0.42, 0.05, seed, 0.06), color, 0.012); b.position.y = 0.21; p.add(b);
    const h = M(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 12), color, 0.012); h.rotation.x = Math.PI / 2; h.position.y = 0.52; p.add(h);
    return p;
  };
  const six = [];
  for (let i = 0; i < 6; i++) { const p = person(PAPER, 210 + i); p.position.set(-2 - 1.1 + i * 0.44, 0, 0); Pz.add(p); six.push(p); }
  const coins = [];
  for (let i = 0; i < 10; i++) { const c = M(new THREE.CylinderGeometry(0.11, 0.11, 0.035, 14), PINK, 0.008, [0.01, 0, 0.008], BLUE); c.position.set(-2 + (i % 2) * 0.01, 0.02 + i * 0.04, 0.55); Pz.add(c); coins.push(c); }
  const gens = [0, 1, 2].map(i => { const p = person(PAPER, 230 + i); p.position.set(2 - 0.45 + i * 0.45, 0, 0.1); p.scale.setScalar(1 - i * 0.12); Pz.add(p); return p; });
  const plough = M(paperBox(1.5, 0.06, 0.06, 240, 0.02), YELLOW, 0.01); plough.position.set(2, 0.18, 0.25); Pz.add(plough);
  { const c = M(paperBox(0.7, 0.8, 0.05, 241, 0.03), BLUE, 0.012); c.position.set(2.9, 1.5, -0.55); Pz.add(c);
    [2.7, 3.1].forEach(x => { const tw = M(paperBox(0.18, 1.0, 0.05, 242 + x, 0.03), BLUE, 0.012); tw.position.set(x, 1.6, -0.54); Pz.add(tw); }); }
  const mudL = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.2), flat(MUD)); mudL.rotation.x = -Math.PI / 2; mudL.position.set(2, 0.003, 0.1); Pz.add(mudL);
  const arrows = [-0.9, 0.9].map(x => {
    const a = new THREE.Shape([new THREE.Vector2(-0.12, 0.4), new THREE.Vector2(0.12, 0.4), new THREE.Vector2(0.12, 0), new THREE.Vector2(0.28, 0), new THREE.Vector2(0, -0.35), new THREE.Vector2(-0.28, 0), new THREE.Vector2(-0.12, 0)]);
    const m = cutout(new THREE.ShapeGeometry(a), PINK, 1.08); m.position.set(x, 0.9, 1.4); Pz.add(m); return m;
  });

  // =====================================================================
  // WORKSHOP (x 300): bench and the printing press
  // =====================================================================
  const Sz = zones.shop;
  const sfloor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), flat(YELLOW_WASH)); sfloor.rotation.x = -Math.PI / 2; Sz.add(sfloor);
  const swall = M(paperBox(8, 4, 0.1, 301, 0.01), BLUE_WASH, 0.03); swall.position.set(0, 2, -1.6); Sz.add(swall);
  { const w = cutout(new THREE.PlaneGeometry(1.2, 1), YELLOW, 1.08); w.position.set(-1.8, 2.4, -1.54); Sz.add(w); }
  const bench = M(paperBox(2.4, 0.12, 1.0, 302, 0.02), PAPER, 0.02); bench.position.set(0, 0.75, -0.6); Sz.add(bench);
  [-1.05, 1.05].forEach(x => { const l = M(paperBox(0.12, 0.75, 0.9, 303 + x, 0.03), PAPER, 0.015); l.position.set(x, 0.375, -0.6); Sz.add(l); });
  const press = new THREE.Group(); press.position.set(0, 0.81, -0.6); Sz.add(press);
  const pressParts = [
    [paperBox(1.2, 0.12, 0.7, 310, 0.02), [0, 0.06, 0]],          // bed
    [paperBox(0.14, 1.1, 0.14, 311, 0.03), [-0.5, 0.6, 0]],       // posts
    [paperBox(0.14, 1.1, 0.14, 312, 0.03), [0.5, 0.6, 0]],
    [paperBox(1.24, 0.16, 0.2, 313, 0.02), [0, 1.18, 0]],         // head beam
    [new THREE.CylinderGeometry(0.06, 0.06, 0.55, 10), [0, 0.86, 0]], // screw
    [paperBox(0.7, 0.08, 0.45, 314, 0.02), [0, 0.52, 0]],         // platen
  ].map(([g, p]) => { const m = M(g, PINK, 0.012, [0.012, -0.008, 0], BLUE); m.position.set(...p); press.add(m); return m; });
  const lever = M(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 8), PINK, 0.008); lever.rotation.z = Math.PI / 2; lever.position.set(0.35, 0.95, 0); press.add(lever);

  // =====================================================================
  // HAND (viewmodel on the camera): coin, shackle, time clock
  // =====================================================================
  scene.add(camera);
  const hand = new THREE.Group(); camera.add(hand);
  const palm = M(new THREE.IcosahedronGeometry(1, 2), PAPER, 0.08); palm.scale.set(0.085, 0.028, 0.1); hand.add(palm);
  const thumb = M(new THREE.CapsuleGeometry(0.022, 0.06, 4, 8), PAPER, 0.006); thumb.rotation.set(0, 0, 1.1); thumb.position.set(-0.08, 0.012, 0.01); hand.add(thumb);
  const fingers = M(new THREE.CapsuleGeometry(0.035, 0.07, 4, 8), PAPER, 0.006); fingers.rotation.set(Math.PI / 2, 0, 0); fingers.scale.set(1.9, 1, 0.65); fingers.position.set(0.0, 0.01, -0.12); hand.add(fingers);
  const sleeve = M(new THREE.CylinderGeometry(0.055, 0.06, 0.07, 10), BLUE, 0.006); sleeve.rotation.x = Math.PI / 2; sleeve.position.set(0, -0.005, 0.12); hand.add(sleeve);
  const coin = M(new THREE.CylinderGeometry(0.04, 0.04, 0.008, 16), YELLOW, 0.004); hand.add(coin);
  const shackle = M(shackleGeo(0.045), PINK, 0.004, [0.004, -0.003, 0], BLUE); hand.add(shackle);
  const clock = new THREE.Group(); hand.add(clock);
  { const box = M(paperBox(0.09, 0.11, 0.04, 330, 0.03), PINK, 0.004, [0.004, -0.003, 0], BLUE); clock.add(box);
    const face = cutout(new THREE.CircleGeometry(0.032, 16), PAPER, 1.12); face.position.set(0, 0.012, 0.021); clock.add(face);
    const h1 = new THREE.Mesh(new THREE.PlaneGeometry(0.004, 0.024), flat(INK)); h1.position.set(0, 0.022, 0.023); clock.add(h1);
    const h2 = new THREE.Mesh(new THREE.PlaneGeometry(0.018, 0.004), flat(INK)); h2.position.set(0.008, 0.012, 0.023); clock.add(h2);
    const slot = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.008), flat(INK)); slot.position.set(0, -0.03, 0.021); clock.add(slot); }
  // plough handles viewmodel (P06-P07)
  const handles = new THREE.Group(); camera.add(handles);
  [-1, 1].forEach(s => { const h = M(new THREE.CylinderGeometry(0.018, 0.022, 0.9, 6), YELLOW, 0.006); h.rotation.set(-1.15, 0, s * 0.35); h.position.set(s * 0.24, -0.5, -0.55); h.scale.set(0.7, 1, 0.7); handles.add(h); });

  // ---------------------------------------------------------------------
  const everyGroup = [...crowd];
  return {
    update(t, shot) {
      const n = shotNum(shot), tl = shot?.t ?? t, tq = on2s(tl);
      boil.value = Math.floor(t * 12);
      grain.material.uniforms.seed.value = Math.floor(t * 12);

      // zones
      const zone = [3, 4, 5, 20].includes(n) ? 'map' : [14, 15, 16, 22].includes(n) ? 'panel' : [17, 18, 19].includes(n) ? 'shop' : 'village';
      for (const [k, g] of Object.entries(zones)) g.visible = k === zone;
      scene.background.set(PAPER);

      // ---- village ----
      const r = ratAt(t);
      rat.visible = zone === 'village' && r.visible && (n === 1 || n === 23);
      if (rat.visible) {
        rat.position.set(r.x, 0, r.z); rat.rotation.y = r.yaw;
        const gait = Math.floor(t * 15) % 2;
        rat.userData.body.position.y = 0.11 + gait * 0.025;
        rat.userData.legs.forEach((l, i) => { l.rotation.x = (i % 2 === gait ? 0.5 : -0.5); });
      }
      // banner waves on twos (pink only when it is the focus: P06)
      const bp = bannerGeo.attributes.position;
      for (let i = 0; i < bp.count; i++) bp.setZ(i, bannerBase[i * 3 + 2] + Math.sin(bannerBase[i * 3] * 2 + on2s(t) * 6) * 0.15 * (bannerBase[i * 3] + 1.5) / 3);
      bp.needsUpdate = true;
      banner.material = flat(n === 6 ? PINK : YELLOW);
      // lord's window (P13)
      castleWin.children[0].material = flat(n === 13 && tq > 0.45 ? PINK : YELLOW_WASH);
      lord.visible = n === 13 && tq > 0.45;
      // barrier closes (P07)
      bar.rotation.z = n === 7 ? lerp(1.3, 0, backOut(clamp((tq - 0.5) / 0.35))) : n > 7 ? 0 : 1.3;
      barMesh.material = toon(n === 7 ? PINK : YELLOW);
      barrier.visible = n >= 6 && n <= 9;
      // week cards flip (P08)
      days.forEach((c, i) => { const k = i < 3 && n === 8 ? backOut(clamp((tq - 0.6 - i * 0.35) / 0.3)) : i < 3 && n > 8 ? 1 : 0; c.rotation.z = Math.PI * k; c.position.y = 0.01 + Math.sin(Math.PI * clamp(k)) * 0.12; });
      // boots sink (P09)
      boots.position.y = n === 9 ? -0.13 * clamp(tq / 1.1) : 0;
      boots.visible = mudRing.visible = n === 8 || n === 9;
      // village fills up (P10); only there and after
      for (const g of everyGroup) { if (n === 10) pop(g, tl, g.userData.start * 0.9, 0.3); else g.visible = n > 10 && n < 14; }
      if (n === 10) pop(you10, tl, 0.1, 0.3); else you10.visible = false;
      // strips (P11)
      const cuts = n === 11 ? [2, 4, 8, 16][Math.min(3, Math.floor(tq / 0.5))] : 0;
      strips.forEach((s, i) => {
        s.visible = i < cuts; if (!s.visible) return;
        const w = 10 / cuts; s.scale.x = w * 0.96; s.position.x = 20 - 5 + w * (i + 0.5);
        s.children.forEach(c => { c.scale.set(1, 1, 1); });
        s.material = toon(i === Math.floor(cuts / 2) ? PINK : i % 2 ? PAPER : YELLOW_WASH);
      });

      // ---- map ----
      plague.forEach((d, i) => {
        if (n === 3) { const k = clamp((tq - 0.15 - i * 0.14) / 0.25); d.visible = k < 1; d.position.y = 0.05 + Math.sin(k * Math.PI) * 0.25; d.scale.setScalar(1 - k * 0.6); }
        else d.visible = false;
      });
      stampA.visible = stampB.visible = n === 4;
      if (n === 4) {
        const drop = (s, start) => { const k = clamp((tq - start) / 0.35); s.position.y = 0.08 + (1 - backOut(k)) * 1.2; s.visible = k > 0; };
        drop(stampA, 0.5); drop(stampB, 1.6);
      }
      bill.visible = n === 5;
      if (n === 5) { const k = backOut(clamp((tq - 0.1) / 0.7)); billSheet.scale.y = Math.max(0.01, k); roll.position.y = 1.3 * k; seal.visible = tq > 1.2; if (seal.visible) pop(seal, tl, 1.2, 0.3); seal.rotation.x = Math.PI / 2; }
      ratFlat.visible = n === 20;
      if (n === 20) { const k = tq / 2.0; ratFlat.position.set(lerp(-1.5, 1.0, k), 0.08, lerp(0.5, -0.3, k)); ratFlat.rotation.z = 0.3; ratFlat.scale.setScalar(1.1); }

      // ---- panels ----
      six.forEach((p, i) => {
        const fall = i === 1 || i === 4;
        paint(p, n === 14 && i === 2 ? PINK : PAPER);
        p.rotation.x = fall && (n > 14 || tq > 1.0 + i * 0.15) ? -Math.PI / 2 * backOut(clamp((n > 14 ? 9 : tq - 1.0 - i * 0.15) / 0.3)) : 0;
        p.rotation.z = i === 2 && n === 14 ? Math.sin(tq * 9) * 0.25 * clamp((tq - 2.2) / 0.3) : 0;
        p.visible = n === 14 || n === 15 || n === 22;
      });
      coins.forEach((c, i) => { c.visible = (n === 15 && tq > 0.25 + i * 0.18) || n === 22; });
      gens.forEach((g, i) => paint(g, n === 16 && i === 2 ? PINK : PAPER));
      gens.forEach((g, i) => { g.visible = n === 22 || (n === 16 && (i === 0 || tq > 0.4 + i * 0.45)) || (i === 0 && n >= 14); if (n === 16 && i > 0) pop(g, tl, 0.4 + i * 0.45, 0.3, 1 - i * 0.12); });
      arrows.forEach((a, i) => { a.visible = n === 22 && tq > 0.4 + i * 0.25; a.position.y = 0.9 - (Math.floor(t * 4) % 2) * 0.06; });

      // ---- workshop ----
      bench.material = toon(n === 17 ? PINK : PAPER);
      press.visible = n >= 18;
      pressParts.forEach((m, i) => { if (n === 18) pop(m, tl, 0.3 + i * 0.75, 0.3); else { m.visible = true; m.scale.setScalar(1); } });
      lever.visible = false;                      // the last piece never arrives
      press.rotation.x = n === 19 ? -Math.PI / 2 * clamp(backOut(clamp((tq - 0.9) / 0.5))) : 0;
      press.scale.set(1, n === 19 ? lerp(1, 0.55, clamp((tq - 0.9) / 0.5)) : 1, 1);

      // ---- hand viewmodel ----
      hand.visible = [1, 2, 12, 21, 23].includes(n);
      handles.visible = n === 6 || n === 7;
      coin.visible = shackle.visible = clock.visible = false;
      if (n === 1 || n === 23) { hand.position.set(0.17, -0.25, -0.5); hand.rotation.set(0.6, -0.2, 0.1); coin.visible = true; coin.position.set(0, 0.034, -0.01); coin.rotation.set(0, 0, 0); }
      if (n === 2) {
        hand.position.set(0, -0.09, -0.42); hand.rotation.set(0.75, 0, 0);
        const k = clamp((tq - 0.25) / 0.35);
        coin.visible = k < 1; coin.position.set(0, 0.034, -0.01); coin.rotation.set(0, 0, k * 1.6); coin.scale.set(1 - k * 0.6, 1, 1 - k * 0.6);
        shackle.visible = tq > 0.35; shackle.position.set(0, 0.045, -0.01); shackle.rotation.set(-0.2, 0, 0.6); if (shackle.visible) pop(shackle, tl, 0.35, 0.3);
      }
      if (n === 12) {
        hand.position.set(0, -0.09, -0.42); hand.rotation.set(0.75, 0, 0);
        coin.visible = true; coin.scale.setScalar(1); coin.material = toon(PINK);
        const k = clamp((tq - 0.2) / 0.35); coin.position.set(0, 0.034 + (1 - backOut(k)) * 0.35, -0.01); coin.rotation.set(0, 0, (1 - k) * 2);
      } else coin.material = toon(YELLOW);
      if (n === 21) {
        hand.position.set(0, -0.09, -0.42); hand.rotation.set(0.75, 0, 0);
        const phase = tq < 1.3 ? 0 : tq < 2.6 ? 1 : 0; // clock → shackle → clock
        const local = phase ? tq - 1.3 : tq < 1.3 ? tq : tq - 2.6;
        clock.visible = !phase; shackle.visible = !!phase;
        clock.position.set(0, 0.07, -0.01); clock.rotation.set(-0.75, 0, 0);
        shackle.position.set(0, 0.05, -0.01); shackle.rotation.set(-0.2, 0, 0.6);
        pop(phase ? shackle : clock, local, 0, 0.3);
      }
      if (n !== 2 && n !== 21) shackle.scale.setScalar(1);
    },
  };
}
