// "Low-poly": PS1-era 3D. Rendered at 360x640 and shown 3x with hard pixels, vertices snapped to that grid,
// 15-bit colour with a 4x4 Bayer dither, flat-shaded Lambert, tiny textures drawn in code, warm fog.
// Recipe ported from claude-animation-skills (low-poly/template.html), MIT — see ../LICENSE-claude-animation-skills.
import * as THREE from 'three';
import { canvasTexture, pixelPainter, viewmodel } from '../common.js';

const RW = 360, RH = 640;
export const meta = {
  name: 'lowpoly', resolution: [RW, RH], antialias: false, fov: 52, captionSize: 50,
  fonts: { LowpolyInter: { url: 'fonts/inter-700.woff2', weight: 700 } },
  css: `#caption { font-family: 'LowpolyInter', sans-serif; font-weight: 700; color: #fff21a; letter-spacing: .05em;
      -webkit-text-stroke: 0; text-shadow: -3px -3px 0 #000, 3px -3px 0 #000, -3px 3px 0 #000, 3px 3px 0 #000, 0 -3px 0 #000, 0 3px 0 #000, -3px 0 0 #000, 3px 0 0 #000, 0 4px 0 #000; }
    #caption .em { color: #fff; }
    #title span { font-family: 'LowpolyInter', sans-serif; background: #fff21a; border-radius: 0; box-shadow: 6px 6px 0 #000; }`,
};

// PS1 shader patch: snap clip-space vertices to the 360x640 grid and quantise colour to 5 bits with Bayer dither
const SNX = (RW / 2).toFixed(1), SNY = (RH / 2).toFixed(1);
export function ps1(m) {
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      if (gl_Position.w > 0.0) { vec2 sn = vec2(${SNX}, ${SNY});
        gl_Position.xy = floor(gl_Position.xy / gl_Position.w * sn + 0.5) / sn * gl_Position.w; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      { const float BY[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
        ivec2 q = ivec2(mod(gl_FragCoord.xy, 4.0));
        float th = (BY[q.x + q.y * 4] + 0.5) / 16.0 - 0.5;
        gl_FragColor.rgb = clamp(floor(gl_FragColor.rgb * 31.0 + th + 0.5) / 31.0, 0.0, 1.0); }`);
  };
  m.customProgramCacheKey = () => 'ps1';
  return m;
}

export function setup({ scene, camera }) {
  const PAL = {
    fog: 0x4a3426, sky: 0x6b4a3a, earth: 0x5c4434, grass: 0x6f8f3c, stone: 0x8a8274, wood: 0x8a5a34, plaster: 0xd9be8f,
    cream: 0xe9dcc0, red: 0xd7473a, yellow: 0xfff21a, blue: 0x3b5a6e, snow: 0xe8ecef, ink: 0x1c1c1c,
  };
  const lam = (o = {}) => ps1(new THREE.MeshLambertMaterial({ flatShading: true, ...o }));
  const basic = (o = {}) => ps1(new THREE.MeshBasicMaterial(o));
  const mats = new Map();
  const mat = (color, opts = {}) => {
    if (opts.map || opts.basic) return opts.basic ? basic({ color, ...opts, basic: undefined }) : lam({ color, ...opts });
    return mats.get(color) ?? mats.set(color, lam({ color })).get(color);
  };
  // low-poly look: the mesh is used as given; keep geometry to a few segments (BoxGeometry, 6–8 sided cylinders)
  const mesh = (geo, color = PAL.cream, opts = {}) => new THREE.Mesh(geo, mat(color, opts));

  // ---------- textures: 16–64 px, nearest filtering, drawn in code with a seeded rng ----------
  const pp = pixelPainter(1925);
  const { px, noise, col, rnd } = pp;
  const pixelTex = (w, h, draw, key) => canvasTexture(w, h, g => draw(g, w, h, pp), { pixel: true, key });
  const T = {
    stone: () => pixelTex(32, 32, g => {
      noise(g, 0, 0, 32, 32, 0x9c9282, .07);
      for (let i = 0; i < 32; i++) { px(g, i, 0, col(0x6c6355)); px(g, 0, i, col(0x6c6355)); px(g, i, 16, col(0x766c5e)); px(g, 16, i, col(0x766c5e)); }
      for (let k = 0; k < 14; k++) px(g, rnd() * 32 | 0, rnd() * 32 | 0, col(0x857b6c));
    }, 'lp-stone'),
    wood: () => pixelTex(32, 32, g => {
      for (let y = 0; y < 32; y++) { const b = [0x8a5a34, 0x7a4e2c, 0x956238, 0x815330][(y / 8) | 0]; for (let x = 0; x < 32; x++) px(g, x, y, col(b, .9 + rnd() * .14 + .05 * Math.sin(x * .6 + y))); }
      for (let y = 7; y < 32; y += 8) for (let x = 0; x < 32; x++) px(g, x, y, col(0x4a2e18));
    }, 'lp-wood'),
    plaster: () => pixelTex(32, 32, g => { noise(g, 0, 0, 32, 32, 0xd9be8f, .045); for (let k = 0; k < 20; k++) px(g, rnd() * 32 | 0, rnd() * 32 | 0, col(0xc8ab7b)); }, 'lp-plaster'),
    grass: () => pixelTex(32, 32, g => { noise(g, 0, 0, 32, 32, 0x6f8f3c, .09); for (let k = 0; k < 60; k++) px(g, rnd() * 32 | 0, rnd() * 32 | 0, col(rnd() < .5 ? 0x86a64a : 0x58762e), 1, 2); }, 'lp-grass'),
    gravel: () => pixelTex(32, 32, g => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const r = rnd(); px(g, x, y, col(r < .3 ? 0x5d554c : r < .6 ? 0x6f665a : r < .85 ? 0x857a6b : 0x463f38, .9 + rnd() * .2)); } }, 'lp-gravel'),
    snow: () => pixelTex(32, 32, g => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const r = rnd(); px(g, x, y, col(r < .58 ? 0xe8ecef : r < .78 ? 0xc9d0d6 : r < .92 ? 0x6f665a : 0x463f38, .94 + rnd() * .08)); } }, 'lp-snow'),
  };
  // a texture repeated n times on a mesh's uv
  const tiled = (tex, rx, ry) => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return t; };

  function backdrop({ color = PAL.fog, near = 12, far = 45 } = {}) {
    scene.background = new THREE.Color(color);
    scene.fog = new THREE.Fog(color, near, far);
  }
  function lights() {
    const g = new THREE.Group();
    g.add(new THREE.HemisphereLight(0xffe2bc, 0x5c3f2c, 1.7));
    const key = new THREE.DirectionalLight(0xffc285, 1.35); key.position.set(4, 6, 7); g.add(key);
    const fill = new THREE.DirectionalLight(0xb8c4ff, 0.3); fill.position.set(-6, 3, 5); g.add(fill);
    scene.add(g);
    return g;
  }
  function ground({ size = 120, texture = 'grass' } = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), lam({ map: tiled(T[texture](), size / 2, size / 2) }));
    m.rotation.x = -Math.PI / 2;
    return m;
  }
  // a chunky box person: few boxes, flat colours
  function person({ color = PAL.blue, skin = 0xe0b48a } = {}) {
    const p = new THREE.Group();
    const add = (w, h, d, c, x, y, z = 0) => { const m = mesh(new THREE.BoxGeometry(w, h, d), c); m.position.set(x, y, z); p.add(m); return m; };
    add(0.16, 0.75, 0.18, PAL.earth, -0.11, 0.375); add(0.16, 0.75, 0.18, PAL.earth, 0.11, 0.375);
    add(0.5, 0.6, 0.26, color, 0, 1.05);
    add(0.13, 0.55, 0.14, color, -0.33, 1.05); add(0.13, 0.55, 0.14, color, 0.33, 1.05);
    add(0.3, 0.3, 0.3, skin, 0, 1.53);
    add(0.32, 0.1, 0.32, PAL.ink, 0, 1.7);
    return p;
  }
  function hands({ color = PAL.blue, skin = 0xe0b48a } = {}) {
    const g = viewmodel(camera, scene);
    const hand = new THREE.Group(); g.add(hand);
    const arm = mesh(new THREE.BoxGeometry(0.09, 0.09, 0.3), color); arm.position.z = 0.15; hand.add(arm);
    const fist = mesh(new THREE.BoxGeometry(0.11, 0.08, 0.12), skin); hand.add(fist);
    hand.position.set(0.17, -0.2, -0.5); hand.rotation.set(0.3, -0.3, 0);
    return hand;
  }
  // things appear in hard steps (12 fps), the way an old console animates
  const appear = (obj, tl, start = 0, dur = 0.3) => {
    const tt = Math.floor(tl * 12) / 12, k = Math.min(1, Math.max(0, (tt - start) / dur));
    obj.scale.setScalar(Math.max(1e-4, k < 1 ? 1.15 * k : 1)); obj.visible = k > 0; return k;
  };

  return {
    name: 'lowpoly',
    palette: { ...PAL, bg: PAL.fog, focus: PAL.red, light: PAL.yellow, shadow: PAL.earth, base: [PAL.cream, PAL.stone, PAL.wood, PAL.plaster, PAL.blue, PAL.grass] },
    mat, mesh, outline: m => m, backdrop, lights, ground, person, hands, appear,
    motion: t => Math.floor(t * 12) / 12,
    ps1, lam, basic, pixelTex, textures: T, tiled, painter: pp,
  };
}
