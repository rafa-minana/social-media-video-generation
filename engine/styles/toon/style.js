// "Toon": flat cartoon people with thick black ink outlines acting in lit 3D sets, under a painted sky with a
// lighting mood (day, golden, sunset, night, storm, interior, dark). Characters keep their flat colours whatever the
// light does; sets are softly lit and cast real shadows. Ported from ricks-clips (MIT, see ../LICENSE-claude-animation-skills).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import * as C from './characters.js';
import * as Wd from './world.js';
import { viewmodel } from '../common.js';

export const meta = { name: 'toon', fov: 60, antialias: false };

const hex = c => '#' + new THREE.Color(c).getHexString();

export function setup({ scene, camera, renderer }) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const PAL = {
    ink: C.INK, white: 0xfbfaf6, blue: 0x3b6fb6, red: 0xd2483c, yellow: 0xf2c14e, green: 0x5c9a4a,
    wood: 0xa8693a, stone: 0x8a8f99, cream: 0xf2e6c9, plum: 0x6b3f6b,
  };

  // ---------- mood: sky + sun + fill + fog + image light, switchable per shot ----------
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envs = new Map();
  const envFor = (name, m) => {
    if (!envs.has(name)) {
      const s = new THREE.Scene();
      const sk = new THREE.Mesh(new THREE.SphereGeometry(20, 48, 24), Wd.skyMaterial(m)); sk.material.toneMapped = true; s.add(sk);
      envs.set(name, pmrem.fromScene(s, 0.03).texture);
    }
    return envs.get(name);
  };
  let sky = null, sun = null, hemi = null, moodName = null, baseMood = 'day', shadowTarget = [0, 0, 0];
  function applyMood(name) {
    if (name === moodName || !Wd.MOODS[name]) return;
    moodName = name;
    const m = Wd.MOODS[name];
    if (sky) {
      const u = sky.material.uniforms, c = v => new THREE.Color(v);
      u.top.value = c(m.top); u.mid.value = c(m.mid); u.horizon.value = c(m.horizon); u.groundC.value = c(m.ground);
      u.sunCol.value = c(m.sun[0]); u.cloudCol.value = c(m.cloudCol ?? 0xffffff); u.sunDir.value.set(...m.sunDir);
      u.clouds.value = m.clouds || 0; u.stars.value = m.stars || 0; u.moon.value = m.moon || 0; u.glow.value = m.glow ?? 0.5;
    }
    if (sun) {
      sun.color.set(m.sun[0]); sun.intensity = m.sun[1];
      sun.position.set(shadowTarget[0] + m.sunDir[0], shadowTarget[1] + m.sunDir[1], shadowTarget[2] + m.sunDir[2]);
    }
    if (hemi) { hemi.color.set(m.hemi[0]); hemi.groundColor.set(m.hemi[1]); hemi.intensity = m.hemi[2]; }
    scene.fog = m.fog ? new THREE.Fog(m.fog[0], m.fog[1], m.fog[2]) : null;
    scene.environment = envFor(name, m);
    scene.environmentIntensity = 0.6;
    renderer.toneMappingExposure = m.exposure ?? 1;
  }
  function backdrop({ mood = 'day' } = {}) {
    sky = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 24), Wd.skyMaterial(Wd.MOODS[mood]));
    sky.frustumCulled = false; sky.renderOrder = -10;
    scene.add(sky);
    baseMood = mood; moodName = null; applyMood(mood);
    return sky;
  }
  // shadowSize: half-width in metres of the area that gets sun shadows, around target
  function lights({ mood = baseMood, shadowSize = 8, target = [0, 0, 0] } = {}) {
    shadowTarget = target;
    hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1); scene.add(hemi);
    sun = new THREE.DirectionalLight(0xffffff, 1);
    sun.target.position.set(...target);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    const c = sun.shadow.camera; c.left = c.bottom = -shadowSize; c.right = c.top = shadowSize; c.near = 0.1; c.far = 60;
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
    scene.add(sun, sun.target);
    baseMood = mood; moodName = null; applyMood(mood);
    return { sun, hemi };
  }

  // ---------- materials: toon for characters and props, softly lit standard for sets ----------
  const mat = (color, opts = {}) => opts.set ? Wd.std(color, opts) : C.toon(color, opts);
  // mesh(geo, color, { w: ink width (0 = none), set: true for lit set pieces })
  function mesh(geo, color = PAL.white, { w = 0.012, set = false, ...opts } = {}) {
    if (set) { const m = new THREE.Mesh(geo, Wd.std(color, opts)); m.castShadow = m.receiveShadow = true; if (w) C.outline(m, w); return m; }
    return C.tmesh(geo, color, { w, opts: Object.keys(opts).length ? opts : undefined });
  }
  function ground({ size = 120, color = 0x7da35a, texture = null } = {}) {
    const m = Wd.floor(size, size, Wd.std(color, texture ? { map: Wd.tex(texture, size / 4, size / 4) } : {}));
    return m;
  }

  // ---------- people: person({ color, pose, face, seed, ...outfit }) -> Group with .update(t) ----------
  function person({ color = PAL.blue, pose = 'stand', face = {}, seed = 0, talking = false, ...outfit } = {}) {
    const h = C.makeToon({ ...outfit, color: typeof color === 'number' ? hex(color) : color });
    h.pose(C.POSES[pose] ?? C.POSES.stand);
    h.root.userData.toon = h; h.root.userData.entity ??= 'person';   // for the contact checker
    // idle life: blink and (optionally) talk, both pure in t
    h.root.update = t => {
      h.setFace({ ...face, eyes: C.blink(t, seed) ? 'closed' : (face.eyes ?? 'open'), open: talking ? C.talk(t, 1, seed) : (face.open ?? 0) });
    };
    return h.root;
  }
  // first person: an ink stick forearm and a white mitten with an outline, like the cast's hands
  function hands({ sleeve = PAL.blue } = {}) {
    const g = viewmodel(camera, scene);
    const hand = new THREE.Group(); g.add(hand);
    const sl = C.tmesh(new THREE.CylinderGeometry(0.05, 0.06, 0.22, 16), sleeve, { w: 0.006, shadow: false });
    sl.rotation.x = Math.PI / 2; sl.position.z = 0.16; hand.add(sl);
    const mitt = C.tmesh(new THREE.SphereGeometry(0.06, 20, 14), PAL.white, { w: 0.006, shadow: false });
    mitt.scale.set(1, 0.7, 1.25); hand.add(mitt);
    const thumb = C.tmesh(new THREE.SphereGeometry(0.025, 12, 8), PAL.white, { w: 0.004, shadow: false });
    thumb.position.set(-0.055, 0.01, 0.01); hand.add(thumb);
    hand.position.set(0.15, -0.2, -0.55); hand.rotation.set(0.35, -0.35, 0.15);
    return hand;
  }
  const appear = (obj, tl, start = 0, dur = 0.35) => {
    const k = Math.min(1, Math.max(0, (tl - start) / dur));
    const s = Math.max(1e-4, 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2);
    obj.scale.setScalar(s); obj.visible = k > 0; return k;
  };

  // ---------- post: a gentle grade (contrast, saturation, warm/cool tint, vignette). No bloom, no bokeh. ----------
  const [W, H] = [renderer.domElement.width, renderer.domElement.height];
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType }));
  composer.setPixelRatio(1); composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uVig: { value: 0.28 }, uSat: { value: 1.1 }, uCon: { value: 1.05 }, uTint: { value: new THREE.Vector3(1, 1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uVig, uSat, uCon; uniform vec3 uTint; varying vec2 vUv;
      void main(){ vec4 c = texture2D(tDiffuse, vUv);
        float l = dot(c.rgb, vec3(.299, .587, .114));
        c.rgb = mix(vec3(l), c.rgb, uSat); c.rgb = (c.rgb - .5) * uCon + .5; c.rgb *= uTint;
        vec2 q = vUv - .5; q.x *= .5625; c.rgb *= 1. - uVig * smoothstep(.2, .62, length(q));
        gl_FragColor = vec4(clamp(c.rgb, 0., 1.), 1.); }`,
  });
  composer.addPass(grade);

  return {
    name: 'toon',
    palette: { ...PAL, bg: 0x6aa9f0, focus: PAL.red, light: PAL.yellow, shadow: PAL.plum, base: [PAL.cream, PAL.blue, PAL.yellow, PAL.wood, PAL.green, PAL.stone] },
    mat, mesh, outline: (m, o = {}) => C.outline(m, o.width ?? o.w ?? 0.012), backdrop, lights, ground, person, hands, appear,
    // extras: the cast, poses, sets, weather and textures of the style
    mood: applyMood, moods: Object.keys(Wd.MOODS), characters: C, world: Wd,
    cat: o => C.makeCat(o), rat: o => C.makeRat(o), poses: C.POSES, mixPose: C.mixPose, walkPose: C.walkPose, talk: C.talk, blink: C.blink,
    grade: grade.uniforms,
    // shot.mood (in shots.json) switches the lighting mood at that shot; shot.charLight [lo, hi] relights the cast
    frame(t, shot) {
      applyMood(shot?.mood ?? baseMood); // every frame, so a render that starts mid-video gets the same light
      C.CHAR.lo.value = shot?.charLight?.[0] ?? 0.72; C.CHAR.hi.value = shot?.charLight?.[1] ?? 1.0;
      if (sky) { sky.position.copy(camera.position); sky.material.uniforms.time.value = t; }
    },
    render() { composer.render(); },
  };
}
