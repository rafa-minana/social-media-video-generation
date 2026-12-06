// Style demo: one small world built only with the style kit, so it renders in any style.
//   node render.js videos/style-demo --at 1,5,9,13 --style toon
// P01 wide world · P02 the focus object pops in · P03 a person and your hand · P04 the style's own extras (if it has them).
// Pure in t: nothing here keeps state between frames.
import { rng } from '/engine/kit.js';

export function build({ THREE, scene, camera, style: S }) {
  if (!S) throw new Error('style-demo needs a style: add "style" to script.json or pass --style');
  const P = S.palette;
  const base = P.base;

  S.backdrop();
  S.lights();
  scene.add(S.ground());

  // P01: a ring of simple props in the palette
  const r = rng(7);
  const props = new THREE.Group(); scene.add(props);
  const geos = [new THREE.BoxGeometry(0.8, 0.8, 0.8), new THREE.CylinderGeometry(0.35, 0.45, 1.1, 10),
    new THREE.ConeGeometry(0.45, 1.2, 8), new THREE.IcosahedronGeometry(0.5, 1)];
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.9 + (i / 8) * Math.PI * 0.8;
    const m = S.mesh(geos[i % geos.length], base[i % base.length]);
    m.position.set(Math.cos(a) * 3.2, 0.55, Math.sin(a) * 3.2 - 0.5);
    m.rotation.y = r() * 3;
    props.add(m);
  }
  // a back wall of stacked blocks for depth
  for (let i = 0; i < 6; i++) {
    const w = S.mesh(new THREE.BoxGeometry(1.4, 1 + r() * 2.2, 0.4), base[(i + 2) % base.length]);
    w.position.set(-4.2 + i * 1.7, w.geometry.parameters.height / 2, -4.5);
    props.add(w);
  }

  // P02: the one focus object
  const focus = S.mesh(new THREE.IcosahedronGeometry(0.45, 2), P.focus);
  focus.position.set(0, 0.95, 0);
  scene.add(focus);

  // P03: a person and first-person hands
  const person = S.person ? S.person({ color: base[1] }) : S.mesh(new THREE.CapsuleGeometry(0.25, 0.9, 4, 10), base[1]);
  person.position.set(-2.4, person.isMesh ? 0.7 : 0, -1.2);
  scene.add(person);
  const hand = S.hands?.();

  // P04: style-specific extras, all optional
  const extras = new THREE.Group(); extras.position.set(40, 0, 0); scene.add(extras);
  const planet = S.planet?.({ color: P.focus, r: 1.6 });
  if (planet) { planet.position.set(-1.8, 3.4, 0); extras.add(planet); }
  const label = S.label?.('EXTRAS');
  if (label) { label.position.set(1.6, 4.6, 0); extras.add(label); }
  const blocks = S.blocks?.(Array.from({ length: 27 }, (_, i) => ({ x: (i % 3) - 1, y: Math.floor(i / 9), z: Math.floor(i / 3) % 3 - 1, type: ['grass', 'stone', 'planks'][Math.floor(i / 9)], t0: i * 0.08 })));
  if (blocks) { blocks.position.set(2, 0.5, 0); extras.add(blocks); }
  const tree = S.branchTree?.({ depth: 5, len: 1.4 });
  if (tree) { tree.position.set(-2.2, 0.3, 0); extras.add(tree); }
  const graph = S.lineGraph?.({ values: [1, 1.4, 2, 2.6, 4, 7, 12], w: 3.2, h: 2.4 });
  if (graph) { graph.position.set(0.6, 1.2, 0); extras.add(graph); }
  const people = S.person ? [0, 1, 2].map(i => {
    const p = S.person({ color: base[(i + 2) % base.length], seed: 10 + i, pose: ['wave', 'think', 'stand'][i] });
    p.position.set(-3 + i * 1.3, 0, 2.2); extras.add(p); return p;
  }) : [];

  return {
    update(t, shot) {
      const id = shot?.id ?? 'P01';
      const tl = shot?.t ?? t;
      focus.visible = id >= 'P02';
      if (id === 'P02-pop') S.appear(focus, tl, 0.6, 0.35); else focus.scale.setScalar(1);
      focus.rotation.y = S.motion ? S.motion(t) * 0.8 : t * 0.8;
      person.visible = id >= 'P03';
      if (hand) hand.visible = id === 'P03-people';
      extras.visible = id === 'P04-extras';
      blocks?.update?.(id === 'P04-extras' ? tl : 99);
      tree?.update?.(id === 'P04-extras' ? tl : 99);
      graph?.update?.(id === 'P04-extras' ? tl : 99);
      person.update?.(t);
      people.forEach(p => p.update?.(t));
      planet?.update?.(t);
    },
  };
}
