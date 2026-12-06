// Shared building blocks for engine/styles/*/style.js. Everything here is a pure function of its inputs:
// no clocks, no Math.random. Styles import 'three' directly (same module the engine uses, via the importmap).
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
export { rng } from '/engine/kit.js';
import { rng } from '/engine/kit.js';

// ---------- math and easing ----------
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const easeOut = x => 1 - (1 - clamp(x)) ** 3;
export const easeInOut = x => (x = clamp(x), x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
export const backOut = x => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
// time held in steps: steps(t, 15) = "on twos" at 30 fps, the stop-motion feel
export const steps = (t, fps) => Math.floor(t * fps + 1e-6) / fps;

// ---------- appearing ----------
// pop in with a bounce and a little squash & stretch; fps = step the motion (0 = smooth)
export function pop(obj, tLocal, start = 0, dur = 0.3, { fps = 0, squash = 0.15 } = {}) {
  const tt = fps ? steps(tLocal, fps) : tLocal;
  const k = clamp((tt - start) / dur);
  const s = Math.max(1e-4, backOut(k));
  obj.scale.set(s * (1 + squash * (1 - k)), s * (1 - squash * (1 - k)), s);
  obj.visible = k > 0;
  return k;
}

// ---------- ink outlines (inverted hull) ----------
// Hulls use welded, smoothed normals so hard-edged boxes get a closed outline instead of split faces.
const hullCache = new WeakMap();
export function hullGeometry(g) {
  if (hullCache.has(g)) return hullCache.get(g);
  const h = g.clone();
  for (const k of Object.keys(h.attributes)) if (k !== 'position') h.deleteAttribute(k);
  const m = mergeVertices(h, 1e-4);
  m.computeVertexNormals();
  hullCache.set(g, m);
  return m;
}
// width in world units; screen: keep it roughly constant on screen (thicker far away, clamped);
// boil: a shared { value } uniform, the width wobbles with it (set it from t, e.g. steps(t, 12))
export function outlineMaterial({ color = 0x14100e, width = 0.012, screen = false, boil = null } = {}) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { color: { value: new THREE.Color(color) }, width: { value: width }, boil: boil ?? { value: 0 } },
    // screen: offset in view space, scaled with distance; otherwise in the mesh's local space (scales with it)
    vertexShader: `uniform float width, boil;
      void main(){
        float w = width * (1. + .18 * sin(boil * 7.1 + position.x * 11. + position.y * 7.));
        ${screen
          ? 'vec4 mv = modelViewMatrix * vec4(position, 1.); mv.xyz += normalize(normalMatrix * normal) * w * clamp(-mv.z * .45, .6, 3.);'
          : 'vec4 mv = modelViewMatrix * vec4(position + normal * w, 1.);'}
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: 'uniform vec3 color; void main(){ gl_FragColor = vec4(color, 1.); }',
  });
}
// adds an outline hull as a child of mesh; returns mesh. offset = [x,y,z] makes a misregistered copy (riso)
export function outline(mesh, opts = {}) {
  const g = hullGeometry(mesh.geometry);
  const o = new THREE.Mesh(g, opts.material ?? outlineMaterial(opts));
  o.castShadow = o.receiveShadow = false;
  o.userData.isOutline = true;
  if (opts.offset) o.position.set(...opts.offset);
  mesh.add(o);
  return mesh;
}

// ---------- shadows without shadow maps ----------
export function contactShadow({ r = 0.5, color = 0x000000, opacity = 0.25, squash = 0.55 } = {}) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.scale.y = squash;
  m.position.y = 0.005;
  m.renderOrder = 1;
  return m;
}

// ---------- textures drawn in code ----------
const texCache = new Map();
// draw(g, w, h) on a 2D canvas; pixel = nearest filtering and no mipmaps (lowpoly, voxel)
export function canvasTexture(w, h, draw, { pixel = false, repeat = true, key = null } = {}) {
  if (key && texCache.has(key)) return texCache.get(key);
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = !pixel;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  if (pixel) { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; }
  else t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (key) texCache.set(key, t);
  return t;
}
// pixel-art painting helpers bound to a seeded rng: px(x,y,color,w,h), noise(x0,y0,w,h,base,jitter), col(hex, k)
export function pixelPainter(seed = 1) {
  const rnd = rng(seed);
  const col = (hex, k = 1) => {
    const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255;
    const c = v => clamp(Math.round(v * k), 0, 255);
    return `rgb(${c(r)},${c(g)},${c(b)})`;
  };
  return {
    rnd, col,
    px: (g, x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); },
    noise(g, x0, y0, w, h, base, j) {
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
        g.fillStyle = col(base, 1 + (rnd() * 2 - 1) * j); g.fillRect(x, y, 1, 1);
      }
    },
  };
}

// ---------- full-frame overlays ----------
// paper/film grain on a quad glued to the screen; set .material.uniforms.seed.value = steps(t, fps) per frame
export function grainOverlay({ color = 0x22203a, amount = 0.09, cells = [540, 960] } = {}) {
  const c = new THREE.Color(color);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { seed: { value: 0 } },
    vertexShader: 'varying vec2 uv0; void main(){ uv0 = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform float seed; varying vec2 uv0;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + seed * 17.13) * 43758.5453); }
      void main(){ float n = h(floor(uv0 * vec2(${cells[0].toFixed(1)}, ${cells[1].toFixed(1)})));
        gl_FragColor = vec4(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)}, n * ${amount.toFixed(4)}); }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 999;
  return m;
}

// vertical gradient dome; colours are hex, stops are heights (-1..1) of the view direction
export function gradientDome({ top, mid, low, ground = null, r = 50000 } = {}) {
  const C = v => new THREE.Color(v);
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: C(top) }, mid: { value: C(mid) }, low: { value: C(low) }, ground: { value: C(ground ?? low) } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 top, mid, low, ground; varying vec3 vDir;
      void main(){ float y = normalize(vDir).y;
        vec3 c = y > 0. ? mix(mix(low, mid, smoothstep(0., .15, y)), top, smoothstep(.12, .7, y)) : mix(low, ground, smoothstep(0., -.08, y));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = -10;
  return m;
}

// camera-attached group for first-person hands: add it to the camera and the camera to the scene
export function viewmodel(camera, scene) {
  const g = new THREE.Group();
  camera.add(g);
  if (!camera.parent) scene.add(camera);
  return g;
}
