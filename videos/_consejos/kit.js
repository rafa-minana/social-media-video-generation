// Kit común de los consejos absurdos 5–10: ayudas de puesta en escena (salen de bad-gift/scene.js) y las piezas nuevas (pieces2.js).
// const k = makeKit({ THREE, scene, camera, style, ZX }); luego H.P01 = (s, t) => {…} y return k.run(H, SH).
import { makeBug, hopArc } from '/engine/mascot.js';
import { clayLetters } from '/engine/clay-letters.js';
import { makeProps, clamp, lerp, backOut, easeOut, easeIn, spring, TAU } from '../bad-gift/props.js';
import { makePieces, C } from '../bad-gift/pieces.js';
import { makeKids } from '../bad-gift/kids.js';
import { makeWed } from '../bad-gift/wed.js';
import { makeBday } from '../bad-gift/bday.js';
import { makeFrogs } from '../bad-gift/frogs.js';
import { makeFilm } from '../fake-movie/film.js';
import { makeMop } from '../school-mop/mop.js';
import { makeNew } from './pieces2.js';
const PI = Math.PI, ss = k => { k = clamp(k); return k * k * (3 - 2 * k); };

export function makeKit({ THREE, scene, camera, style: S, ZX }) {
  const K = makeProps({ style: S }), Q = makePieces({ style: S, K }), { word } = clayLetters({ style: S });
  const { at, box, slab, cyl, ball, cap, tube, grp, plane, wall, tex, prop, pose, look } = K, P = S.poses, V = (...a) => new THREE.Vector3(...a);
  const N = makeKids({ K, Q }), M = makeWed({ K, Q, N }), X = makeBday({ K, Q, N }), Y = makeFrogs({ K, Q, N }), J = makeFilm({ K, Q }), D = makeMop({ K, Q, N }), A = makeNew({ K, Q, N, Y, S });
  const all = [], loose = [], toggles = [], hooks = [];

  const glowM = c => new THREE.MeshBasicMaterial({ color: c }), glowP = (w, h, c) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), glowM(c));

  // ---------- luz ----------
  const b0 = { clouds: 0, glow: 0.05 };
  Object.assign(S.world.MOODS, {
    koban: { ...b0, exposure: 0.97, top: 0x8ab0d0, mid: 0xd8e4ec, horizon: 0xf0f4f4, ground: 0x8a94a0, sun: [0xfff0d8, 2.3], sunDir: [-2, 6, 5], hemi: [0xf6faff, 0x8a8a90, 1.1], fog: [0xe8f0f4, 40, 120] },
    home: { ...b0, exposure: 0.97, top: 0x8ab0d0, mid: 0xe8dcc0, horizon: 0xfaf0d8, ground: 0x9a8868, sun: [0xffeccc, 2.3], sunDir: [-2, 6, 5], hemi: [0xfff6e6, 0x9a8a70, 1.05], fog: [0xf6ead0, 40, 120] },
    store: { ...b0, exposure: 0.97, top: 0x9ac0dc, mid: 0xe4eef0, horizon: 0xf8faf6, ground: 0x9aa4a4, sun: [0xfffaf0, 2.2], sunDir: [-2, 6, 5], hemi: [0xffffff, 0xa0a4a0, 1.15], fog: [0xf0f6f6, 40, 120] },
    storm: { ...b0, exposure: 0.95, top: 0x3a4660, mid: 0x5f7088, horizon: 0x8a9aa8, ground: 0x4a5a58, sun: [0xdfe8f4, 1.7], sunDir: [-2, 6, 5], hemi: [0xc8d8ec, 0x5a6468, 1.05], fog: [0x6f8094, 14, 40] },
    dim: { ...b0, exposure: 0.95, top: 0x3a3a60, mid: 0x5a5478, horizon: 0x7a6a88, ground: 0x4a4460, sun: [0xffe0b0, 1.9], sunDir: [-2, 6, 5], hemi: [0xb0a8d8, 0x6a5a68, 1.0], fog: [0x5a5478, 40, 120] },
    train: { ...b0, exposure: 0.97, top: 0x9ac0dc, mid: 0xe4eef0, horizon: 0xf8faf6, ground: 0x9aa4a4, sun: [0xfff6e4, 2.2], sunDir: [-2, 6, 5], hemi: [0xffffff, 0xa0a4a0, 1.15], fog: [0xf0f6f6, 40, 120] },
    garage: { ...b0, exposure: 0.95, top: 0x6a7078, mid: 0x8a9098, horizon: 0xa8aeb4, ground: 0x5a6068, sun: [0xfff4d8, 2.0], sunDir: [-1, 6, 5], hemi: [0xe8ecf4, 0x6a6a70, 1.05], fog: [0x8a9098, 14, 40] },
    dusk: { ...b0, exposure: 0.95, top: 0x3a4a80, mid: 0x9a7a98, horizon: 0xf0a888, ground: 0x6a6070, sun: [0xffd0a8, 2.1], sunDir: [-3, 6, 5], hemi: [0xd8c8f0, 0x7a6a70, 1.05], fog: [0xc89aa0, 18, 60] },
    stage: { ...b0, exposure: 0.95, top: 0x2f8a70, mid: 0x5ab49a, horizon: 0xb8e4d4, ground: 0x4a8a78, sun: [0xfff2e0, 2.3], sunDir: [-2, 6, 5], hemi: [0xfff6ea, 0xa89880, 1.2], fog: [0x8ad4bc, 40, 120] },
    night: { ...b0, exposure: 1.0, top: 0x141a48, mid: 0x2a2f6a, horizon: 0x5a4a8a, ground: 0x2a2a4a, sun: [0xe0e4ff, 2.2], sunDir: [-2, 6, 5], hemi: [0xc0c8f4, 0x6a6a88, 1.1], fog: [0x2a2f6a, 40, 120] },
    day: { ...b0, exposure: 1.0, top: 0x3f8fd8, mid: 0x86c0ea, horizon: 0xdff0f6, ground: 0x8a9a90, sun: [0xfff0d4, 2.5], sunDir: [-3, 6, 5], hemi: [0xe4f0fc, 0x8a8a74, 1.05], fog: [0xcfe6f2, 18, 60] },
    gold: { ...b0, exposure: 1.0, top: 0x5a9ad8, mid: 0xf6c8a0, horizon: 0xffe4b0, ground: 0x9a8a80, sun: [0xffe0b0, 2.5], sunDir: [-3, 6, 5], hemi: [0xfff0e0, 0x9a8a7a, 1.05], fog: [0xffe0c0, 18, 60] },
  });
  S.backdrop({ mood: 'day' });
  const { sun } = S.lights({ shadowSize: 6 });
  const Z = {}; for (const [k, x] of Object.entries(ZX)) { Z[k] = grp(); Z[k].position.x = x; scene.add(Z[k]); }
  const add = (z, o, x = 0, y = 0, zz = 0, ry = 0) => { o.position.set(x, y, zz); if (ry) o.rotation.y = ry; Z[z].add(o); return o; };

  // ---------- texturas y decorados comunes ----------
  const rep = (t, x, y) => { t = t.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); t.needsUpdate = true; return t; };
  const planks = (c1, c2) => tex(512, 512, (g, w, h) => { for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(0, i * h / 6, w, h / 6); g.fillStyle = 'rgba(60,30,10,.35)'; g.fillRect(0, i * h / 6, w, 3); g.fillRect(((i * 197) % 400) + 40, i * h / 6, 3, h / 6); } });
  const tiles = (c1, c2, n = 6, line = '#d8d0c2') => tex(384, 384, (g, w, h) => { g.fillStyle = line; g.fillRect(0, 0, w, h); const s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? c1 : c2; g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4); } });
  const floor = (z, map, rx = 3, ry = 3, w = 6, d = 7, zz = 0.8) => { const f = plane(w, d, 0xffffff, { map: rep(map, rx, ry) }); add(z, f, 0, 0, zz); f.rotation.x = -PI / 2; return f; };
  const sides = (z, c, x = 2.4, d = 6, zz = 0.8) => { for (const s of [-1, 1]) add(z, wall(d, 4.6, c), s * x, 2.3, zz).rotation.y = -s * PI / 2; };
  const sky = (z, zz = -14) => { for (let i = 0; i < 5; i++) { const g = grp(); for (const [x, y, r] of [[0, 0, 0.7], [0.7, -0.1, 0.5], [-0.7, -0.12, 0.52], [0.25, 0.3, 0.5]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), glowM(0xf8fcff)); b.position.set(x, y, 0); b.scale.z = 0.4; g.add(b); } add(z, g, -7 + i * 3.6, 6.2 + (i % 2) * 1.3, zz); } };
  const TREE = (s = 1, c = 0x4f9a4a) => { const g = grp(cyl(0.09, 0.12, 1.5, 0x7a4e2c, 0, 0.75, 0)); for (const [x, y, z, r] of [[0, 1.9, 0, 0.55], [0.4, 1.65, 0.1, 0.4], [-0.4, 1.7, 0, 0.42], [0.1, 2.3, 0, 0.42]]) g.add(ball(r, c, x, y, z)); g.scale.setScalar(s); return g; };
  const HOUSE = (w, h, c, roof = 0x5a6a80) => { const g = grp(slab(w, h, 2, c, 0, h / 2, 0)), r = prop(new THREE.ConeGeometry(w * 0.86, 1.0, 4), roof); r.position.y = h + 0.45; r.rotation.y = PI / 4; g.add(r); for (const x of [-1, 1]) g.add(box(w * 0.24, 0.55, 0.05, 0x9fc4d8, x * w * 0.24, h * 0.66, 1.01), box(w * 0.28, 0.05, 0.08, 0xfaf6ea, x * w * 0.24, h * 0.66 - 0.3, 1.02)); return g; };
  const ground = (z, c1, c2, walkZ = -0.4, walkD = 3) => { const road = plane(24, 7, c1); add(z, road, 0, 0, 4.6); road.rotation.x = -PI / 2; const w = add(z, slab(24, 0.06, walkD, c2, 0, 0, 0), 0, -0.029, walkZ); add(z, box(24, 0.09, 0.14, 0xe4ded0, 0, 0, 0), 0, 0.0, walkZ + walkD / 2 + 0.05); const bk = plane(40, 26, 0x8fb480); add(z, bk, 0, -0.012, -14.8); bk.rotation.x = -PI / 2; return w; };

  const letters = (list) => { const g = grp(); list.forEach(([t, o]) => word(t, { parent: g, back: 0x1c2f52, ...o })); g.children.forEach(l => { l.home = l.position.clone(); }); g.traverse(o => { o.castShadow = false; }); return g; };
  const cast = (p, k = 1) => { p.k = p.k0 = k; all.push(p); scene.add(p); return p; }, L1 = o => { scene.add(o); loose.push(o); return o; }, tog = o => { toggles.push(o); return o; };
  const LET = (t, h, c, o = {}) => letters([[t, { x: 0, y: 0, h, w: h * 0.62, r: h * 0.13, gap: h * 0.27, color: c, edge: h * 0.075, ...o }]]);
  const bug = makeBug({ style: S }); scene.add(bug); bug.rotation.order = 'YXZ';
  const yaw = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  const put = (p, z, x, zz, ry = 0, y = 0) => { p.visible = true; p.position.set(ZX[z] + x, y, zz); p.rotation.set(0, ry, 0); p.scale.setScalar(p.k ?? 1); };
  const toCam = (x, z, zone) => yaw(x, z, camera.position.x - ZX[zone], camera.position.z);
  const bugAt = (zone, x, y, z, s, o = {}, t = 0, rot = null) => { bug.visible = true; bug.position.set(ZX[zone] + x, y, z); Array.isArray(s) ? bug.scale.set(...s) : bug.scale.setScalar(s); bug.rotation.set(...(rot ?? [0, toCam(x, z, zone), 0])); bug.bug.update(t, { blink: false, ...o }); };
  // brazo que llega a un punto del mundo (dos huesos, exacto): se llama después de pose()
  const reach = (p, side, w) => { const tk = p.userData.toon, el = tk.hands[side].parent, sh = el.parent; p.updateWorldMatrix(true, true); const d = tk.torso.worldToLocal(w.clone()).sub(sh.position), A = 0.24, B = 0.22, L = clamp(d.length(), 0.08, 0.455); d.setLength(L); const b = Math.acos(clamp((L * L - A * A - B * B) / (2 * A * B), -1, 1)), vy = -A - B * Math.cos(b), vz = B * Math.sin(b), f = Math.asin(clamp(d.x / -vy, -1, 1)), y1 = Math.cos(f) * vy; sh.rotation.set(Math.atan2(d.z, d.y) - Math.atan2(vz, y1), 0, f); el.rotation.set(-b, 0, 0); p.updateWorldMatrix(true, true); };
  const headW = (p, x, y, z) => { p.updateWorldMatrix(true, true); return p.userData.toon.head.localToWorld(V(x, y, z)); };
  const W3 = (zone, x, y, z) => V(ZX[zone] + x, y, z);
  const show = (o, zone, x, y, z, s = 1, r = [0, 0, 0]) => { o.visible = true; o.position.set(ZX[zone] + x, y, z); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(Math.max(1e-3, s)); o.rotation.set(...r); return o; };
  const shake = (a, t) => { camera.position.x += a * Math.sin(t * 91); camera.position.y += a * Math.sin(t * 113 + 1); };
  const punch = f => { camera.fov = 60 - f; camera.updateProjectionMatrix(); };
  const bump = (s, t0, amp = 5) => { punch(s > t0 ? amp * Math.exp(-(s - t0) * 9) : 0); };
  const JOY = { eyes: 'happy', mouth: 'grin', brows: 'raised' }, AWE = { eyes: 'wide', mouth: 'o', brows: 'raised' }, CALM = { eyes: 'open', mouth: 'smile', brows: 'flat' }, SHY = { eyes: 'open', mouth: 'wavy', brows: 'worried' }, MAD = { eyes: 'open', mouth: 'frown', brows: 'angry' };
  const stampIn = (l, s, t0, dur = 0.14) => { const k = clamp((s - t0) / dur), q = s > t0 + dur ? spring(s - t0 - dur, 3, 7) : 0; l.visible = k > 0; l.position.copy(l.home); l.position.z += (1 - k * k) * 1.6; l.position.y += (1 - k * k) * 0.5; l.scale.set(1 + 0.14 * q, 1 - 0.16 * q, 1); };
  const starG = (() => { const s = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + PI / 2, r = i % 2 ? 0.3 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return new THREE.ShapeGeometry(s); })(), stars = Array.from({ length: 5 }, () => L1(new THREE.Mesh(starG, glowM(0xfff2a0)))), puffs = Array.from({ length: 8 }, () => L1(ball(1, 0xffffff, 0, 0, 0)));
  const mats = Array.from({ length: 34 }, (_, i) => L1(box(0.07, 0.045, 0.012, [0xf0508a, 0xffd23a, 0x4fb0e0, 0xffffff, 0x5ab06a][i % 5], 0, 0, 0)));
  function base() { all.forEach(p => { p.visible = false; p.k = p.k0; p.userData.toon.head.scale.set(1, 1, 1); for (const g in p.gear ?? {}) p.gear[g].visible = false; if (p.beard) { p.beard.visible = false; p.beard.scale.setScalar(1); } }); for (const o of [bug, ...loose, ...toggles]) o.visible = false; bug.wings.visible = false; hooks.forEach(f => f()); scene.updateMatrixWorld(); }
  const stars5 = (zone, x, y, z, R, s, sz = 0.045) => stars.forEach((m, i) => { const a = i / 5 * TAU + 0.4, k = Math.max(0, Math.sin(s * 9 + i * 1.7)); show(m, zone, x + Math.cos(a) * R, y + Math.sin(a) * R * 0.8, z, sz * k + 0.001, [0, 0, s * 2]); });
  const puff = (zone, x, y, z, u, R = 0.7, sz = 0.1) => { if (u > 0 && u < 0.5) puffs.forEach((m, i) => { const a = i / 8 * TAU, k = easeOut(u / 0.5); show(m, zone, x + Math.cos(a) * R * k, y + Math.sin(a) * R * 0.35 * k + 0.1 * k, z, sz * Math.sin(PI * clamp(u / 0.5)) + 0.001); }); };
  const person = (p, z, x, zz, ry, ps, f, y = 0) => { put(p, z, x, zz, ry, y); pose(p, { ...P.stand, ...ps }); look(p, f.look ? { ...f, look: [f.look[0], -f.look[1]] } : f); };   // en la cara, y positiva mira abajo: aquí se escribe al revés
  const headOf = (p, zone) => { const h = headW(p, 0, 0, 0); return [h.x - ZX[zone], h.y, h.z, p.userData.toon.R * (p.k ?? 1)]; };
  const confetti = (zone, s, z = 0.2) => mats.forEach((m, i) => { const x = -1.1 + 2.2 * ((i * 0.618) % 1), v = 0.7 + 0.5 * ((i * 0.37) % 1), y = 2.9 - ((s * v * 1.6 + (i * 0.29) % 1 * 2.4) % 2.9); show(m, zone, x + 0.05 * Math.sin(s * 5 + i), Math.max(0.02, y), z - 0.5 * ((i * 0.41) % 1), 1, [s * 5 + i, s * 4 + i * 2, i]); });
  const boomBits = (L, zone, x, y, z, u, R = 1, sz = 0.055, fl = 0.02) => { if (u > 0 && u < 0.9) L.forEach((m, i) => { const a = i * 2.4, q = 0.5 + 0.6 * ((i * 0.37) % 1), X0 = x + Math.cos(a) * R * q * u * 1.7, Y0 = y + (2.6 + 1.3 * ((i * 0.53) % 1)) * u - 4.6 * u * u, r = sz * (0.6 + 0.7 * ((i * 0.29) % 1)); if (Y0 > fl) show(m, zone, X0, Y0, z + Math.sin(a) * 0.5 * u + 0.1, [r, r * 0.8, r]); }); };
  const WOE = { eyes: 'wide', mouth: 'wavy', brows: 'worried' }, SCREAM = { eyes: 'wide', mouth: 'shout', brows: 'worried' }, MEH = { eyes: 'half', mouth: 'flat', brows: 'raised' }, HUFF = { eyes: 'half', mouth: 'frown', brows: 'worried' }, PROUD = { eyes: 'closed', mouth: 'grin', brows: 'raised' };
  const word3 = (g, s, t0, dt = 0.05, x = 0, y = 1.8, z = 0.3, k = 1) => { g.visible = true; g.position.set(x, y, z); g.scale.setScalar(k); g.children.forEach((l, i) => stampIn(l, s, t0 + i * dt)); };
  const walk = (s, v = 9, a = 0.6) => { const w = Math.sin(s * v), c = Math.cos(s * v); return { ll: [a * w, 0.25 + 0.55 * a * Math.max(0, -c)], rl: [-a * w, 0.25 + 0.55 * a * Math.max(0, c)], la: [0.16, -0.7 * a * w, 0.35], ra: [0.16, 0.7 * a * w, 0.35], lean: [0.04, 0.03 * w], bob: 0.025 * Math.abs(c) }; };
  const talk = (s, i = 0) => { const k = Math.sin(s * 17 + i * 2.1); return k > 0.2 ? 'shout' : k > -0.4 ? 'o' : 'grin'; };
  const SIT = { ll: [1.45, 1.35], rl: [1.45, 1.35] };
  bug.wings = A.wings(); bug.bug.body.add(bug.wings);
  const gear = (p, name, o) => { (p.gear ??= {})[name] = o; p.userData.toon.head.add(o); return p; }, wear = (p, ...n) => n.forEach(x => { p.gear[x].visible = true; });
  const beard = (p, c, L = 4) => { X.beard(p, c, L); return p; }, bd = (p, k) => { p.beard.visible = true; p.beard.len(k); };
  const LETz = (z, t, h, c, o) => tog(add(z, LET(t, h, c, o)));
  // lo que se ve de una zona a otra se apaga; sombra centrada en cada zona
  function run(H, SH = {}) { return { update(t, shot) {
    const id = shot.id.split('-')[0], zone = shot.zone, h = SH[zone] ?? [0, 1, -0.3, 3.2], d = (shot.to - shot.from) / 30, s = shot.t;
    for (const k in Z) Z[k].visible = k === zone;
    base(); punch(0); S.grade.uExp.value = 1;
    sun.target.position.set(ZX[zone] + h[0], h[1], h[2]); sun.position.copy(sun.target.position).addScaledVector(V(-2.4, 5, 5).normalize(), 24); sun.target.updateMatrixWorld();
    const c = sun.shadow.camera; if (c.right !== h[3]) { c.left = c.bottom = -h[3]; c.right = c.top = h[3]; c.updateProjectionMatrix(); }
    S.tilt.uAmt.value = 2.4; S.tilt.uFull.value = 0; S.grade.uVig.value = 0.16; S.grade.uSat.value = 1.16; S.grade.uCon.value = 1.05;
    H[id]?.(s, t, d, shot);
  } }; }
  const onHead = (p, zone, t, o, sz = 0.18) => { const h = headOf(p, zone); bugAt(zone, h[0], h[1] + h[3] * 1.02, h[2], sz, o, t); };
  const cheer = (s, i = 0) => { const w = Math.sin(s * 12 + i); return { la: [2.8 + 0.18 * w, 0.2, 0.3], ra: [2.8 - 0.18 * w, 0.2, 0.3], bob: 0.05 * Math.abs(w) }; };
  const ARMS = { la: [0.12, 0.1, 0.3], ra: [0.12, 0.1, 0.3] }, STARE = { eyes: 'wide', mouth: 'flat', brows: 'raised' };
  const you = cast(Q.cast.you);
  return { THREE, scene, camera, S, ZX, K, Q, N, M, X, Y, J, D, A, C, PI, ss, clamp, lerp, backOut, easeOut, easeIn, spring, TAU, hopArc, at, box, slab, cyl, ball, cap, tube, grp, plane, wall, tex, prop, pose, look, V, Z, add, rep, planks, tiles, floor, sides, sky, TREE, HOUSE, ground, letters, LET, LETz, cast, L1, tog, hooks, all, bug, yaw, put, toCam, bugAt, reach, headW, W3, show, shake, punch, bump, stampIn, stars5, puff, person, headOf, confetti, boomBits, word3, walk, talk, SIT, JOY, AWE, CALM, SHY, MAD, WOE, SCREAM, MEH, HUFF, PROUD, gear, wear, beard, bd, run, onHead, cheer, ARMS, STARE, you, glowM, glowP, mats, sun };
}
