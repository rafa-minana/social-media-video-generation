// Mundo base: ciudad pequeña. Una calle a lo largo de x con aceras, paso de cebra en el origen, edificios de 2–5 plantas
// con tiendas abajo, el colegio de Milo al norte, farolas, árboles, coches aparcados y una parada de autobús.
//
//   import { city } from '/engine/sets/city.js';
//   const set = city({ style: S }); scene.add(set);
//   set.update(t);                                         // (nada se mueve por defecto; está para el mismo contrato)
//   set.spots.street / crossing / schoolDoor / sidewalkN / sidewalkS / busStop → [x, y, z]
//   set.cams.wide / street / school / crossing             → { pos, look }
//   set.parts.school, set.parts.buildings, set.parts.cars…
import * as THREE from 'three';
import { tree, lamp, car, patch, merged, setMesh, rng } from './parts.js';

// edificio: bloque de color con ventanas en rejilla en la fachada (+z), planta baja de tienda con toldo
function building(S, { w = 6, d = 6, floors = 3, color = 0xe0b48a, awning = 0xd9483b, r }) {
  const g = new THREE.Group(), fh = 2.8, h = floors * fh + 0.6;
  g.add(setMesh(S, new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), color));
  g.add(setMesh(S, new THREE.BoxGeometry(w + 0.2, 0.3, d + 0.2).translate(0, h + 0.15, 0), 0x8a7f74));
  const glass = [], frames = [];
  for (let f = 1; f < floors; f++) for (let x = -w / 2 + 1.1; x <= w / 2 - 1; x += 1.6) {
    if (r() < 0.08) continue;
    glass.push(new THREE.BoxGeometry(0.9, 1.2, 0.08).translate(x, f * fh + 1.4, d / 2 + 0.03));
    frames.push(new THREE.BoxGeometry(1.08, 1.38, 0.05).translate(x, f * fh + 1.4, d / 2 + 0.02));
  }
  if (frames.length) g.add(merged(S, frames, 0xf6f1e6, { w: 0 }), merged(S, glass, 0x5b7fa6, { w: 0 }));
  g.add(setMesh(S, new THREE.BoxGeometry(w * 0.7, 1.9, 0.08).translate(0, 1.15, d / 2 + 0.03), 0x9cc3dd, { w: 0 }));   // escaparate
  g.add(setMesh(S, new THREE.BoxGeometry(w * 0.75, 0.1, 1.1).rotateX(0.35).translate(0, 2.45, d / 2 + 0.5), awning));    // toldo
  return g;
}

export function city({ style: S, seed = 7 } = {}) {
  const r = rng(seed), g = new THREE.Group();
  g.add(patch(S, { w: 200, d: 200, color: 0x9aa39a, y: 0 }));
  g.add(patch(S, { w: 200, d: 8, color: 0x55585c, y: 0.01 }));                            // asfalto
  const lines = []; for (let x = -90; x < 90; x += 4) lines.push(new THREE.PlaneGeometry(2, 0.15).rotateX(-Math.PI / 2).translate(x, 0.02, 0));
  const zebra = []; for (let z = -3.2; z <= 3.2; z += 0.8) zebra.push(new THREE.PlaneGeometry(3, 0.45).rotateX(-Math.PI / 2).translate(0, 0.025, z));
  g.add(merged(S, lines.filter((_, i) => Math.abs(-90 + i * 4) > 2.5), 0xf2e8c8, { w: 0 }), merged(S, zebra, 0xf6f1e6, { w: 0 }));
  for (const s of [-1, 1]) g.add(setMesh(S, new THREE.BoxGeometry(200, 0.15, 3.5).translate(0, 0.075, s * 5.75), 0xc8c2b8, { w: 0 }));   // aceras

  const school = new THREE.Group();
  school.add(setMesh(S, new THREE.BoxGeometry(16, 7, 8).translate(0, 3.5, 0), 0xe6c27a));
  school.add(setMesh(S, new THREE.BoxGeometry(5, 9.5, 8.4).translate(0, 4.75, 0), 0xd9a95a));
  const sg = [], sf = []; for (const f of [1, 4]) for (let x = -7; x <= 7; x += 2) if (Math.abs(x) > 2.5) { sg.push(new THREE.BoxGeometry(1.1, 1.5, 0.1).translate(x, f + 0.9, 4.05)); sf.push(new THREE.BoxGeometry(1.3, 1.7, 0.06).translate(x, f + 0.9, 4.02)); }
  school.add(merged(S, sf, 0xf6f1e6, { w: 0 }), merged(S, sg, 0x5b7fa6, { w: 0 }));
  school.add(setMesh(S, new THREE.BoxGeometry(2.2, 2.6, 0.1).translate(0, 1.3, 4.25), 0x6e4426));
  const clock = setMesh(S, new THREE.CylinderGeometry(0.9, 0.9, 0.15, 32).rotateX(Math.PI / 2).translate(0, 7.6, 4.3), 0xfaf4e6); school.add(clock);
  school.add(setMesh(S, new THREE.BoxGeometry(0.1, 0.65, 0.05).translate(0, 7.85, 4.4), 0x2b2422, { w: 0 }), setMesh(S, new THREE.BoxGeometry(0.45, 0.1, 0.05).translate(0.2, 7.6, 4.4), 0x2b2422, { w: 0 }));
  school.position.set(0, 0, -13); g.add(school);

  const colors = [0xe0b48a, 0xc9d6c2, 0xf0c9c0, 0xbfd3e0, 0xf2dca0, 0xd8c0e0, 0xe8a98a], awnings = [0xd9483b, 0x3f7fb6, 0x5a9a42, 0xf2c14e];
  const buildings = [];
  for (const side of [-1, 1]) for (let x = -60, i = 0; x < 60; i++) {
    const w = 5 + r() * 3; x += w / 2;
    if (side < 0 && Math.abs(x) < 10) { x = 10 + w / 2; }                                  // hueco del colegio
    const b = building(S, { w, d: 7, floors: 2 + Math.floor(r() * 4), color: colors[(i + (side > 0 ? 3 : 0)) % colors.length], awning: awnings[i % 4], r });
    b.position.set(x, 0, side * 11); if (side > 0) b.rotation.y = Math.PI; g.add(b); buildings.push(b); x += w / 2 + 0.3;
  }
  for (let x = -40; x <= 40; x += 10) for (const s of [-1, 1]) { const l = lamp(S); l.position.set(x + (s > 0 ? 5 : 0), 0.15, s * 7); g.add(l); }
  for (let x = -35; x <= 35; x += 14) { if (Math.abs(x + 7) < 6) continue; const t = tree(S, { h: 4, seed: seed + x }); t.position.set(x + 7, 0.15, -6.8); g.add(t); }
  const cars = [[-14, 3, 0xd9483b], [-8.5, 3, 0x3f7fb6], [12, -3, 0xf2c14e], [19, -3, 0x5a9a42], [26, 3, 0xf0f0f0]].map(([x, z, c]) => { const k = car(S, { color: c }); k.position.set(x, 0, z); if (z < 0) k.rotation.y = Math.PI; g.add(k); return k; });
  const stop = new THREE.Group();                                                          // parada de autobús
  stop.add(setMesh(S, new THREE.BoxGeometry(3, 0.1, 1.4).translate(0, 2.5, 0), 0x3d4a52), setMesh(S, new THREE.BoxGeometry(3, 2.3, 0.06).translate(0, 1.3, -0.65), 0x9cc3dd, { w: 0 }));
  for (const x of [-1.45, 1.45]) stop.add(setMesh(S, new THREE.BoxGeometry(0.08, 2.5, 0.08).translate(x, 1.25, -0.6), 0x3d4a52));
  stop.add(setMesh(S, new THREE.BoxGeometry(2.4, 0.08, 0.45).translate(0, 0.5, -0.35), 0xa8784a));
  stop.position.set(-20, 0.15, 6.3); stop.rotation.y = Math.PI; g.add(stop);

  g.spots = { street: [0, 0, 0], crossing: [0, 0, 3.2], schoolDoor: [0, 0, -8.2], sidewalkN: [-5, 0.15, -5.5], sidewalkS: [5, 0.15, 5.5], busStop: [-20, 0.15, 6] };
  g.cams = {
    wide: { pos: [-24, 12, 1], look: [0, 2, -7] },               // desde arriba a lo largo de la calle: colegio y edificios
    street: { pos: [-14, 1.4, 1.5], look: [10, 2.5, -1] },      // a ras de calle a lo largo de x
    school: { pos: [0, 1.4, 3], look: [0, 4, -13] },            // frente al colegio desde el paso de cebra
    crossing: { pos: [6, 1.3, 6], look: [0, 0.8, 0] },
  };
  g.parts = { school, buildings, cars, stop, clock };
  g.update = () => {};
  return g;
}
