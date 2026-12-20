// Piezas de decorado compartidas por los mundos base de engine/sets/. Todo sale de style.mesh (en clay, plastilina),
// a escala real (Milo mide 1,35 m) y con el origen en el suelo. Deterministas: la variación sale de rng(seed).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '/engine/kit.js';
export { rng };

// malla de decorado: iluminada como set y con contorno fino en los estilos que lo llevan
export const setMesh = (S, geo, color, o = {}) => { const m = S.mesh(geo, color, { set: true, w: 0.01, ...o }); m.castShadow = m.receiveShadow = true; return m; };
const at = (m, x, y, z) => (m.position.set(x, y, z), m);
// varias geometrías del mismo color en una sola malla (ventanas, tablas, adoquines)
export const merged = (S, geos, color, o) => setMesh(S, mergeGeometries(geos), color, o);
const boxAt = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

// prisma triangular de tejado a dos aguas, a lo largo de x
function gable(w, d, h) {
  const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
  return new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2);
}

// casa de pueblo: fachada hacia +z, puerta en el centro, ventanas delante y a los lados, tejado a dos aguas y chimenea
export function house(S, { w = 3, d = 3, h = 2.6, wall = 0xeadfc8, roof = 0xb5533c, door = 0x7a4a2a, frame = 0xf6f1e6, glass = 0x5b7fa6, chimney = true } = {}) {
  const g = new THREE.Group();
  g.add(at(setMesh(S, new THREE.BoxGeometry(w, h, d), wall), 0, h / 2, 0));
  const r = setMesh(S, gable(w + 0.4, d + 0.5, h * 0.45), roof); r.position.y = h; g.add(r);
  g.add(at(setMesh(S, new THREE.BoxGeometry(0.8, 1.6, 0.08), door), 0, 0.8, d / 2 + 0.02));
  const knob = setMesh(S, new THREE.SphereGeometry(0.04, 8, 6), 0xd9b44a, { w: 0 }); g.add(at(knob, 0.28, 0.8, d / 2 + 0.08));
  const win = [], frm = [];
  const addWin = (x, y, z, ry) => { const gw = boxAt(0.62, 0.62, 0.06, 0, 0, 0).rotateY(ry).translate(x, y, z), fw = boxAt(0.78, 0.78, 0.04, 0, 0, 0).rotateY(ry).translate(x, y, z); win.push(gw); frm.push(fw); };
  for (const x of [-w / 2 + 0.7, w / 2 - 0.7]) if (w > 2.2) addWin(x, h * 0.55, d / 2 + 0.03, 0);
  for (const s of [-1, 1]) addWin(s * (w / 2 + 0.03), h * 0.55, 0, Math.PI / 2);
  g.add(merged(S, frm, frame, { w: 0 })); g.add(merged(S, win, glass, { w: 0 }));
  if (chimney) g.add(at(setMesh(S, new THREE.BoxGeometry(0.4, 1.0, 0.4), 0x9a8f86), w * 0.25, h + h * 0.3, -d * 0.15));
  g.userData.door = [0, 0, d / 2 + 0.6];
  return g;
}

// campanario: torre de piedra con arcos abiertos arriba y una campana (bell.rotation.z para que se mueva)
export function bellTower(S, { h = 7, w = 2.2, stone = 0xc9bba3, roof = 0xa8492f, bellColor = 0xd9a63a } = {}) {
  const g = new THREE.Group();
  g.add(at(setMesh(S, new THREE.BoxGeometry(w, h - 1.8, w), stone), 0, (h - 1.8) / 2, 0));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(at(setMesh(S, new THREE.BoxGeometry(0.35, 1.6, 0.35), stone), x * (w / 2 - 0.17), h - 1.0, z * (w / 2 - 0.17)));
  g.add(at(setMesh(S, new THREE.BoxGeometry(w + 0.2, 0.25, w + 0.2), stone), 0, h - 0.1, 0));
  const top = setMesh(S, new THREE.ConeGeometry(w * 0.82, 1.8, 4), roof); top.rotation.y = Math.PI / 4; g.add(at(top, 0, h + 0.9, 0));
  const pivot = new THREE.Group(); pivot.position.y = h - 0.4; g.add(pivot);
  const bell = setMesh(S, new THREE.CylinderGeometry(0.22, 0.5, 0.8, 20, 1, true), bellColor, { side: THREE.DoubleSide }); bell.position.y = -0.45; pivot.add(bell);
  g.add(at(setMesh(S, new THREE.BoxGeometry(0.9, 1.9, 0.1), 0x6e4426), 0, 0.95, w / 2 + 0.02));
  g.userData.bell = pivot; g.userData.door = [0, 0, w / 2 + 0.6];
  return g;
}

// árbol redondo (copa de bolas de plastilina) y pino (conos apilados)
export function tree(S, { h = 4, canopy = 0x4f8a3a, trunk = 0x6e4a2e, seed = 1 } = {}) {
  const r = rng(seed), g = new THREE.Group();
  g.add(at(setMesh(S, new THREE.CylinderGeometry(0.14 * h / 4, 0.22 * h / 4, h * 0.55, 10), trunk), 0, h * 0.275, 0));
  for (let i = 0; i < 4; i++) { const s = (0.9 + r() * 0.5) * h / 4, a = i * 2.1 + r();
    g.add(at(setMesh(S, new THREE.SphereGeometry(s, 18, 14), canopy), Math.cos(a) * 0.5 * h / 4 * (i ? 1 : 0), h * 0.68 + r() * 0.5 * h / 4, Math.sin(a) * 0.5 * h / 4 * (i ? 1 : 0))); }
  return g;
}
export function pine(S, { h = 5, color = 0x2f6b3a, trunk = 0x5e3e26 } = {}) {
  const g = new THREE.Group();
  g.add(at(setMesh(S, new THREE.CylinderGeometry(0.12 * h / 5, 0.18 * h / 5, h * 0.3, 8), trunk), 0, h * 0.15, 0));
  [[0.25, 0.42, 0.45], [0.47, 0.34, 0.38], [0.66, 0.25, 0.32]].forEach(([y, rr, hh]) => g.add(at(setMesh(S, new THREE.ConeGeometry(rr * h, hh * h, 12), color), 0, y * h + hh * h / 2, 0)));
  return g;
}
export function bush(S, { s = 0.7, color = 0x5a9a42, seed = 1 } = {}) {
  const r = rng(seed), g = new THREE.Group();
  for (let i = 0; i < 3; i++) g.add(at(setMesh(S, new THREE.SphereGeometry(s * (0.6 + r() * 0.4), 14, 10), color), (r() - 0.5) * s, s * 0.45, (r() - 0.5) * s * 0.6));
  return g;
}
export function rock(S, { s = 0.6, color = 0x8f8a82, seed = 1 } = {}) {
  const r = rng(seed), m = setMesh(S, new THREE.DodecahedronGeometry(s, 1), color);
  m.scale.set(1 + r() * 0.4, 0.55 + r() * 0.3, 0.9 + r() * 0.4); m.rotation.y = r() * 6; m.position.y = s * 0.25;
  return m;
}
export function fence(S, { len = 4, color = 0xa8784a } = {}) {
  const n = Math.max(2, Math.round(len / 1.2) + 1), geos = [];
  for (let i = 0; i < n; i++) geos.push(boxAt(0.1, 0.9, 0.1, -len / 2 + i * len / (n - 1), 0.45, 0));
  for (const y of [0.35, 0.7]) geos.push(boxAt(len, 0.08, 0.05, 0, y, 0.04));
  return merged(S, geos, color, { w: 0.006 });
}
export function lamp(S, { h = 3.2, color = 0x3d4a52, light = 0xffe7a8 } = {}) {
  const g = new THREE.Group();
  g.add(at(setMesh(S, new THREE.CylinderGeometry(0.06, 0.09, h, 10), color), 0, h / 2, 0));
  g.add(at(setMesh(S, new THREE.CylinderGeometry(0.12, 0.25, 0.35, 8), color), 0, h + 0.1, 0));
  g.add(at(setMesh(S, new THREE.SphereGeometry(0.13, 12, 8), light, { w: 0, emissive: light, emissiveIntensity: 0.6 }), 0, h - 0.05, 0));
  return g;
}
// barca de remos varada: casco de media cápsula a lo largo de x, con banco
export function boat(S, { len = 3, color = 0x3f7fb6, inside = 0xc9a26b } = {}) {
  const g = new THREE.Group();
  const hull = setMesh(S, new THREE.CapsuleGeometry(0.55, len - 1.1, 6, 16).rotateZ(Math.PI / 2).scale(1, 0.55, 1), color); hull.position.y = 0.3; g.add(hull);
  g.add(at(setMesh(S, new THREE.BoxGeometry(len - 0.6, 0.05, 0.9), inside, { w: 0 }), 0, 0.56, 0));
  g.add(at(setMesh(S, new THREE.BoxGeometry(0.3, 0.06, 1.0), 0x8a5a34), 0, 0.62, 0));
  return g;
}
// colina o montaña de fondo
export function hill(S, { r = 10, h = 4, color = 0x7fa858 } = {}) {
  const m = setMesh(S, new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), color, { w: 0 }); m.scale.y = h / r; return m;
}
// coche de juguete: carrocería, cabina, ventanillas y ruedas
export function car(S, { color = 0xd9483b, len = 3.6 } = {}) {
  const g = new THREE.Group();
  g.add(at(setMesh(S, new THREE.BoxGeometry(len, 0.6, 1.6), color), 0, 0.55, 0));
  g.add(at(setMesh(S, new THREE.BoxGeometry(len * 0.55, 0.55, 1.45), color), -len * 0.05, 1.1, 0));
  g.add(at(setMesh(S, new THREE.BoxGeometry(len * 0.5, 0.42, 1.48), 0x9cc3dd, { w: 0 }), -len * 0.05, 1.12, 0));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const w = setMesh(S, new THREE.CylinderGeometry(0.32, 0.32, 0.25, 16).rotateX(Math.PI / 2), 0x2b2624); g.add(at(w, x * len * 0.32, 0.32, z * 0.78)); }
  return g;
}
// suelo plano de un color, algo por encima de y = 0 para no pelearse con el suelo general
export function patch(S, { w, d, color, y = 0.01, shape = 'box' } = {}) {
  const geo = shape === 'disc' ? new THREE.CircleGeometry(w / 2, 48) : new THREE.PlaneGeometry(w, d);
  const m = setMesh(S, geo.rotateX(-Math.PI / 2), color, { w: 0 }); m.position.y = y; m.castShadow = false; return m;
}
// agua que se mueve: plano con olas suaves; water.userData.update(t, { amp, rise }) es puro en t
export function water(S, { w = 120, d = 80, color = 0x3d8fc4, seg = [90, 60], amp = 0.12 } = {}) {
  const geo = new THREE.PlaneGeometry(w, d, seg[0], seg[1]).rotateX(-Math.PI / 2), m = setMesh(S, geo, color, { w: 0 });
  m.castShadow = false;
  const pos = geo.attributes.position, base = Float32Array.from(pos.array);
  m.userData.update = (t, { amp: a = amp, rise = 0 } = {}) => {
    for (let i = 0; i < pos.count; i++) { const x = base[i * 3], z = base[i * 3 + 2];
      pos.array[i * 3 + 1] = rise + a * (Math.sin(x * 0.45 + t * 1.3) + 0.6 * Math.sin(z * 0.7 - t * 1.7) + 0.3 * Math.sin((x + z) * 1.3 + t * 2.4)); }
    pos.needsUpdate = true; geo.computeVertexNormals();
  };
  m.userData.update(0);
  return m;
}
