// "Voxel": a world made of blocks. 16x16 textures drawn in code with hard pixels, Lambert light with soft sun shadows,
// a clear blue sky with flat block clouds, and things that build themselves block by block (drop, squash, settle).
// Textures and the block build animation are ported from claude-animation-skills (minecraft/template.html), MIT —
// see ../LICENSE-claude-animation-skills. Any geometry passed to mesh() is voxelised into blocks.
import * as THREE from 'three';
import { rng, clamp, viewmodel } from '../common.js';

export const meta = { name: 'voxel', fov: 60 };

// stateless hash + value noise (terrain, clouds)
export function hash2(i, j, s) { let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(s | 0, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
export function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function setup({ scene, camera, renderer }) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const rnd = rng(23);

  // ---------- 16x16 textures ----------
  const C = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const pick = (arr, w) => { if (!w) return arr[Math.floor(rnd() * arr.length)]; let s = 0; for (const x of w) s += x; let r = rnd() * s; for (let i = 0; i < arr.length; i++) { r -= w[i]; if (r <= 0) return arr[i]; } return arr[arr.length - 1]; };
  const mul = (c, k) => [clamp(Math.round(c[0] * k), 0, 255), clamp(Math.round(c[1] * k), 0, 255), clamp(Math.round(c[2] * k), 0, 255)];
  function makeTex(draw, { mip = true, wrap = false } = {}) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 16;
    const ctx = cv.getContext('2d'), img = ctx.createImageData(16, 16);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const p = draw(x, y), k = (y * 16 + x) * 4;
      img.data[k] = p[0]; img.data[k + 1] = p[1]; img.data[k + 2] = p[2]; img.data[k + 3] = p.length > 3 ? p[3] : 255;
    }
    ctx.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter;
    t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter; t.generateMipmaps = mip; t.anisotropy = 8;
    if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }
  const GREENS = ['#5c9b3b', '#65a443', '#6fad4b', '#558f37', '#79b655', '#4c8631'].map(C), GW = [3, 3, 2, 2, 1, 1];
  const DIRT = ['#866043', '#7a573c', '#96704d', '#6b4a31', '#8d6849', '#5f432c'].map(C);
  const texGrassTop = makeTex(() => pick(GREENS, GW), { wrap: true });
  const dripD = Array.from({ length: 16 }, () => 3 + (rnd() < .55 ? 1 : 0) + (rnd() < .22 ? 1 : 0));
  const texGrassSide = makeTex((x, y) => y < dripD[x] ? mul(pick(GREENS, GW), .92) : (rnd() < .05 ? C('#7d7a76') : pick(DIRT)));
  const texDirt = makeTex(() => rnd() < .04 ? C('#7d7a76') : pick(DIRT));
  const cobPts = Array.from({ length: 10 }, () => [rnd() * 16, rnd() * 16, .78 + rnd() * .4]);
  const texCobble = makeTex((x, y) => {
    let d1 = 99, d2 = 99, k1 = 0;
    for (let i = 0; i < cobPts.length; i++) for (let ox = -16; ox <= 16; ox += 16) for (let oy = -16; oy <= 16; oy += 16) {
      const d = Math.hypot(x + .5 - cobPts[i][0] - ox, y + .5 - cobPts[i][1] - oy);
      if (d < d1) { d2 = d1; d1 = d; k1 = i; } else if (d < d2) d2 = d;
    }
    if (d2 - d1 < 1.15) return mul(C('#4e4e4e'), .9 + rnd() * .2);
    return mul(C('#8b8b8b'), cobPts[k1][2] * (.9 + rnd() * .2) * (d1 < 1.6 ? 1.08 : 1));
  });
  function planks(pal, seam) {
    const offs = [3 + Math.floor(rnd() * 4), 9 + Math.floor(rnd() * 4), 1 + Math.floor(rnd() * 4), 7 + Math.floor(rnd() * 5)];
    const tone = Array.from({ length: 32 }, () => .9 + rnd() * .2);
    return makeTex((x, y) => {
      const b = Math.floor(y / 4);
      if (y % 4 === 3) return mul(C(seam), .95 + rnd() * .1);
      if (x === offs[b]) return mul(C(seam), 1.1);
      return mul(pick(pal), tone[b * 8 + (x >> 1)] * (.95 + rnd() * .08));
    });
  }
  const texPlank = planks(['#b48c56', '#a7814d', '#bd975e', '#9e7848'].map(C), '#6f5333');
  const texRoof = planks(['#7a4a2e', '#6d4128', '#855236', '#633a23'].map(C), '#3f2414');
  const barkTone = Array.from({ length: 16 }, () => pick(['#6a5032', '#5c4429', '#4d3820', '#76593a']));
  const texLogSide = makeTex(x => rnd() < .16 ? mul(C(barkTone[x]), .72) : mul(C(barkTone[x]), .92 + rnd() * .16));
  const texLogTop = makeTex((x, y) => {
    const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    if (d > 6.5) return mul(C(barkTone[(x + y) & 15]), .95);
    return mul(C(Math.floor(d) % 2 ? '#b2915b' : '#987745'), .94 + rnd() * .1);
  });
  const LEAF = ['#3c7b28', '#468b2f', '#306b21', '#295d1b', '#549a3b'].map(C);
  const texLeaves = makeTex(() => rnd() < .13 ? [0, 0, 0, 0] : pick(LEAF), { mip: false });
  const texGlass = makeTex((x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return [222, 240, 248, 255];
    if ((x - y === 3 && x > 4 && x < 10) || (x - y === 6 && x > 8 && x < 12)) return [255, 255, 255, 200];
    return [196, 228, 242, 46];
  }, { mip: false });
  // neutral speckle, tinted by the material colour: any colour becomes a block
  const texTint = makeTex(() => { const k = 200 + Math.floor(rnd() * 56); return [k, k, k]; });

  const lam = (map, o = {}) => new THREE.MeshLambertMaterial({ map, ...o });
  const side3 = (s, t, b) => [s, s, t, b, s, s]; // box faces: +x -x +y -y +z -z
  const TYPES = {
    grass: side3(lam(texGrassSide), lam(texGrassTop), lam(texDirt)),
    dirt: lam(texDirt), stone: lam(texCobble), planks: lam(texPlank), roof: lam(texRoof),
    log: side3(lam(texLogSide), lam(texLogTop), lam(texLogTop)),
    leaves: lam(texLeaves, { alphaTest: .5 }),
    glass: lam(texGlass, { transparent: true, depthWrite: false }),
  };
  const tintCache = new Map();
  const mat = (color, opts = {}) => {
    if (typeof color === 'string' && TYPES[color]) return TYPES[color];
    return tintCache.get(color) ?? tintCache.set(color, lam(texTint, { color, ...opts })).get(color);
  };

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v4 = new THREE.Vector3(), s4 = new THREE.Vector3(), e4 = new THREE.Euler();
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  // cells: [[x,y,z], ...] in block units -> one InstancedMesh
  function instanced(material, cells, { size = 1, cast = true } = {}) {
    const im = new THREE.InstancedMesh(boxGeo, material, Math.max(1, cells.length));
    cells.forEach(([x, y, z], i) => im.setMatrixAt(i, m4.compose(v4.set(x * size, y * size, z * size), q4.identity(), s4.setScalar(size))));
    if (!cells.length) im.setMatrixAt(0, ZERO);
    im.castShadow = cast; im.receiveShadow = true;
    return im;
  }

  // ---------- voxelise any geometry: sample its volume on a grid of `cell` metres ----------
  function inside(geo) {
    const p = geo.parameters ?? {}, t = geo.type;
    if (t === 'SphereGeometry' || t === 'IcosahedronGeometry' || t === 'OctahedronGeometry' || t === 'DodecahedronGeometry') return (x, y, z) => x * x + y * y + z * z <= (p.radius ?? 1) ** 2;
    if (t === 'CylinderGeometry' || t === 'ConeGeometry') {
      const h = p.height ?? 1, rt = t === 'ConeGeometry' ? 0 : p.radiusTop ?? 1, rb = t === 'ConeGeometry' ? p.radius ?? 1 : p.radiusBottom ?? 1;
      return (x, y, z) => Math.abs(y) <= h / 2 && Math.hypot(x, z) <= rb + (rt - rb) * (y / h + 0.5);
    }
    if (t === 'CapsuleGeometry') { const r = p.radius ?? 1, l = (p.height ?? p.length ?? 1) / 2; return (x, y, z) => x * x + z * z + Math.max(0, Math.abs(y) - l) ** 2 <= r * r; }
    return () => true; // boxes and anything else: its bounding box
  }
  function mesh(geo, color = 0xd8d0c0, { cell = 0.2 } = {}) {
    geo.computeBoundingBox();
    const bb = geo.boundingBox, test = inside(geo), cells = [];
    for (let x = bb.min.x + cell / 2; x < bb.max.x; x += cell)
      for (let y = bb.min.y + cell / 2; y < bb.max.y; y += cell)
        for (let z = bb.min.z + cell / 2; z < bb.max.z; z += cell)
          if (test(x, y, z)) cells.push([x / cell, y / cell, z / cell]);
    if (!cells.length) cells.push([0, 0, 0]);
    const im = instanced(mat(color), cells, { size: cell });
    return im;
  }

  // ---------- sky, light, ground ----------
  const SKY_TOP = new THREE.Color(0x5b93f0), SKY_HOR = new THREE.Color(0xb9d3f8);
  function backdrop({ clouds = true, cloudY = 40 } = {}) {
    scene.background = SKY_HOR.clone();
    scene.fog = new THREE.Fog(SKY_HOR.clone(), 60, 300);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: SKY_TOP }, hor: { value: SKY_HOR } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 hor; varying vec3 vP; void main(){ float h = normalize(vP).y; float k = smoothstep(-0.01, 0.55, h); gl_FragColor = vec4(mix(hor, top, pow(k, 0.75)), 1.0);\n#include <colorspace_fragment>\n}',
    }));
    sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
    if (clouds) {
      const CLOUD = 7, cells = [];
      for (let a = -60; a <= 60; a++) for (let b = -60; b <= 60; b++) {
        const n = vnoise(a * .19, b * .19, 21) * .75 + hash2(a, b, 5) * .25;
        if (n > .63) cells.push([a * CLOUD, cloudY, b * CLOUD]);
      }
      const geo = new THREE.BoxGeometry(CLOUD, 3, CLOUD);
      const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), cells.length);
      cells.forEach(([x, y, z], i) => im.setMatrixAt(i, m4.makeTranslation(x, y, z)));
      im.frustumCulled = false; scene.add(im);
    }
    return sky;
  }
  function lights({ target = [0, 0, 0], shadowSize = 14 } = {}) {
    const g = new THREE.Group();
    g.add(new THREE.HemisphereLight(0xf4f8ff, 0x8d9a78, 2.05));
    const sun = new THREE.DirectionalLight(0xfff3df, 1.45);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -shadowSize, right: shadowSize, top: shadowSize, bottom: -shadowSize, near: 1, far: 120 });
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2.5;
    sun.position.set(target[0] - 22, target[1] + 46, target[2] + 30); sun.target.position.set(...target);
    g.add(sun, sun.target);
    scene.add(g);
    return g;
  }
  // a flat grass field whose texture repeats once per `block` metres
  function ground({ size = 400, block = 0.5 } = {}) {
    const t = texGrassTop.clone(); t.needsUpdate = true; t.repeat.set(size / block, size / block);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), lam(t));
    m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
    return m;
  }

  // ---------- blocks that build themselves ----------
  // blocks(list, { size }) list: [{ x, y, z, type, t0 }] in block units; t0 = when it lands. Group.update(t) in the
  // shot's time drops each block in from above with a spin, squashes and settles it (all pure in t).
  function blocks(list, { size = 0.5, drop = 0.2, height = 2.4 } = {}) {
    const g = new THREE.Group(); g.scale.setScalar(size);
    const byType = new Map();
    list.forEach(b => { const k = b.type ?? 'stone'; if (!byType.has(k)) byType.set(k, []); byType.get(k).push({ spin: (rnd() - .5) * .9, sq: .22, ...b }); });
    const meshes = [...byType].map(([type, bl]) => {
      const im = new THREE.InstancedMesh(boxGeo, mat(type), bl.length);
      im.castShadow = type !== 'glass'; im.receiveShadow = true; im.frustumCulled = false; g.add(im);
      return { im, bl };
    });
    function blockMatrix(b, t) {
      const T = b.t0 ?? 0, u = t - (T - drop);
      if (u < 0) return ZERO;
      let yOff, sy, sxz, rot = 0;
      if (t < T) { const p = u / drop; yOff = height * (1 - p * p); const sc = .5 + .5 * p; sy = sxz = sc; rot = (1 - p) * (1 - p) * b.spin; }
      else {
        const v = t - T;
        yOff = v < .16 ? .2 * Math.sin(Math.PI * v / .16) : 0;
        const sq = b.sq * Math.exp(-v * 15) * Math.cos(v * 36);
        sy = 1 - sq; sxz = 1 + sq * .45;
      }
      q4.setFromEuler(e4.set(rot * .4, rot, 0));
      return m4.compose(v4.set(b.x, b.y + yOff + .5 * sy - .5, b.z), q4, s4.set(sxz, sy, sxz));
    }
    g.update = t => { for (const { im, bl } of meshes) { bl.forEach((b, i) => im.setMatrixAt(i, blockMatrix(b, t))); im.instanceMatrix.needsUpdate = true; } };
    g.update(1e9);
    return g;
  }
  // an oak in block units at (x, base, z): trunk + leaf crown -> Group
  function tree({ x = 0, z = 0, base = 0, h = 5, size = 0.5 } = {}) {
    const tr = [], lv = [], occ = new Set();
    for (let k = 0; k < h; k++) tr.push([x, base + k + .5, z]);
    const top = base + h, put = (a, y, b) => { const key = a + ',' + y + ',' + b; if (!occ.has(key)) { occ.add(key); lv.push([a, y + .5, b]); } };
    for (let y = top - 2; y <= top - 1; y++) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
      if (a === 0 && b === 0) continue;
      if (Math.abs(a) === 2 && Math.abs(b) === 2 && rnd() < .6) continue;
      put(x + a, y, z + b);
    }
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (a === 0 && b === 0) continue; if (Math.abs(a) + Math.abs(b) === 2 && rnd() < .35) continue; put(x + a, top, z + b); }
    put(x, top, z); put(x, top + 1, z); put(x + 1, top + 1, z); put(x - 1, top + 1, z); put(x, top + 1, z + 1); put(x, top + 1, z - 1);
    const g = new THREE.Group(); g.scale.setScalar(size);
    g.add(instanced(TYPES.log, tr), instanced(TYPES.leaves, lv));
    return g;
  }
  // terraced terrain from value noise: terrain({ r, seed, levels, size }) -> Group of grass + dirt blocks
  function terrain({ r = 20, seed = 3, levels = 3, scale = .12, size = 0.5 } = {}) {
    const hAt = (i, j) => Math.floor(vnoise(i * scale, j * scale, seed) * (levels + 1));
    const grass = [], dirt = [];
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
      const h = hAt(i, j); if (h < 1) continue;
      grass.push([i, h - .5, j]);
      const mn = Math.min(hAt(i + 1, j), hAt(i - 1, j), hAt(i, j + 1), hAt(i, j - 1));
      for (let k = h - 1; k >= 1; k--) if (mn < k) dirt.push([i, k - .5, j]);
    }
    const g = new THREE.Group(); g.scale.setScalar(size);
    g.add(instanced(TYPES.grass, grass), instanced(TYPES.dirt, dirt));
    g.heightAt = hAt;
    return g;
  }

  // a blocky person (generic, not any game's character): legs, body, arms, head
  function person({ color = 0x3b6fb6, skin = 0xd9a77e, legs = 0x3a3f5c } = {}) {
    const p = new THREE.Group();
    const part = (w, h, d, c, x, y) => { const m = new THREE.Mesh(boxGeo, mat(c)); m.scale.set(w, h, d); m.position.set(x, y, 0); m.castShadow = true; p.add(m); };
    part(.22, .75, .22, legs, -.12, .375); part(.22, .75, .22, legs, .12, .375);
    part(.48, .7, .26, color, 0, 1.1);
    part(.2, .7, .22, color, -.35, 1.1); part(.2, .7, .22, color, .35, 1.1);
    part(.42, .42, .42, skin, 0, 1.68);
    return p;
  }
  function hands({ color = 0x3b6fb6, skin = 0xd9a77e } = {}) {
    const g = viewmodel(camera, scene);
    const hand = new THREE.Group(); g.add(hand);
    const arm = new THREE.Mesh(boxGeo, mat(color)); arm.scale.set(.11, .11, .32); arm.position.z = .14; hand.add(arm);
    const fist = new THREE.Mesh(boxGeo, mat(skin)); fist.scale.set(.12, .12, .12); fist.position.z = -.06; hand.add(fist);
    hand.position.set(.17, -.2, -.5); hand.rotation.set(.25, -.35, 0);
    return hand;
  }
  // appear = the block drop-in for a whole object: falls from above, squashes, settles
  function appear(obj, tl, start = 0, dur = 0.25) {
    if (obj.userData.baseY === undefined) obj.userData.baseY = obj.position.y;
    const u = tl - start;
    obj.visible = u > -dur;
    if (u < 0) { const p = clamp(1 + u / dur); obj.position.y = obj.userData.baseY + 1.2 * (1 - p * p); obj.scale.setScalar(.5 + .5 * p); return 0; }
    const sq = .22 * Math.exp(-u * 15) * Math.cos(u * 36);
    obj.position.y = obj.userData.baseY; obj.scale.set(1 + sq * .45, 1 - sq, 1 + sq * .45);
    return 1;
  }

  return {
    name: 'voxel',
    palette: { bg: 0xb9d3f8, ink: 0x2a2a2a, focus: 0xd1202c, light: 0xffd66e, shadow: 0x4e4e4e, grass: 0x65a443, dirt: 0x866043, stone: 0x8b8b8b, wood: 0xb48c56,
      base: [0xb48c56, 0x8b8b8b, 0x866043, 0xe8e0d0, 0x4b7bea, 0x65a443] },
    mat, mesh, outline: m => m, backdrop, lights, ground, person, hands, appear,
    blocks, tree, terrain, types: Object.keys(TYPES), instanced, textures: { makeTex, pick, mul, C },
  };
}
