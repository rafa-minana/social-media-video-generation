// "Papel Riso": a cut-paper diorama printed in risograph. Four flat inks on paper, 3-step toon shading,
// boiling ink outlines, misregistered colour, paper grain and objects moving on twos. Rules: STYLE.md.
import * as THREE from 'three';
import { rng, clamp, steps, pop, outline, outlineMaterial, hullGeometry, grainOverlay, viewmodel } from '../common.js';

export const meta = { name: 'riso', fov: 70 };

export const INKS = {
  paper: 0xf3ebdd, blue: 0x1f4ba8, pink: 0xff4f9a, yellow: 0xffd23f, ink: 0x22203a,
  // overprints (layers of ink over paper), never new colours
  blueWash: 0xa9b5d6, yellowWash: 0xf6e2a0, violet: 0x6b3f9e, orange: 0xff8a3d, mud: 0x7f8fbf,
};

export function setup({ scene, camera }) {
  const P = INKS;
  const gradientMap = new THREE.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, THREE.RedFormat);
  gradientMap.minFilter = gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.needsUpdate = true;
  const cache = new Map();
  const mat = (color, opts = {}) => {
    if (opts.flat) return new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    const key = color;
    return cache.get(key) ?? cache.set(key, new THREE.MeshToonMaterial({ color, gradientMap })).get(key);
  };

  // ink hull that boils 12 times a second, plus an optional misregistered colour hull
  const boil = { value: 0 };
  const inkMats = new Map();
  const inkMat = (color, width) => {
    const k = color + ':' + width;
    return inkMats.get(k) ?? inkMats.set(k, outlineMaterial({ color, width, boil })).get(k);
  };
  function inked(mesh, { width = 0.02, offset = null, offsetColor = P.blue } = {}) {
    outline(mesh, { material: inkMat(P.ink, width) });
    if (offset) outline(mesh, { material: inkMat(offsetColor, width * 0.9), offset });
    return mesh;
  }
  // mesh(geo, color, { width, outline:false, offset:[x,y,z], offsetColor })
  function mesh(geo, color = P.paper, opts = {}) {
    const m = new THREE.Mesh(geo, mat(color));
    return opts.outline === false ? m : inked(m, opts);
  }
  // flat paper cut-out with an ink border just behind it
  function cutout(geo, color = P.paper, border = 1.06) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(geo, mat(color, { flat: true })));
    const b = new THREE.Mesh(geo, mat(P.ink, { flat: true })); b.scale.setScalar(border); b.position.z = -0.002; g.add(b);
    return g;
  }
  // slightly irregular box: paper is never cut perfectly
  function paperBox(w, h, d, seed = 1, jit = 0.03) {
    const g = new THREE.BoxGeometry(w, h, d, 2, 2, 2), r = rng(seed), p = g.attributes.position, seen = new Map();
    for (let i = 0; i < p.count; i++) {
      const key = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
      if (!seen.has(key)) seen.set(key, [(r() - 0.5) * jit * w, (r() - 0.5) * jit * h, (r() - 0.5) * jit * d]);
      const [a, b, c] = seen.get(key); p.setXYZ(i, p.getX(i) + a, p.getY(i) + b, p.getZ(i) + c);
    }
    g.computeVertexNormals();
    return g;
  }
  // contact shadows are flat ovals of blue ink, never shadow maps
  const shadow = (rx = 0.5, rz = rx) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: P.blue, transparent: true, opacity: 0.35, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.scale.set(rx, rz, 1); m.position.y = 0.004; return m;
  };
  // re-colour every toon mesh in a group (keeps hulls)
  const paint = (obj, color) => obj.traverse(o => { if (o.isMesh && o.material.isMeshToonMaterial) o.material = mat(color); });

  let grain = null;
  function backdrop({ color = P.paper, space = false } = {}) {
    scene.background = new THREE.Color(space ? P.blue : color);
    if (!grain) { grain = grainOverlay({ color: P.ink, amount: 0.09 }); scene.add(grain); }
    return grain;
  }
  function lights({ intensity = 1 } = {}) {
    const g = new THREE.Group();
    g.add(new THREE.AmbientLight(0xffffff, 1.6 * intensity));
    const sun = new THREE.DirectionalLight(0xffffff, 1.9 * intensity); sun.position.set(-4, 10, 6); g.add(sun);
    scene.add(g);
    return g;
  }
  // diorama ground: a stepped layer of card
  function ground({ size = 200, color = P.paper } = {}) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat(color, { flat: true }));
    base.rotation.x = -Math.PI / 2; g.add(base);
    return g;
  }
  // simple paper person: body, head, ink hulls
  function person({ color = P.paper, seed = 1 } = {}) {
    const p = new THREE.Group();
    const body = mesh(paperBox(0.42, 0.75, 0.24, seed, 0.06), color, { width: 0.02 }); body.position.y = 0.6; p.add(body);
    const head = mesh(new THREE.IcosahedronGeometry(0.17, 1), P.paper, { width: 0.02 }); head.position.y = 1.15; p.add(head);
    p.add(shadow(0.35, 0.25));
    return p;
  }
  // first-person mitten hand in paper, with a blue sleeve
  function hands({ color = P.paper, sleeve = P.blue } = {}) {
    const g = viewmodel(camera, scene);
    const hand = new THREE.Group(); g.add(hand);
    const palm = mesh(new THREE.IcosahedronGeometry(1, 2), color, { width: 0.08 }); palm.scale.set(0.085, 0.028, 0.1); hand.add(palm);
    const thumb = mesh(new THREE.CapsuleGeometry(0.022, 0.06, 4, 8), color, { width: 0.006 }); thumb.rotation.set(0, 0, 1.1); thumb.position.set(-0.08, 0.012, 0.01); hand.add(thumb);
    const fingers = mesh(new THREE.CapsuleGeometry(0.035, 0.07, 4, 8), color, { width: 0.006 }); fingers.rotation.set(Math.PI / 2, 0, 0); fingers.scale.set(1.9, 1, 0.65); fingers.position.set(0, 0.01, -0.12); hand.add(fingers);
    const sl = mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.07, 10), sleeve, { width: 0.006 }); sl.rotation.x = Math.PI / 2; sl.position.set(0, -0.005, 0.12); hand.add(sl);
    hand.position.set(0.2, -0.24, -0.62); hand.rotation.set(0.5, -0.3, 0.1); hand.scale.setScalar(0.8);
    return hand;
  }

  return {
    name: 'riso',
    palette: { ...P, bg: P.paper, focus: P.pink, light: P.yellow, shadow: P.blue, base: [P.paper, P.blueWash, P.yellowWash, P.blue, P.yellow] },
    mat, mesh, outline: (m, o) => inked(m, o), backdrop, lights, ground, person, hands,
    // objects move on twos (15 fps) and pop in with squash & stretch, never fade
    appear: (obj, tl, start = 0, dur = 0.3) => pop(obj, tl, start, dur, { fps: 15 }),
    motion: t => steps(t, 15),
    inked, cutout, paperBox, shadow, paint,
    frame(t) {
      boil.value = steps(t, 12);
      if (grain) grain.material.uniforms.seed.value = steps(t, 12) * 12;
    },
  };
}
