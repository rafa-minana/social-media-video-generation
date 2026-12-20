// Mundo base: pueblo costero. Plaza con campanario, casas alrededor, playa con barcas, muelle y mar que se mueve.
// La tierra está hacia -z y el mar hacia +z; la plaza en el origen.
//
//   import { coastTown } from '/engine/sets/coast.js';
//   const set = coastTown({ style: S }); scene.add(set);
//   set.update(t, { sea: { amp: 0.12, rise: 0 } });    // cada fotograma (olas; rise sube o baja el mar entero, en metros)
//   set.spots.plaza / beach / pierEnd / towerDoor / home  → [x, y, z] donde poner a Milo o a la gente
//   set.cams.wide / plaza / shore / pier                  → { pos, look } para shots.json
//   set.parts.tower.userData.bell (pivote de la campana), set.parts.houses[i], set.parts.boats[i], set.parts.sea…
import * as THREE from 'three';
import { house, bellTower, tree, bush, rock, fence, lamp, boat, hill, patch, water, merged, setMesh, rng } from './parts.js';

export function coastTown({ style: S, seed = 3 } = {}) {
  const r = rng(seed), g = new THREE.Group();
  g.add(patch(S, { w: 140, d: 90, color: 0x8fb065, y: 0 }).translateZ(-35));            // tierra (hacia -z)
  g.add(patch(S, { w: 140, d: 11, color: 0xe8d29c, y: 0.015 }).translateZ(6.5));          // playa
  const sea = water(S, { w: 160, d: 90, color: 0x3d8fc4 }); sea.position.set(0, -0.05, 55); g.add(sea);
  g.add(patch(S, { w: 9, color: 0xcbbfa6, y: 0.02, shape: 'disc' }));                    // plaza de piedra
  const cob = []; for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 4.2; cob.push(new THREE.CylinderGeometry(0.18, 0.2, 0.04, 7).translate(Math.cos(a) * d, 0.03, Math.sin(a) * d)); }
  g.add(merged(S, cob, 0xb5a88f, { w: 0 }));

  const tower = bellTower(S); tower.position.set(0, 0, -7); g.add(tower);
  const homes = [[-6.5, -1.5, 0x9fc4d8, 0xb5533c], [-6, -6.5, 0xf2d6a2, 0x8c4a3a], [6.5, -1.5, 0xf0c9c0, 0x4f6f8f], [6, -6.5, 0xeadfc8, 0xb5533c], [-3.5, -12, 0xd8e6c2, 0x8c4a3a], [4, -12.5, 0xf6e7b6, 0xb5533c]];
  const houses = homes.map(([x, z, wall, roof], i) => {
    const h = house(S, { w: 3 + r() * 0.8, d: 3, h: 2.4 + r() * 0.6, wall, roof }); h.position.set(x, 0, z);
    h.rotation.y = Math.atan2(-x, -z); g.add(h); return h;                                 // todas miran a la plaza
  });
  for (let i = 0; i < 8; i++) {                                                           // segunda fila, más arriba y más pequeña
    const h = house(S, { w: 2.6, d: 2.6, h: 2.2, wall: [0xeadfc8, 0xf2d6a2, 0xcfe0e8, 0xf0c9c0][i % 4], roof: [0xb5533c, 0x8c4a3a][i % 2], chimney: i % 3 === 0 });
    h.position.set(-21 + i * 6 + r() * 1.5, 0, -20 - r() * 3); h.scale.setScalar(0.9); g.add(h);
  }
  // muelle de tablas con postes, de la playa al mar
  const deck = [], posts = [];
  for (let z = 6; z < 22; z += 0.5) deck.push(new THREE.BoxGeometry(1.8, 0.08, 0.45).translate(0, 0.55, z));
  for (let z = 6; z <= 22; z += 2) for (const x of [-0.85, 0.85]) posts.push(new THREE.CylinderGeometry(0.1, 0.1, 1.6, 8).translate(x, 0, z));
  const pier = new THREE.Group(); pier.add(merged(S, deck, 0xa8784a, { w: 0.004 }), merged(S, posts, 0x6e4a2e)); pier.position.x = 5; g.add(pier);
  const boats = [[-7, 5.5, 0.3, 0x3f7fb6], [-3.5, 4.8, -0.4, 0xd9483b], [-10.5, 6, 0.15, 0xf2c14e]].map(([x, z, ry, c]) => { const b = boat(S, { color: c }); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b); return b; });
  for (let i = 0; i < 9; i++) { const k = rock(S, { s: 0.4 + r() * 0.5, seed: seed * 10 + i }); k.position.set(-24 + i * 5.5 + r() * 2, 0, 9.5 + r() * 1.5); g.add(k); }
  for (const [x, z] of [[-4.3, 2.4], [4.3, 2.4], [-4.3, -4.5], [4.3, -4.5]]) { const l = lamp(S); l.position.set(x, 0, z); g.add(l); }
  for (const [x, z, len, ry] of [[-11, 1.5, 6, 0], [11, 1.5, 6, 0], [-10, -4, 5, Math.PI / 2]]) { const f = fence(S, { len }); f.position.set(x, 0, z); f.rotation.y = ry; g.add(f); }
  for (let i = 0; i < 10; i++) { const x = (r() < 0.5 ? -1 : 1) * (10 + r() * 14), z = -3 - r() * 16;
    const t = i % 3 ? tree(S, { h: 3.5 + r() * 2, seed: seed + i }) : bush(S, { seed: seed + i }); t.position.set(x, 0, z); g.add(t); }
  for (const [x, z, rr, h, c] of [[-30, -45, 22, 10, 0x7fa858], [18, -50, 26, 14, 0x6f9a50], [55, -40, 20, 8, 0x86ad5e], [-60, -35, 18, 9, 0x6f9a50]]) { const hl = hill(S, { r: rr, h, color: c }); hl.position.set(x, 0, z); g.add(hl); }

  g.updateMatrixWorld(true);
  g.spots = { plaza: [0, 0, 0], beach: [-2, 0, 6], pierEnd: [5, 0.6, 21], towerDoor: [0, 0, -5.3], home: houses[0].localToWorld(new THREE.Vector3(...houses[0].userData.door)).toArray() };
  g.cams = {
    wide: { pos: [12, 9, 26], look: [0, 1, -3] },               // pueblo, playa y mar en un plano
    plaza: { pos: [0, 1.5, 5], look: [0, 2.2, -6] },            // desde la playa hacia el campanario
    shore: { pos: [-4, 1.4, 7.5], look: [8, 0.8, 20] },           // desde la playa hacia el mar y el muelle
    pier: { pos: [5, 1.9, 8], look: [5, 1.2, 30] },             // por el muelle hacia mar abierto
  };
  g.parts = { tower, houses, boats, pier, sea };
  g.update = (t, { sea: s = {} } = {}) => { sea.userData.update(t, s); };
  return g;
}
