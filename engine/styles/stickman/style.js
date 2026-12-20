// "Stickman": a bright cartoon world with thick ink outlines (#221c22), saturated colours, soft contact shadows and
// stick people with big white heads and drawn faces. The people are the stick-figure skill's canvas drawings
// (ported, MIT — see ../LICENSE-claude-animation-skills) on camera-facing cards, redrawn from t every frame.
import * as THREE from 'three';
import { outline as inkOutline, outlineMaterial, gradientDome, contactShadow, viewmodel, clamp } from '../common.js';
import { drawStick, POSE, INK } from './chars.js';

export const meta = {
  name: 'stickman', fov: 55, captionSize: 96, captionWords: 2,
  fonts: { StickPoppins: { url: 'fonts/poppins-700.ttf', weight: 700 } },
  css: `#caption { font-family: 'StickPoppins', sans-serif; font-weight: 700; text-transform: lowercase; -webkit-text-stroke: 12px #221c22; }
    #caption .em { color: #f2b52a; }
    #title span { font-family: 'StickPoppins', sans-serif; background: #fff; color: #221c22; border: 6px solid #221c22; }
    #counter .value { font-family: 'StickPoppins', sans-serif; -webkit-text-stroke: 8px #221c22; }`,
};

const hex = c => '#' + new THREE.Color(c).getHexString();

export function setup({ scene, camera }) {
  const PAL = {
    ink: 0x221c22, red: 0xe0392f, blue: 0x2f63c9, yellow: 0xf2b52a, green: 0x3fa35b, navy: 0x2a3f8f, purple: 0x7a4bc4,
    cream: 0xf6f1e8, grass: 0x6cc04a, skyTop: 0x3ea6ee, skyLow: 0xc9ecfb, wood: 0xc88b52, orange: 0xf08a3a,
  };
  // 2-step toon: flat colour with one shadow band, never a gradient
  const ramp = new THREE.DataTexture(new Uint8Array([170, 255]), 2, 1, THREE.RedFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
  const cache = new Map();
  const mat = color => cache.get(color) ?? cache.set(color, new THREE.MeshToonMaterial({ color, gradientMap: ramp })).get(color);
  const inkMat = outlineMaterial({ color: INK, width: 0.025, screen: true });
  function mesh(geo, color = PAL.cream, { outline = true } = {}) {
    const m = new THREE.Mesh(geo, mat(color));
    if (outline) inkOutline(m, { material: inkMat });
    return m;
  }

  function backdrop() {
    scene.background = new THREE.Color(PAL.skyLow);
    scene.add(gradientDome({ top: PAL.skyTop, mid: 0x7cc8f4, low: PAL.skyLow }));
  }
  function lights() {
    const g = new THREE.Group();
    g.add(new THREE.AmbientLight(0xffffff, 1.5));
    const sun = new THREE.DirectionalLight(0xfff6e6, 1.8); sun.position.set(-4, 9, 6); g.add(sun);
    scene.add(g);
    return g;
  }
  function ground({ size = 400, color = PAL.grass } = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat(color));
    m.rotation.x = -Math.PI / 2;
    return m;
  }

  // ---------- people: person({ color, pose, face, height }) -> Group with .update(t) ----------
  // pose: 'idle' | 'handsUp' | 'hips' | 'wave' | 'think' | 'point', or { arms: { L:[a1,a2], R:[...] }, legs: {...} }
  const POSES = {
    ...POSE,
    stand: POSE.idle,
    wave: { arms: { L: [.3, -.1], R: [2.7, .5] }, legs: POSE.idle.legs },
    think: { arms: { L: [.5, -1.8], R: [.9, -2.6] }, legs: POSE.idle.legs },
    point: { arms: { L: [.3, -.1], R: [1.5, 0] }, legs: POSE.idle.legs },
  };
  const CW = 512, CH = 640, S = 600; // canvas size and figure scale in canvas pixels (figure is ~0.96 S tall)
  const cards = [];
  function person({ color = PAL.red, stripes = null, pose = 'idle', face = {}, height = 1.7, seed = 0 } = {}) {
    const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
    const ctx = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const h = height * CH / (S * 0.96), w = h * CW / CH;
    const card = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2 - h * 0.03, 0),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide }));
    const g = new THREE.Group(); g.add(card);
    const P = typeof pose === 'string' ? (POSES[pose] ?? POSES.idle) : pose;
    const cols = [hex(color), hex(stripes ?? color)];
    let last = '';
    g.update = t => {
      // face the camera around the vertical axis only (a card standing on the ground)
      const wp = g.getWorldPosition(new THREE.Vector3());
      card.rotation.y = Math.atan2(camera.position.x - wp.x, camera.position.z - wp.z) - (g.parent ? new THREE.Euler().setFromQuaternion(g.parent.getWorldQuaternion(new THREE.Quaternion())).y : 0);
      // idle life from t: a little arm sway and a blink every ~3 s (never at t = 0)
      const sway = 0.06 * Math.sin(t * 2.1 + seed);
      const arms = { L: [P.arms.L[0] + sway, P.arms.L[1]], R: [P.arms.R[0] - sway, P.arms.R[1]] };
      const blink = ((t + seed * 1.37 + 1.4) % 3.1) < 0.12 ? 1 : 0;
      const key = `${arms.L[0].toFixed(3)}:${blink}`;
      if (key === last) return;
      last = key;
      ctx.clearRect(0, 0, CW, CH);
      drawStick(ctx, { x: CW / 2, y: CH - 24, s: S, cols, arms, legs: P.legs, face: { ...face, blink }, hat: 'none', belt: false });
      tex.needsUpdate = true;
    };
    g.update(0);
    cards.push(g);
    return g;
  }
  // first person: an ink stick forearm and a round white fist with an outline
  function hands({ sleeve = PAL.red } = {}) {
    const g = viewmodel(camera, scene);
    const hand = new THREE.Group(); g.add(hand);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.4, 10), new THREE.MeshBasicMaterial({ color: INK }));
    stick.rotation.x = Math.PI / 2; stick.position.z = 0.2; hand.add(stick);
    const cuff = mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.06, 16), sleeve); cuff.rotation.x = Math.PI / 2; cuff.position.z = 0.36; hand.add(cuff);
    const fist = mesh(new THREE.SphereGeometry(0.045, 20, 14), PAL.cream); hand.add(fist);
    hand.position.set(0.17, -0.22, -0.75); hand.rotation.set(0.35, -0.35, 0); hand.scale.setScalar(0.75);
    return hand;
  }
  // pop in with an elastic overshoot (cartoon)
  const appear = (obj, tl, start = 0, dur = 0.35) => {
    const k = clamp((tl - start) / dur);
    const e = k === 0 ? 0 : k === 1 ? 1 : Math.pow(2, -10 * k) * Math.sin((k * 10 - .75) * (2 * Math.PI) / 3) + 1;
    obj.scale.setScalar(Math.max(1e-4, e)); obj.visible = k > 0; return k;
  };

  return {
    name: 'stickman',
    palette: { ...PAL, bg: PAL.skyLow, focus: PAL.yellow, light: PAL.yellow, shadow: PAL.navy, base: [PAL.red, PAL.blue, PAL.green, PAL.purple, PAL.cream, PAL.wood] },
    mat, mesh, outline: m => inkOutline(m, { material: inkMat }), backdrop, lights, ground, person, hands, appear,
    shadow: contactShadow, poses: Object.keys(POSES), drawStick,
  };
}
