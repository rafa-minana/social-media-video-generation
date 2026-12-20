// Mundo base: bosque. Claro en el origen con una cabaña y un árbol enorme, un camino de tierra que cruza de -z a +z,
// un arroyo con puente, pinos y árboles redondos, rocas, troncos y setas rojas.
//
//   import { forest } from '/engine/sets/forest.js';
//   const set = forest({ style: S }); scene.add(set);
//   set.update(t, { stream: { amp: 0.03 } });             // cada fotograma (el arroyo)
//   set.spots.clearing / cabinDoor / bigTree / bridge / path → [x, y, z]
//   set.cams.wide / clearing / path / bridge              → { pos, look }
//   set.parts.cabin, set.parts.bigTree, set.parts.trees, set.parts.stream…
import * as THREE from 'three';
import { house, tree, pine, bush, rock, hill, patch, water, merged, setMesh, rng } from './parts.js';

export function forest({ style: S, seed = 5 } = {}) {
  const r = rng(seed), g = new THREE.Group();
  const pathX = z => Math.sin(z * 0.12) * 2.5;                                            // el camino serpentea
  g.add(patch(S, { w: 150, d: 150, color: 0x6f9a4a, y: 0 }));
  g.add(patch(S, { w: 12, color: 0x8fb065, y: 0.012, shape: 'disc' }));                    // claro más verde
  const dirt = []; for (let z = -60; z < 60; z += 1) dirt.push(new THREE.PlaneGeometry(2.2, 1.15).rotateX(-Math.PI / 2).rotateY(Math.atan(Math.cos(z * 0.12) * 0.3)).translate(pathX(z), 0.02, z));
  g.add(merged(S, dirt, 0xa98a5f, { w: 0 }));
  const stream = water(S, { w: 150, d: 3, color: 0x4f9fca, seg: [120, 6], amp: 0.03 }); stream.position.set(0, 0.01, 10); g.add(stream);
  const bridge = new THREE.Group(), planks = [];
  for (let x = -1.1; x <= 1.1; x += 0.28) planks.push(new THREE.BoxGeometry(0.25, 0.08, 4.2).translate(x, 0.3, 0));
  bridge.add(merged(S, planks, 0xa8784a, { w: 0.004 }));
  for (const x of [-1.2, 1.2]) bridge.add(merged(S, [new THREE.BoxGeometry(0.08, 0.08, 4.2).translate(x, 0.9, 0), ...[-1.8, 0, 1.8].map(z => new THREE.BoxGeometry(0.1, 0.7, 0.1).translate(x, 0.6, z))], 0x6e4a2e));
  bridge.position.set(pathX(10), 0, 10); bridge.rotation.y = Math.PI / 2 + Math.atan(Math.cos(10 * 0.12) * 0.3); g.add(bridge);

  const cabin = house(S, { w: 3.6, d: 3.2, h: 2.4, wall: 0x9a6a42, roof: 0x5a4636, frame: 0xd8c3a0 }); cabin.position.set(-4.5, 0, -4); cabin.rotation.y = 0.6; g.add(cabin);
  const logs = []; for (let y = 0.2; y < 2.4; y += 0.32) logs.push(new THREE.CylinderGeometry(0.15, 0.15, 3.5, 10).rotateZ(Math.PI / 2).translate(0, y, 1.62));
  const logFace = merged(S, logs, 0x8a5a34, { w: 0.004 }); cabin.add(logFace);                   // troncos en la fachada
  const bigTree = tree(S, { h: 11, canopy: 0x3f7a34, trunk: 0x5e3e26, seed: seed * 7 }); bigTree.position.set(5.5, 0, -3.5); g.add(bigTree);

  const trees = [];
  for (let i = 0; i < 140; i++) {
    const a = r() * Math.PI * 2, d = 7.5 + Math.sqrt(r()) * 40, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.abs(x - pathX(z)) < 2.4 || Math.abs(z - 10) < 2.2) continue;                  // ni en el camino ni en el arroyo
    const t = r() < 0.6 ? pine(S, { h: 5 + r() * 4, color: [0x2f6b3a, 0x3a7a40, 0x285e34][i % 3] }) : tree(S, { h: 4 + r() * 3, canopy: [0x4f8a3a, 0x5f9a3e, 0x46803a][i % 3], seed: seed + i });
    t.position.set(x, 0, z); t.rotation.y = r() * 6; g.add(t); trees.push(t);
  }
  for (let i = 0; i < 30; i++) { const a = r() * 6.28, d = 6 + r() * 25, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x - pathX(z)) < 1.8) continue;
    const o = i % 3 === 0 ? rock(S, { s: 0.3 + r() * 0.6, seed: seed * 3 + i }) : bush(S, { s: 0.5 + r() * 0.4, color: [0x5a9a42, 0x4a8a3a][i % 2], seed: seed + i }); o.position.set(x, 0, z); g.add(o); }
  const log = setMesh(S, new THREE.CylinderGeometry(0.3, 0.32, 3, 14).rotateZ(Math.PI / 2), 0x7a5232); log.position.set(2.5, 0.3, 2.5); log.rotation.y = 0.4; g.add(log);
  const caps = [], stems = [];                                                             // setas rojas con lunares
  for (let i = 0; i < 9; i++) { const x = 1.6 + r() * 2.5, z = 1.2 + r() * 2.5, s = 0.08 + r() * 0.08;
    stems.push(new THREE.CylinderGeometry(s * 0.35, s * 0.45, s * 1.2, 8).translate(x, s * 0.6, z));
    caps.push(new THREE.SphereGeometry(s, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, s * 1.1, z)); }
  g.add(merged(S, stems, 0xf4ecd8, { w: 0 }), merged(S, caps, 0xd9372b, { w: 0.004 }));
  for (const [x, z, rr, h, c] of [[-40, -70, 30, 16, 0x5a8a44], [30, -75, 34, 20, 0x4f7f3e], [70, -55, 26, 12, 0x5f8f48]]) { const hl = hill(S, { r: rr, h, color: c }); hl.position.set(x, 0, z); g.add(hl); }

  g.updateMatrixWorld(true);
  g.spots = { clearing: [0, 0, 0], cabinDoor: cabin.localToWorld(new THREE.Vector3(...cabin.userData.door)).toArray(), bigTree: [5.5, 0, -1.6], bridge: [pathX(10), 0.35, 10], path: [pathX(-10), 0, -10] };
  g.cams = {
    wide: { pos: [8, 7, 16], look: [0, 1.5, -2] },              // claro, cabaña y árbol enorme
    clearing: { pos: [0, 1.4, 6], look: [0, 1.6, -4] },         // a la altura de Milo, mirando al claro
    path: { pos: [pathX(-4), 1.3, -4], look: [pathX(-16), 1.2, -16] },   // por el camino hacia el bosque
    bridge: { pos: [pathX(4), 1.4, 4], look: [pathX(10), 0.8, 11] },
  };
  g.parts = { cabin, bigTree, trees, bridge, stream, log };
  g.update = (t, { stream: s = {} } = {}) => { stream.userData.update(t, s); };
  return g;
}
