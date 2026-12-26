// Bug, la mascota del canal: una pulga marrón con cara. Sale en TODOS los vídeos (al principio, al final y de cameo
// en algún plano). Funciona con cualquier estilo: todas sus piezas se hacen con style.mesh (contorno en toon,
// plastilina en clay…) y la cara es una textura propia, así que no depende del kit de un estilo concreto.
//
//   import { makeBug } from '/engine/mascot.js';
//   const bug = makeBug({ THREE, style: S });          // mide ~1 unidad de largo: escálalo (bug.scale.setScalar(0.08); en primer plano no más de ~0.1)
//   scene.add(bug);
//   bug.update(t, { face: 'happy', hop: k, look: [0.3, 0], wave: 0..1, crouch: 0..1 });   // cada fotograma, puro en t
//
// Diseño (no lo cambies sin pedirlo: es la cara del canal):
//   - cuerpo de alubia marrón rojizo con tres bandas de segmento más oscuras y la tripa más clara;
//   - cabeza grande y redonda delante, con ojos grandes blancos, cejas, boca y coloretes dibujados (caras abajo);
//   - dos antenas con bolita, que se mecen; tres pelillos en la coronilla;
//   - TAMAÑO: siempre tirando a pequeño, adaptado a cada vídeo (ver .claude/skills/mascota/SKILL.md);
//   - seis patas: dos delanteras cortas, dos medias y dos traseras grandes en zeta, las de saltar;
//   - colores reales de pulga: marrón rojizo (#7a3a1e), patas marrón oscuro.
import * as THREE from 'three';

export const BUG_COLORS = { body: 0x7a3a1e, belly: 0xb8683c, band: 0x5a2812, leg: 0x3e1e10, head: 0x8a4424 };
export const BUG_FACES = {
  happy: { eyes: 'open', brows: 'raised', mouth: 'smile' },
  grin: { eyes: 'open', brows: 'smug', mouth: 'grin' },
  smug: { eyes: 'half', brows: 'smug', mouth: 'smirk' },
  wow: { eyes: 'wide', brows: 'raised', mouth: 'o' },
  scared: { eyes: 'wide', brows: 'worried', mouth: 'wavy' },
  sad: { eyes: 'open', brows: 'worried', mouth: 'frown' },
  angry: { eyes: 'open', brows: 'angry', mouth: 'frown' },
  wink: { eyes: 'wink', brows: 'smug', mouth: 'grin' },
};

const faceCache = new Map();
// cara de dibujo: ojos grandes blancos con pupila y brillo, cejas, boca y coloretes (la versión que eligió la persona)
function faceTex(f, blink) {
  const key = JSON.stringify([f, blink]);
  if (faceCache.has(key)) return faceCache.get(key);
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'); g.translate(S / 2, S / 2); g.scale(S / 100, S / 100); g.lineCap = g.lineJoin = 'round';
  const ink = '#1a0d08', [lx, ly] = (f.look ?? [0, 0]).map(v => Math.max(-1, Math.min(1, v)));
  const ex = 17, ey = -5, er = 15;
  for (const s of [-1, 1]) {
    const x = s * ex, wink = f.eyes === 'wink' && s > 0;
    g.lineWidth = 2.2; g.strokeStyle = ink;
    if (blink || wink) { g.beginPath(); g.moveTo(x - er * 0.8, ey + 1); g.quadraticCurveTo(x, ey + (wink ? -5 : 5), x + er * 0.8, ey + 1); g.stroke(); continue; }
    const r = f.eyes === 'wide' ? er * 1.15 : er;
    g.fillStyle = '#fffdf6'; g.beginPath(); g.ellipse(x, ey, r * 0.92, r * 1.08, 0, 0, 7); g.fill(); g.stroke();
    const pr = f.eyes === 'wide' ? r * 0.3 : r * 0.46, px = x + lx * (r * 0.9 - pr - 1), py = ey + ly * (r - pr - 1) + 1;
    g.fillStyle = ink; g.beginPath(); g.ellipse(px, py, pr, pr * 1.1, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(px - pr * 0.35, py - pr * 0.45, pr * 0.32, pr * 0.32, 0, 0, 7); g.fill();
    if (f.eyes === 'half') { g.save(); g.beginPath(); g.ellipse(x, ey, r * 0.92 + 1, r * 1.08 + 1, 0, 0, 7); g.clip();
      g.fillStyle = '#8a4424'; g.fillRect(x - r - 2, ey - r - 3, 2 * r + 4, r * 0.95); g.restore();
      g.beginPath(); g.moveTo(x - r * 0.95, ey - r * 0.1); g.lineTo(x + r * 0.95, ey - r * 0.1); g.stroke(); }
  }
  g.lineWidth = 3; g.strokeStyle = ink;                                        // cejas
  const by = ey - er - 5;
  for (const s of [-1, 1]) { const x = s * ex; let a = 0, dy = 0;
    if (f.brows === 'angry') { a = 0.5; dy = 3; } else if (f.brows === 'worried') { a = -0.45; } else if (f.brows === 'raised') { dy = -3; }
    else if (f.brows === 'smug') { a = s < 0 ? 0.3 : -0.2; dy = s < 0 ? 2 : -2; }
    g.beginPath(); g.moveTo(x + s * 7, by + dy - a * 4); g.lineTo(x - s * 7, by + dy + a * 4); g.stroke(); }
  const my = 19, mw = 9; g.lineWidth = 2.4; g.fillStyle = '#4a1209';            // boca
  if (f.mouth === 'smile') { g.beginPath(); g.moveTo(-mw, my - 2); g.quadraticCurveTo(0, my + 7, mw, my - 2); g.stroke(); }
  else if (f.mouth === 'grin') { g.beginPath(); g.moveTo(-mw * 1.3, my - 3); g.quadraticCurveTo(0, my + 12, mw * 1.3, my - 3); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.fillRect(-4, my - 2.5, 8, 3.2); g.save(); g.beginPath(); g.moveTo(-mw, my); g.quadraticCurveTo(0, my + 10, mw, my); g.clip();
    g.fillStyle = '#e35a52'; g.beginPath(); g.ellipse(0, my + 6, 5, 3, 0, 0, 7); g.fill(); g.restore(); }
  else if (f.mouth === 'smirk') { g.beginPath(); g.moveTo(-mw * 0.7, my + 1); g.quadraticCurveTo(mw * 0.3, my + 3, mw, my - 3); g.stroke(); }
  else if (f.mouth === 'o') { g.beginPath(); g.ellipse(0, my + 1, 4, 5.5, 0, 0, 7); g.fill(); g.stroke(); }
  else if (f.mouth === 'frown') { g.beginPath(); g.moveTo(-mw, my + 4); g.quadraticCurveTo(0, my - 4, mw, my + 4); g.stroke(); }
  else if (f.mouth === 'wavy') { g.beginPath(); g.moveTo(-mw, my); g.quadraticCurveTo(-mw / 2, my - 3, 0, my); g.quadraticCurveTo(mw / 2, my + 3, mw, my); g.stroke(); }
  if (f.blush !== false) { g.fillStyle = 'rgba(255,140,120,0.35)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 32, 15, 6, 3.5, 0, 0, 7); g.fill(); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  faceCache.set(key, t); return t;
}

export function makeBug({ style: S, color = BUG_COLORS.body } = {}) {
  const M = (geo, c, o = {}) => S.mesh(geo, c, { w: 0.008, ...o });
  const root = new THREE.Group(), C = BUG_COLORS;
  const body = new THREE.Group(); root.add(body);                               // todo lo que respira y se agacha

  // cuerpo de alubia: aplastado de lado como una pulga de verdad y con la grupa más alta que la cabeza
  const torso = M(new THREE.SphereGeometry(0.34, 32, 24), color); torso.scale.set(0.82, 0.92, 1.22); torso.position.set(0, 0.58, -0.22); torso.rotation.x = -0.4; body.add(torso);
  const belly = M(new THREE.SphereGeometry(0.3, 24, 16), C.belly, { w: 0 }); belly.scale.set(0.74, 0.72, 1.1); belly.position.set(0, 0.48, -0.16); belly.rotation.x = -0.35; body.add(belly);
  for (const zc of [-0.06, -0.15, -0.23]) {                                 // bandas de segmento, pegadas a la piel del cuerpo
    const b = M(new THREE.TorusGeometry(Math.sqrt(0.34 ** 2 - zc ** 2), 0.014, 8, 40), C.band, { w: 0 });
    b.position.z = zc; torso.add(b);
  }
  // cabeza grande (la mitad del personaje): es la que actúa
  const neck = new THREE.Group(); neck.position.set(0, 0.5, 0.2); body.add(neck);
  const head = M(new THREE.SphereGeometry(0.3, 32, 24), C.head); neck.add(head);
  const faceMat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.4, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.302, 32, 24, Math.PI / 2 - 1.15, 2.3, Math.PI / 2 - 0.95, 1.9), faceMat);
  face.renderOrder = 2; head.add(face);
  const antennae = [-1, 1].map(s => {                                          // antenas con bolita
    const a = new THREE.Group(); a.position.set(s * 0.13, 0.2, 0.08); a.rotation.set(-0.5, 0, s * -0.55); head.add(a);
    const stalk = M(new THREE.CylinderGeometry(0.013, 0.017, 0.24, 6), C.leg, { w: 0.005 }); stalk.position.y = 0.12; a.add(stalk);
    const tip = M(new THREE.SphereGeometry(0.038, 12, 10), C.leg, { w: 0.005 }); tip.position.y = 0.25; a.add(tip);
    return a;
  });
  [-0.05, 0, 0.05].forEach(x => { const h = M(new THREE.CylinderGeometry(0.007, 0.011, 0.11, 5), C.leg, { w: 0 }); h.position.set(x, 0.31, -0.03); h.rotation.set(-0.3, 0, -x * 5); head.add(h); });   // tres pelillos en la coronilla

  // patas: [x, z de la cadera, largo del muslo, largo de la tibia, es trasera]
  const legs = [[0.17, 0.08, 0.18, 0.2, 0], [0.19, -0.12, 0.2, 0.22, 0], [0.19, -0.36, 0.3, 0.5, 1]].flatMap(([x, z, l1, l2, back]) => [-1, 1].map(s => {
    const hip = new THREE.Group(); hip.position.set(s * x, 0.36, z); body.add(hip);
    const th = M(new THREE.CylinderGeometry(back ? 0.04 : 0.026, back ? 0.032 : 0.022, l1, 8), C.leg, { w: 0.006 }); th.position.y = -l1 / 2; hip.add(th);
    const knee = new THREE.Group(); knee.position.y = -l1; hip.add(knee);
    const kb = M(new THREE.SphereGeometry(back ? 0.04 : 0.026, 10, 8), C.leg, { w: 0.005 }); knee.add(kb);
    const sh = M(new THREE.CylinderGeometry(back ? 0.026 : 0.018, 0.016, l2, 8), C.leg, { w: 0.006 }); sh.position.y = -l2 / 2; knee.add(sh);
    const foot = M(new THREE.SphereGeometry(0.03, 10, 8), C.leg, { w: 0.005 }); foot.scale.set(1, 0.6, 1.6); foot.position.set(0, -l2, 0.02); knee.add(foot);
    return { hip, knee, s, back: !!back, z };
  }));

  root.bug = {
    head, neck, antennae, legs, body,
    // estado completo de la pulga en el instante t (puro: depende solo de t y de las opciones)
    update(t, { face = 'happy', look, hop = 0, crouch = 0, wave = 0, tilt = 0, blink = true, seed = 0 } = {}) {
      const f = { ...(BUG_FACES[face] ?? BUG_FACES.happy), ...(look ? { look } : {}) };
      const isBlink = blink && ((t + seed * 1.7 + 1.1) % 3.3) < 0.11 && face !== 'wink';
      faceMat.map = faceTex(f, isBlink);
      const breath = Math.sin(t * 3.1 + seed) * 0.015;
      const air = Math.min(1, hop * 4) * Math.min(1, (1 - hop) * 4);           // patas estiradas en el aire
      const squat = Math.max(crouch, hop > 0 && hop < 0.12 ? 1 - hop / 0.12 : 0) * (1 - air);
      body.position.y = -squat * 0.12 + breath; body.scale.set(1 + squat * 0.08, 1 - squat * 0.1 + breath, 1);
      body.rotation.x = -air * 0.35 + squat * 0.1;
      neck.rotation.set(0.05 - squat * 0.1 + (look?.[1] ?? 0) * -0.25, (look?.[0] ?? 0) * 0.4, tilt);
      antennae.forEach((a, i) => { a.rotation.z = (i ? -0.55 : 0.55) + Math.sin(t * 4 + i * 1.3 + seed) * 0.12 + air * (i ? -0.3 : 0.3); a.rotation.x = -0.5 - air * 0.5; });
      for (const L of legs) {
        if (L.back) { L.hip.rotation.set(2.0 - air * 0.7 + squat * 0.35, 0, L.s * 0.22); L.knee.rotation.x = -1.75 + air * 1.6 - squat * 0.45; }   // zeta de saltamontes: muslo atrás y arriba, tibia al suelo
        else { const front = L.z > 0.1; const w = front && L.s > 0 ? wave : 0;
          L.hip.rotation.set((front ? 0.55 : 0.1) + air * (front ? 0.6 : 0.4) - w * 1.9, 0, L.s * (0.45 - air * 0.15) + w * 0.4);
          L.knee.rotation.x = -0.9 + air * 0.4 + w * (0.4 + Math.sin(t * 14) * 0.5); }
      }
    },
  };
  root.bug.update(0);
  root.userData.entity = 'bug';   // for the contact checker
  return root;
}
// altura de un salto de pulga para k en 0..1 (parábola) con su "hop" para update(): hopArc(k) -> metros por unidad de tamaño
export const hopArc = (k, h = 1) => Math.sin(Math.PI * Math.min(1, Math.max(0, k))) * h;
