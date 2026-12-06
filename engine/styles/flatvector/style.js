// "Flat vector": a flat-vector explainer look, inspired by the kurzgesagt skill of claude-animation-skills (MIT).
// Deep navy-purple space with twinkling stars, shapes in flat fills with one hard-edged shadow side (no gradients
// on objects), planets lit from one side with a dark crescent and a soft halo, bright rounded label tags.
// Generic on purpose: no characters or artwork from any channel.
import * as THREE from 'three';
import { rng, canvasTexture, gradientDome, viewmodel } from '../common.js';

export const meta = {
  name: 'flatvector', fov: 55, captionSize: 68,
  fonts: { FlatPoppins: { url: 'fonts/poppins-600.woff2', weight: 600 } },
  css: `#caption { font-family: 'FlatPoppins', sans-serif; font-weight: 600; -webkit-text-stroke: 0; text-shadow: 0 4px 18px rgba(12,8,48,.85); }
    #caption .em { color: #ffc94a; }
    #title span { font-family: 'FlatPoppins', sans-serif; font-weight: 600; background: #ffc94a; color: #1c1653; border-radius: 999px; }
    #counter .value { font-family: 'FlatPoppins', sans-serif; -webkit-text-stroke: 0; text-shadow: 0 4px 18px rgba(12,8,48,.85); }`,
};

const LIGHT = new THREE.Vector3(-0.55, 0.65, 0.5).normalize();

export function setup({ scene, camera }) {
  const PAL = {
    spaceTop: 0x0c0830, space: 0x140c3f, haze: 0x3a1f86, ground: 0x26103f, ink: 0x0d0930,
    blue: 0x3aa0ff, teal: 0x2fc6c9, green: 0x3fd28f, violet: 0x8d7dff, orange: 0xf08a4b, sand: 0xe9b44c,
    red: 0xc4433b, cream: 0xf3dca7, yellow: 0xffc94a, white: 0xf4f1ff,
  };

  // flat fill with a hard terminator: lit side = colour, shadow side = colour pushed toward the night purple
  const cache = new Map();
  function mat(color, { shadow = 0.55, outline = false } = {}) {
    const key = color + ':' + shadow;
    if (cache.has(key)) return cache.get(key);
    const c = new THREE.Color(color), s = c.clone().multiplyScalar(shadow).lerp(new THREE.Color(PAL.haze), 0.25);
    const m = new THREE.ShaderMaterial({
      uniforms: { lit: { value: c }, dark: { value: s }, L: { value: LIGHT } },
      vertexShader: 'varying vec3 vN; void main(){ vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 lit, dark, L; varying vec3 vN;
        void main(){ float k = step(0.0, dot(normalize(vN), L)); gl_FragColor = vec4(mix(dark, lit, k), 1.);
        #include <colorspace_fragment>
        }`,
    });
    cache.set(key, m);
    return m;
  }
  const mesh = (geo, color = PAL.blue, opts = {}) => new THREE.Mesh(geo, mat(color, opts));

  // soft round glow (halo) as a camera-facing sprite
  const glowTex = canvasTexture(128, 128, g => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(.45, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }, { repeat: false, key: 'fv-glow' });
  function halo(color, size) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.scale.setScalar(size);
    return s;
  }
  // planet({ color, r, ring }): flat disc-like sphere with a dark crescent on the side away from the light and a halo
  function planet({ color = PAL.blue, r = 1, ring = false, glow = 2.6 } = {}) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 64, 32), mat(color, { shadow: 0.42 })));
    const h = halo(color, r * glow); h.renderOrder = -1; g.add(h);
    if (ring) {
      const rg = new THREE.Mesh(new THREE.RingGeometry(r * 1.35, r * 1.9, 96), new THREE.MeshBasicMaterial({ color: PAL.cream, side: THREE.DoubleSide, transparent: true, opacity: .85 }));
      rg.rotation.x = -1.2; g.add(rg);
    }
    return g;
  }
  // label('JUPITER'): a rounded pill tag that always faces the camera
  function label(text, { color = PAL.yellow, ink = '#1c1653', height = 0.5 } = {}) {
    const fs = 64, pad = 34, cv = document.createElement('canvas').getContext('2d');
    cv.font = `600 ${fs}px FlatPoppins`;
    const w = Math.ceil(cv.measureText(text).width) + pad * 2, h = fs + 40;
    const tex = canvasTexture(w, h, g => {
      g.fillStyle = '#' + new THREE.Color(color).getHexString();
      g.beginPath(); g.roundRect(0, 0, w, h, h / 2); g.fill();
      g.fillStyle = ink; g.font = `600 ${fs}px FlatPoppins`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, w / 2, h / 2 + 4);
    }, { repeat: false });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    s.scale.set(height * w / h, height, 1);
    s.renderOrder = 10;
    return s;
  }

  // twinkling stars: points on a big shell, brightness from a per-star phase and t
  let stars = null;
  function backdrop({ starCount = 1400, haze = true } = {}) {
    scene.background = new THREE.Color(PAL.space);
    scene.add(gradientDome({ top: PAL.spaceTop, mid: PAL.space, low: haze ? PAL.haze : PAL.space, ground: PAL.ground }));
    const r = rng(11), pos = [], ph = [];
    for (let i = 0; i < starCount; i++) {
      const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      const y = Math.abs(u) * 0.9 + 0.05; // upper sky
      pos.push(Math.cos(a) * s * 400, y * 400, Math.sin(a) * s * 400); ph.push(r() * 40, 0.6 + r() * 1.8);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('ph', new THREE.Float32BufferAttribute(ph, 2));
    stars = new THREE.Points(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { time: { value: 0 } },
      vertexShader: `attribute vec2 ph; uniform float time; varying float vA;
        void main(){ vA = 0.55 + 0.45 * sin(time * 2.2 + ph.x); gl_PointSize = 2.0 + 2.5 * ph.y * vA;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
        gl_FragColor = vec4(vec3(1., .97, .9), vA * smoothstep(.5, .1, d)); }`,
    }));
    stars.frustumCulled = false;
    scene.add(stars);
    return stars;
  }
  const lights = () => new THREE.Group(); // flat fills ignore lights; the light direction is LIGHT
  function ground({ size = 400, color = PAL.ground } = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ color }));
    m.rotation.x = -Math.PI / 2;
    return m;
  }
  // a generic flat figure: capsule body, round head
  function person({ color = PAL.teal } = {}) {
    const p = new THREE.Group();
    const body = mesh(new THREE.CapsuleGeometry(0.26, 0.6, 8, 24), color); body.position.y = 0.75; p.add(body);
    const head = mesh(new THREE.SphereGeometry(0.22, 32, 16), PAL.cream); head.position.y = 1.5; p.add(head);
    return p;
  }
  function hands({ color = PAL.teal } = {}) {
    const g = viewmodel(camera, scene);
    const hand = new THREE.Group(); g.add(hand);
    const arm = mesh(new THREE.CapsuleGeometry(0.05, 0.3, 6, 16), color); arm.rotation.x = Math.PI / 2; arm.position.z = 0.12; hand.add(arm);
    const fist = mesh(new THREE.SphereGeometry(0.07, 24, 16), PAL.cream); fist.position.z = -0.08; hand.add(fist);
    hand.position.set(0.17, -0.22, -0.62); hand.rotation.set(0.3, -0.3, 0); hand.scale.setScalar(0.75);
    return hand;
  }
  // smooth, springy entrance (vector animation, not stop-motion)
  const appear = (obj, tl, start = 0, dur = 0.45) => {
    const k = Math.min(1, Math.max(0, (tl - start) / dur)), c1 = 1.9, c3 = c1 + 1;
    obj.scale.setScalar(Math.max(1e-4, 1 + c3 * (k - 1) ** 3 + c1 * (k - 1) ** 2)); obj.visible = k > 0; return k;
  };

  return {
    name: 'flatvector',
    palette: { ...PAL, bg: PAL.space, focus: PAL.orange, light: PAL.yellow, shadow: PAL.haze, base: [PAL.blue, PAL.teal, PAL.violet, PAL.sand, PAL.green, PAL.cream] },
    mat, mesh, outline: m => m, backdrop, lights, ground, person, hands, appear,
    planet, label, halo, light: LIGHT,
    frame(t) { if (stars) stars.material.uniforms.time.value = t; },
  };
}
