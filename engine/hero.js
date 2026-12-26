// Milo, el protagonista de "What If Stories": un niño de ~11 años que narra cada vídeo en primera persona.
// Sale en TODOS los vídeos con el mismo diseño. Como Bug (engine/mascot.js), sus piezas se hacen con style.mesh y la
// cara es una textura propia, así que funciona en cualquier estilo (el de producción es clay).
//
//   import { makeMilo } from '/engine/hero.js';
//   const milo = makeMilo({ style: S }); scene.add(milo);          // mide ~1,35 m, origen en los pies, mira hacia +z
//   milo.milo.update(t, { face: 'determined', walk: 0..1, talk: 0..1, look: [x, y] });   // cada fotograma, puro en t
//   milo.milo.hood.add(bug);                                          // Bug va en la capucha (bug.scale.setScalar(0.08))
//   milo.milo.setHood(0..1);                                          // capucha subida (1) o bajada (0); estreno: glow-mood P63–P81
//
// Diseño (no lo cambies sin pedirlo: es la cara del canal, ver .claude/skills/mascota/SKILL.md):
//   - cabeza grande (~1/4 de la altura), pelo castaño despeinado con un remolino de punta en la coronilla;
//   - sudadera amarilla con la capucha bajada (ahí vive Bug), bolsillo delantero y cordones;
//   - vaqueros azules y zapatillas rojas con suela blanca;
//   - ojos grandes con brillo y cejas que hacen las caras, como Bug.
import * as THREE from 'three';

export const MILO_COLORS = { hoodie: 0xf2c14e, hoodieDark: 0xcf9a2e, jeans: 0x3d5a8a, shoe: 0xd9372b, sole: 0xf4efe6, skin: 0xf0b48a, hair: 0x6b3e22, string: 0xfaf4e6 };
export const MILO_FACES = {
  happy: { eyes: 'open', brows: 'raised', mouth: 'smile' },
  sad: { eyes: 'open', brows: 'worried', mouth: 'frown', look: [0, 0.5] },
  scared: { eyes: 'wide', brows: 'worried', mouth: 'wavy' },
  determined: { eyes: 'narrow', brows: 'angry', mouth: 'flat' },
  wow: { eyes: 'wide', brows: 'high', mouth: 'o' },
  embarrassed: { eyes: 'open', brows: 'worried', mouth: 'wavy', look: [-0.6, 0.5], blush: 0.75 },
};

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
// boca al hablar: abierta/cerrada a ritmo de sílabas, pura en t
const talkWave = (t, seed = 0) => clamp(0.5 + 0.5 * Math.sin(t * 17 + seed) * Math.sin(t * 5.3 + seed * 2));
// parpadeo: nunca en t = 0 (el primer fotograma es la miniatura)
const blinkAt = (t, seed = 0) => ((t + seed * 1.37 + 1.4) % 3.4) < 0.11;

const faceCache = new Map();
const SKIN = '#' + new THREE.Color(MILO_COLORS.skin).getHexString();
function faceTex(f, blink, open) {
  const key = JSON.stringify([f, blink, open]);
  if (faceCache.has(key)) return faceCache.get(key);
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'); g.translate(S / 2, S / 2); g.scale(S / 100, S / 100); g.lineCap = g.lineJoin = 'round';
  const ink = '#1d120c', [lx, ly] = (f.look ?? [0, 0]).map(v => clamp(v, -1, 1));
  const ex = 15, ey = -3, er = 9.5;
  const blush = f.blush ?? 0.3;                                                  // coloretes
  g.fillStyle = `rgba(240,110,95,${blush})`; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 25, 10, 6.5, 3.8, 0, 0, 7); g.fill(); }
  for (const s of [-1, 1]) {                                                     // ojos
    const x = s * ex; g.lineWidth = 2; g.strokeStyle = ink;
    if (blink) { g.beginPath(); g.moveTo(x - er * 0.8, ey + 1); g.quadraticCurveTo(x, ey + 5, x + er * 0.8, ey + 1); g.stroke(); continue; }
    const r = f.eyes === 'wide' ? er * 1.15 : er;
    g.fillStyle = '#fffdf6'; g.beginPath(); g.ellipse(x, ey, r * 0.9, r * 1.1, 0, 0, 7); g.fill(); g.stroke();
    const pr = f.eyes === 'wide' ? r * 0.32 : r * 0.47, px = x + lx * (r * 0.9 - pr - 1), py = ey + ly * (r - pr - 1) + 1;
    g.fillStyle = '#3a2414'; g.beginPath(); g.ellipse(px, py, pr, pr * 1.08, 0, 0, 7); g.fill();
    g.fillStyle = ink; g.beginPath(); g.ellipse(px, py, pr * 0.55, pr * 0.6, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(px - pr * 0.35, py - pr * 0.45, pr * 0.3, pr * 0.3, 0, 0, 7); g.fill();
    if (f.eyes === 'narrow') {                                                   // párpado de "decidido": tapa el tercio de arriba
      g.save(); g.beginPath(); g.ellipse(x, ey, r * 0.9 + 1, r * 1.1 + 1, 0, 0, 7); g.clip();
      g.fillStyle = SKIN; g.beginPath(); g.moveTo(x - r - 2, ey - r - 3); g.lineTo(x + r + 2, ey - r - 3); g.lineTo(x + r + 2, ey - r * 0.25 + s * 2); g.lineTo(x - r - 2, ey - r * 0.25 - s * 2); g.fill(); g.restore();
      g.beginPath(); g.moveTo(x - r * 0.95, ey - r * 0.25 - s * 2); g.lineTo(x + r * 0.95, ey - r * 0.25 + s * 2); g.stroke();
    }
  }
  g.lineWidth = 3.2; g.strokeStyle = '#4a2a16';                                 // cejas (del color del pelo)
  const by = ey - er - 5.5;
  for (const s of [-1, 1]) { const x = s * ex; let a = 0, dy = 0;
    if (f.brows === 'angry') { a = 0.5; dy = 3; } else if (f.brows === 'worried') a = -0.5;
    else if (f.brows === 'raised') dy = -2.5; else if (f.brows === 'high') dy = -5;
    g.beginPath(); g.moveTo(x + s * 7, by + dy - a * 4); g.lineTo(x - s * 7, by + dy + a * 4); g.stroke(); }
  const my = 21, mw = 8; g.lineWidth = 2.4; g.strokeStyle = ink; g.fillStyle = '#5a1a10';   // boca
  if (open > 0 || f.mouth === 'o') {
    const h = f.mouth === 'o' ? 6 + open * 2 : 2 + open * 6, w = f.mouth === 'o' ? 4.5 : mw * 0.9;
    g.beginPath(); g.ellipse(0, my + h * 0.3, w, h * 0.6, 0, 0, 7); g.fill(); g.stroke();
    g.save(); g.clip(); g.fillStyle = '#e35a52'; g.beginPath(); g.ellipse(0, my + h * 0.95, w * 0.6, h * 0.35, 0, 0, 7); g.fill(); g.restore();
  } else if (f.mouth === 'smile') { g.beginPath(); g.moveTo(-mw, my - 2); g.quadraticCurveTo(0, my + 7, mw, my - 2); g.stroke(); }
  else if (f.mouth === 'frown') { g.beginPath(); g.moveTo(-mw * 0.9, my + 4); g.quadraticCurveTo(0, my - 3, mw * 0.9, my + 4); g.stroke(); }
  else if (f.mouth === 'wavy') { g.beginPath(); g.moveTo(-mw * 0.9, my); g.quadraticCurveTo(-mw * 0.45, my - 3, 0, my); g.quadraticCurveTo(mw * 0.45, my + 3, mw * 0.9, my); g.stroke(); }
  else { g.beginPath(); g.moveTo(-mw * 0.8, my + 1); g.quadraticCurveTo(0, my - 0.5, mw * 0.8, my + 1); g.stroke(); }   // flat
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  faceCache.set(key, t); return t;
}

export function makeMilo({ style: S } = {}) {
  const C = MILO_COLORS, M = (geo, c, o = {}) => S.mesh(geo, c, { w: 0.008, ...o });
  const cyl = (r1, r2, len, c, o) => { const g = new THREE.CylinderGeometry(r1, r2, len, 14); g.translate(0, -len / 2, 0); return M(g, c, o); };
  const root = new THREE.Group();
  const hips = new THREE.Group(); hips.position.y = 0.56; root.add(hips);
  const torso = new THREE.Group(); hips.add(torso);

  // sudadera: tronco de cápsula algo ancho, bolsillo canguro, puño elástico abajo
  const body = M(new THREE.CapsuleGeometry(0.15, 0.2, 8, 24), C.hoodie); body.scale.set(1.15, 1, 0.85); body.position.y = 0.24; torso.add(body);
  const band = M(new THREE.TorusGeometry(0.155, 0.025, 8, 28), C.hoodieDark, { w: 0.004 }); band.scale.set(1.12, 0.85, 1); band.rotation.x = Math.PI / 2; band.position.y = 0.04; torso.add(band);
  const pocket = M(new THREE.BoxGeometry(0.2, 0.09, 0.03), C.hoodieDark, { w: 0.004 }); pocket.position.set(0, 0.13, 0.12); pocket.rotation.x = -0.12; torso.add(pocket);
  for (const s of [-1, 1]) { const st = cyl(0.007, 0.007, 0.11, C.string, { w: 0 }); st.position.set(s * 0.035, 0.42, 0.13); st.rotation.x = 0.12; torso.add(st);
    const tip = M(new THREE.SphereGeometry(0.012, 8, 6), C.string, { w: 0 }); tip.position.set(s * 0.035, 0.305, 0.143); torso.add(tip); }
  // capucha bajada: rollo alrededor del cuello y bolsa detrás de los hombros (donde vive Bug)
  const rim = M(new THREE.TorusGeometry(0.1, 0.04, 10, 24), C.hoodie); rim.rotation.x = Math.PI / 2 - 0.25; rim.position.set(0, 0.44, -0.02); torso.add(rim);
  const pouch = M(new THREE.SphereGeometry(0.14, 20, 14), C.hoodie); pouch.scale.set(1.05, 0.75, 0.6); pouch.position.set(0, 0.39, -0.12); pouch.rotation.x = 0.35; torso.add(pouch);
  const hood = new THREE.Group(); hood.position.set(-0.12, 0.45, -0.03); torso.add(hood);   // ancla de Bug: asoma sobre el hombro derecho de Milo

  // cabeza grande
  const neck = new THREE.Group(); neck.position.y = 0.46; torso.add(neck);
  const neckPiece = cyl(0.045, 0.05, 0.06, C.skin, { w: 0 }); neckPiece.position.y = 0.05; neck.add(neckPiece);
  const R = 0.17, head = M(new THREE.SphereGeometry(R, 40, 28), C.skin); head.scale.set(1, 1.03, 0.95); head.position.y = 0.16; neck.add(head);
  const faceMat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.4, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const face = new THREE.Mesh(new THREE.SphereGeometry(R * 1.006, 32, 24, Math.PI / 2 - 1.0, 2.0, Math.PI / 2 - 0.85, 1.7), faceMat);
  face.renderOrder = 2; head.add(face);
  const nose = M(new THREE.SphereGeometry(0.022, 12, 10), C.skin, { w: 0.004 }); nose.scale.set(1, 0.85, 0.9); nose.position.set(0, -0.02, R * 0.97); head.add(nose);
  for (const s of [-1, 1]) { const ear = M(new THREE.SphereGeometry(0.035, 12, 10), C.skin, { w: 0.004 }); ear.scale.set(0.5, 1, 0.8); ear.position.set(s * R * 0.98, -0.01, -0.01); head.add(ear); }
  // pelo castaño despeinado: casquete echado hacia atrás, mechones en el flequillo y un remolino de punta
  const cap = M(new THREE.SphereGeometry(R * 1.07, 32, 16, 0, Math.PI * 2, 0, 1.3), C.hair); cap.rotation.x = -0.42; cap.position.set(0, 0.012, -0.012); head.add(cap);
  [[-0.09, 0.1, 0.1, 0.045], [-0.035, 0.125, 0.11, 0.05], [0.025, 0.125, 0.11, 0.048], [0.085, 0.105, 0.1, 0.044], [0.14, 0.088, 0.0, 0.04], [-0.145, 0.088, 0.0, 0.04]]
    .forEach(([x, y, z, r], i) => { const m = M(new THREE.SphereGeometry(r, 14, 10), C.hair, { w: 0.004 }); m.scale.set(1.1, 0.7, 1); m.position.set(x, y, z); m.rotation.z = (i % 2 ? 1 : -1) * 0.4; head.add(m); });
  const tuft = M(new THREE.ConeGeometry(0.03, 0.1, 10), C.hair, { w: 0.004 }); tuft.position.set(0.02, R * 1.08, -0.03); tuft.rotation.set(-0.5, 0, -0.35); head.add(tuft);

  // brazos: [fuera, adelante, codo] como los muñecos de toon
  const arm = sx => {
    const sh = new THREE.Group(); sh.position.set(sx * 0.17, 0.4, 0); torso.add(sh);
    sh.add(M(new THREE.SphereGeometry(0.055, 14, 10), C.hoodie, { w: 0.004 }));
    sh.add(cyl(0.05, 0.046, 0.22, C.hoodie));
    const el = new THREE.Group(); el.position.y = -0.22; sh.add(el);
    el.add(M(new THREE.SphereGeometry(0.046, 12, 8), C.hoodie, { w: 0 }));
    el.add(cyl(0.046, 0.042, 0.17, C.hoodie));
    const cuff = cyl(0.044, 0.044, 0.03, C.hoodieDark, { w: 0.004 }); cuff.position.y = -0.16; el.add(cuff);
    const hand = new THREE.Group(); hand.position.y = -0.2; el.add(hand);
    const palm = M(new THREE.SphereGeometry(0.043, 14, 10), C.skin, { w: 0.004 }); palm.scale.set(0.9, 1.1, 0.75); palm.position.y = -0.02; hand.add(palm);
    const thumb = M(new THREE.SphereGeometry(0.016, 8, 6), C.skin, { w: 0 }); thumb.scale.set(1, 1.6, 1); thumb.position.set(-sx * 0.035, -0.005, 0.02); hand.add(thumb);
    return { sh, el, hand, sx };
  };
  // piernas: [adelante, rodilla]
  const leg = sx => {
    const hp = new THREE.Group(); hp.position.set(sx * 0.075, 0.02, 0); hips.add(hp);
    hp.add(cyl(0.065, 0.058, 0.28, C.jeans));
    const kn = new THREE.Group(); kn.position.y = -0.28; hp.add(kn);
    kn.add(M(new THREE.SphereGeometry(0.058, 12, 8), C.jeans, { w: 0 }));
    kn.add(cyl(0.056, 0.054, 0.23, C.jeans));
    const ft = new THREE.Group(); ft.position.y = -0.25; kn.add(ft);
    const shoe = M(new THREE.SphereGeometry(0.07, 16, 12), C.shoe); shoe.scale.set(0.85, 0.6, 1.45); shoe.position.set(0, 0.02, 0.035); ft.add(shoe);
    const sole = M(new THREE.CapsuleGeometry(0.05, 0.1, 4, 12).rotateX(Math.PI / 2).scale(1, 0.22, 1), C.sole, { w: 0.004 }); sole.position.set(0, -0.012, 0.035); ft.add(sole);
    return { hp, kn, ft };
  };
  // capucha subida (setHood): casco de tela que enmarca la cara, con borde grueso, forro oscuro y caída hasta el cuello.
  // Va colgada del cuello (gira con la cabeza). Al subirla desaparece la bolsa de la espalda y el remolino.
  const TAU = Math.PI * 2;
  const hoodUp = new THREE.Group(); hoodUp.visible = false; neck.add(hoodUp);
  const HC = new THREE.Vector3(0, 0.16 + 0.014, -0.018), HR = R * 1.19;        // centro y radio del casco (espacio del cuello)
  const OPEN = new THREE.Vector3(0, -0.16, 1).normalize(), OPEN_COS = Math.cos(1.0);   // abertura de la cara (~57°)
  const shellGeo = r => { const g = new THREE.SphereGeometry(r, 56, 36, 0, TAU, 0, 2.35).toNonIndexed(), p = g.attributes.position, keep = [];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
      if (a.add(b).add(c).normalize().dot(OPEN) < OPEN_COS) keep.push(i, i + 1, i + 2); }
    const out = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) { const src = g.attributes[k], n = src.itemSize, arr = new Float32Array(keep.length * n);
      keep.forEach((v, j) => { for (let q = 0; q < n; q++) arr[j * n + q] = src.array[v * n + q]; }); out.setAttribute(k, new THREE.BufferAttribute(arr, n)); }
    return out; };
  const hoodPivot = new THREE.Group(); hoodPivot.position.set(0, 0.02, -0.12); hoodUp.add(hoodPivot);     // bisagra en la nuca: la capucha sube desde la espalda
  const hoodBody = new THREE.Group(); hoodBody.position.copy(HC).sub(hoodPivot.position); hoodBody.scale.set(1, 1.06, 1.08); hoodPivot.add(hoodBody);
  hoodBody.add(M(shellGeo(HR), C.hoodie, { w: 0 }));
  hoodBody.add(M(shellGeo(HR * 0.94), C.hoodieDark, { w: 0, side: THREE.BackSide }));       // forro: por dentro se ve más oscuro
  { const rr = HR * Math.sqrt(1 - OPEN_COS * OPEN_COS) * 0.985, rim2 = M(new THREE.TorusGeometry(rr, 0.026, 12, 48), C.hoodie, { w: 0 });
    rim2.position.copy(OPEN).multiplyScalar(HR * OPEN_COS * 0.985); rim2.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), OPEN); hoodBody.add(rim2); }
  { const sg = new THREE.TorusGeometry(HR * 1.006, 0.006, 6, 48, 2.9); sg.rotateZ(-0.7); sg.rotateY(Math.PI / 2);                                  // costura central, de la nuca a la frente
    hoodBody.add(M(sg, C.hoodieDark, { w: 0 })); }
  const drape = M(new THREE.CylinderGeometry(0.115, 0.15, 0.12, 28, 1, true), C.hoodie, { w: 0, side: THREE.DoubleSide }); drape.position.set(0, 0, -0.02); hoodUp.add(drape);   // caída sobre el cuello
  const arms = { l: arm(1), r: arm(-1) }, legs = { l: leg(1), r: leg(-1) };
  root.traverse(m => { if (m.isMesh && m !== face) m.castShadow = true; });

  root.milo = {
    head, neck, torso, hips, hood, arms, legs, hands: { l: arms.l.hand, r: arms.r.hand }, hoodUp,
    // capucha: 0 = bajada (por defecto), 1 = subida enmarcando la cara; entre medias sube desde la espalda. Pura: llámala en
    // cada fotograma del plano que la use (y setHood(0) al cambiar de plano). Bug sigue en el hombro (milo.milo.hood).
    setHood(k = 0) {
      k = clamp(k); const e = 1 - (1 - k) * (1 - k) * (1 - k);
      hoodUp.visible = k > 0.02; pouch.visible = k < 0.25; tuft.visible = k < 0.6; drape.visible = k > 0.5;
      hoodPivot.rotation.x = -2.1 * (1 - e); hoodPivot.scale.setScalar(lerp(0.8, 1, e));
    },
    // estado completo de Milo en el instante t (puro: depende solo de t y de las opciones). Todas las cantidades van de 0 a 1.
    // walk/run: andar o correr en el sitio (la escena mueve milo.position); climb: trepar; point: señala con la mano derecha;
    // wave: saluda con la derecha; armsUp: brazos arriba; crouch: agacharse; talk: la boca habla; look: [x, y] cabeza y ojos.
    update(t, { face = 'happy', look, talk = 0, walk = 0, run = 0, climb = 0, point = 0, wave = 0, armsUp = 0, crouch = 0, lean = 0, blink = true, seed = 0 } = {}) {
      const base = MILO_FACES[face] ?? MILO_FACES.happy, f = { ...base, ...(look ? { look } : {}) };
      const open = talk > 0 ? Math.round(talk * talkWave(t, seed) * 4) / 4 : 0;
      faceMat.map = faceTex(f, blink && blinkAt(t, seed), open);
      const pw = t * TAU * 0.9 + seed, pr = t * TAU * 1.45 + seed, pc = t * TAU * 0.7 + seed;   // andar ~1,8 pasos/s, correr ~2,9
      const sw = Math.sin(pw), sr = Math.sin(pr), sc = Math.sin(pc);
      const breath = Math.sin(t * 2.6 + seed) * 0.008;
      // piernas
      const L = [sw * 0.45 * walk + sr * 0.85 * run + crouch * 0.9 + climb * (0.6 + sc * 0.5), Math.max(0, -Math.cos(pw)) * 0.7 * walk + Math.max(0, -Math.cos(pr)) * 1.4 * run + crouch * 1.6 + climb * (0.9 + sc * 0.6)];
      const Rl = [-sw * 0.45 * walk - sr * 0.85 * run + crouch * 0.9 + climb * (0.6 - sc * 0.5), Math.max(0, Math.cos(pw)) * 0.7 * walk + Math.max(0, Math.cos(pr)) * 1.4 * run + crouch * 1.6 + climb * (0.9 - sc * 0.6)];
      for (const [lg, v] of [[legs.l, L], [legs.r, Rl]]) { lg.hp.rotation.set(-v[0], 0, 0); lg.kn.rotation.set(v[1], 0, 0); lg.ft.rotation.set(-(v[0] - v[1]) * 0.5, 0, 0); }
      const bob = Math.abs(Math.cos(pw)) * 0.02 * walk + Math.abs(Math.cos(pr)) * 0.05 * run;
      hips.position.y = 0.56 - crouch * 0.18 + bob;
      torso.rotation.set(0.05 * walk + 0.25 * run + 0.25 * crouch + 0.1 * climb + lean, 0, 0);
      body.scale.set(1.15 + breath, 1 + breath, 0.85);
      // brazos: reposo → andar/correr → trepar, y encima señalar, saludar o brazos arriba
      const A = { l: [0.15, -sw * 0.45 * walk - sr * 0.9 * run, 0.2 + 1.3 * run], r: [0.15, sw * 0.45 * walk + sr * 0.9 * run, 0.2 + 1.3 * run] };
      if (climb) { A.l = A.l.map((v, i) => lerp(v, [0.3, 2.7 + sc * 0.35, 0.3 - sc * 0.3][i], climb)); A.r = A.r.map((v, i) => lerp(v, [0.3, 2.7 - sc * 0.35, 0.3 + sc * 0.3][i], climb)); }
      if (armsUp) { A.l = A.l.map((v, i) => lerp(v, [2.5, 0.3, 0.3][i], armsUp)); A.r = A.r.map((v, i) => lerp(v, [2.5, 0.3, 0.3][i], armsUp)); }
      if (point) A.r = A.r.map((v, i) => lerp(v, [0.25, 1.5, 0.05][i], point));
      if (wave) A.r = A.r.map((v, i) => lerp(v, [2.3, 0.2, 0.5 + Math.sin(t * 12 + seed) * 0.45][i], wave));
      for (const a of [arms.l, arms.r]) { const v = A[a.sx > 0 ? 'l' : 'r']; a.sh.rotation.set(-v[1], 0, a.sx * v[0]); a.el.rotation.set(-v[2], 0, 0); }
      // cabeza: sigue la mirada; en "sad" y "embarrassed" cae un poco
      const droop = face === 'sad' || face === 'embarrassed' ? 0.18 : 0;
      neck.rotation.set(droop + (look?.[1] ?? 0) * 0.25 - 0.15 * climb, (look?.[0] ?? 0) * 0.5, Math.sin(t * 1.3 + seed) * 0.03);
    },
  };
  root.milo.update(0);
  // tags for the contact checker (.claude/skills/short-film-director/contacts.mjs)
  root.userData.entity = 'milo'; head.userData.part = 'head';
  return root;
}
