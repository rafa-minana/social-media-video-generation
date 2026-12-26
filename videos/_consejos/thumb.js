// Miniatura común de los consejos 5–10: pared con rayos, personajes a tamaño grande y dos líneas de letras de plastilina.
import { makeKit } from './kit.js';
import { clayLetters } from '/engine/clay-letters.js';
export function thumb({ THREE, scene, camera, style: S }, { wall: wc, ray: rc, l1, l2, face = 'grin', wings = false, dress }) {
  camera.near = 5; camera.far = 400; camera.updateProjectionMatrix(); document.getElementById('title').style.display = 'none';
  const k = makeKit({ THREE, scene, camera, style: S, ZX: { g: 0 } }), { K, sun, bug } = k, { word, M } = clayLetters({ style: S });
  scene.traverse(o => { if (o.userData?.toon) o.visible = false; });
  for (const o of scene.children) if (!o.isLight && o !== sun.target && !o.isDirectionalLight) o.visible = o.isLight || false;
  const fill = new THREE.DirectionalLight(0xfff2e0, 0.6); fill.position.set(3, -2, 20); scene.add(fill);
  const w = M(new THREE.PlaneGeometry(40, 40), wc); w.position.z = -8; w.receiveShadow = false; scene.add(w);
  for (let i = 0, n = 14, T = Math.PI * 2; i < n; i++) { const a = (i + 0.3) / n * T, h = Math.PI / n / 2, s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(Math.cos(a - h) * 22, Math.sin(a - h) * 22); s.lineTo(Math.cos(a + h) * 22, Math.sin(a + h) * 22); const m = M(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }), rc); m.position.set(0, 1.2, -7.96); m.receiveShadow = false; scene.add(m); }
  const G = new THREE.Group(); G.scale.setScalar(9.4); G.position.y = -13.3; scene.add(G);
  const put = (p, x, z, ry, f, ps = {}, y = 0) => { G.add(p); k.person(p, 'g', x, z, ry, ps, f, y); return p; };
  const obj = (o, x, y, z, s = 1, r = [0, 0, 0]) => { G.add(o); return k.show(o, 'g', x, y, z, s, r); };
  const hand = (p, side, x, y, z) => { G.updateMatrixWorld(true); k.reach(p, side, G.localToWorld(new THREE.Vector3(x, y, z))); };
  const setBug = (x, y, z, s = 0.16) => { G.add(bug); bug.visible = true; bug.position.set(x, y, z); bug.scale.setScalar(s); bug.rotation.set(0, 0, 0); };
  const onHead = (p, s = 0.16) => { G.updateMatrixWorld(true); const v = G.worldToLocal(p.userData.toon.head.localToWorld(new THREE.Vector3(0, p.userData.toon.R * 1.0, 0))); setBug(v.x, v.y, v.z, s); };
  dress({ ...k, G, put, obj, hand, setBug, onHead });
  bug.wings.visible = !!wings; const T = new THREE.Group(); T.position.z = 3; scene.add(T);
  word(l1[0], { x: 0, y: 6.5, h: l1[1] ?? 1.45, w: l1[2] ?? 0.78, r: 0.18, gap: 0.4, color: 0xffffff, parent: T, edge: 0.15, back: 0x1c1a3a });
  word(l2[0], { x: 0, y: 3.95, h: l2[1] ?? 1.75, w: l2[2] ?? 0.95, r: 0.22, gap: 0.4, color: 0xffd23a, parent: T, edge: 0.15, back: 0x1c1a3a });
  T.traverse(o => { o.castShadow = false; });
  const c = sun.shadow.camera; c.left = c.bottom = -13; c.right = c.top = 13; c.near = 1; c.far = 80; c.updateProjectionMatrix(); sun.shadow.mapSize.set(4096, 4096);
  return { update() { S.tilt.uAmt.value = 0; S.tilt.uFull.value = 0; S.grade.uVig.value = 0; S.grade.uSat.value = 1.18; S.grade.uCon.value = 1.06; S.grade.uExp.value = 1; scene.fog = null; sun.position.set(-8, 14, 22); sun.shadow.normalBias = 0.04; bug.bug.update(1, { face, wave: 0.8, look: [0, 0], blink: false }); } };
}
