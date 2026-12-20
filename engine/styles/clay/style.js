// "Clay": plastilina en stop-motion. Reutiliza todo el kit de toon (personas, poses, animales, decorados, ambientes de
// luz), así que cualquier scene.js escrito para toon funciona tal cual con --style clay. Lo que cambia es el aspecto:
//   - todo es plastilina: material mate con brillo suave de cera (sheen) y huellas de dedos y abolladuras (bumpMap);
//   - sin contorno de tinta; las extremidades de palo pasan a ser churros de plastilina oscura, más gruesos;
//   - stop-motion: la animación avanza a 12 imágenes por segundo (meta.stepFps) y cada imagen tiene un leve
//     parpadeo de exposición, como las fotos sucesivas de una animación real;
//   - miniatura: desenfoque suave arriba y abajo (tilt-shift), color cálido y algo menos de contraste.
// Las caras siguen dibujadas (como ojos y boca pintados sobre la plastilina).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { setup as toonSetup } from '../toon/style.js';
import * as C from '../toon/characters.js';
import { rng } from '../common.js';

// Rótulos de plastilina: sin cajas ni contornos negros. Letra redonda (Nunito, licencia OFL) en crema con relieve de
// plastilina (sombras apiladas), título grande durante el gancho que se encoge a los titleHold s.
const EX = (c1, c2, c3, k = 1) => `0 calc(${3 * k}px * (1 - .45 * var(--tk, 0))) 0 ${c1}, 0 calc(${6 * k}px * (1 - .45 * var(--tk, 0))) 0 ${c2}, 0 calc(${9 * k}px * (1 - .45 * var(--tk, 0))) 0 ${c3}, 0 calc(${16 * k}px * (1 - .45 * var(--tk, 0))) ${22 * k}px rgba(60, 30, 10, .45), 0 0 ${20 * k}px rgba(60, 30, 10, .3)`;
export const meta = {
  name: 'clay', fov: 60, antialias: false, stepFps: 12, titleKicker: true, titleHold: 2.6, captionSize: 76,
  fonts: { ClayNunito: { url: 'fonts/Nunito-Bold.ttf', weight: 700 } },
  css: `
  #title { top: calc(150px - 34px * var(--tk, 0)); font-family: 'ClayNunito', sans-serif; font-weight: 700; line-height: 1; }
  #title > span { background: none; padding: 0; color: #fff4e0; }
  #title b { display: block; font-weight: 700; -webkit-text-stroke: 1.5px currentColor; }
  #title .k { color: #ff6440; font-size: calc(46px - 18px * var(--tk, 0)); letter-spacing: .14em; text-transform: uppercase;
              margin-bottom: calc(10px - 6px * var(--tk, 0)); text-shadow: ${EX('#e0563a', '#c4442c', '#a3351f', .6)}; }
  #title .m { font-size: calc(80px - 40px * var(--tk, 0)); line-height: 1.08; text-shadow: ${EX('#e8b98a', '#cf9861', '#ad7745')}; }
  #counter .label { font-family: 'ClayNunito', sans-serif; font-weight: 700; color: #fff4e0; letter-spacing: 8px; text-shadow: 0 3px 10px rgba(60,30,10,.6); }
  #counter .value { font-family: 'ClayNunito', sans-serif; font-weight: 700; color: #fff4e0; -webkit-text-stroke: 2px #fff4e0;
                    text-shadow: ${EX('#e8b98a', '#cf9861', '#ad7745', 1.3)}; }
  #caption { font-family: 'ClayNunito', sans-serif; font-weight: 700; color: #fffaf0; line-height: 1.1;
             -webkit-text-stroke: 7px #3a2416; paint-order: stroke fill; text-shadow: 0 8px 18px rgba(30, 15, 5, .45); }
  #caption .em { color: #ffcf3f; }`,
};

// textura de relieve: huellas de dedos (arcos concéntricos), abolladuras y alguna marca de herramienta
function clayBump() {
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), r = rng(23);
  g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) {                                   // abolladuras suaves
    const x = r() * S, y = r() * S, rad = 6 + r() * 26, v = 100 + r() * 60;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${v},${v},${v},0.55)`); gr.addColorStop(1, 'rgba(128,128,128,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
  }
  g.lineWidth = 1.2;
  for (let f = 0; f < 14; f++) {                                    // huellas: arcos concéntricos
    const x = r() * S, y = r() * S, a0 = r() * Math.PI * 2, n = 6 + Math.floor(r() * 6);
    for (let k = 0; k < n; k++) { g.strokeStyle = `rgba(${k % 2 ? 150 : 105},${k % 2 ? 150 : 105},${k % 2 ? 150 : 105},0.35)`;
      g.beginPath(); g.ellipse(x, y, 4 + k * 3.2, 3 + k * 2.4, a0, 0.2, Math.PI * 1.5); g.stroke(); }
  }
  for (let i = 0; i < 30; i++) {                                    // marcas de espátula
    const x = r() * S, y = r() * S, l = 20 + r() * 50, a = r() * Math.PI;
    g.strokeStyle = 'rgba(95,95,95,0.3)'; g.lineWidth = 2 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.repeat.set(3, 3);
  return t;
}

export function setup(ctx) {
  const { scene, camera, renderer } = ctx;
  const kit = toonSetup(ctx);
  const bump = clayBump();
  const cache = new Map();
  function clay(src) {
    const key = [src.color?.getHex(), src.map?.uuid, src.side, src.transparent, src.opacity, src.vertexColors].join('|');
    if (cache.has(key)) return cache.get(key);
    const m = new THREE.MeshPhysicalMaterial({
      color: src.color ?? new THREE.Color(0xffffff), map: src.map ?? null, side: src.side, transparent: src.transparent, opacity: src.opacity,
      vertexColors: src.vertexColors, roughness: 0.62, metalness: 0, sheen: 0.22, sheenRoughness: 0.6, sheenColor: (src.color ?? new THREE.Color(1, 1, 1)).clone().lerp(new THREE.Color(0xffffff), 0.35),
      bumpMap: bump, bumpScale: 4,
    });
    cache.set(key, m); return m;
  }
  const dark = clay({ color: new THREE.Color(0x2b2422) });

  // convierte la escena a plastilina una vez, después de build() (al primer fotograma: igual en cualquier render)
  let converted = false;
  function convert() {
    converted = true;
    scene.traverse(o => {
      if (!o.isMesh) return;
      if (o.userData.isOutline) { o.visible = false; o.userData.clayHidden = true; return; }
      const m = o.material;
      if (!m || Array.isArray(m)) return;
      if (m === C.inkMat) {                                         // extremidades de palo → churros de plastilina
        o.material = dark; o.castShadow = true;
        if (o.geometry.type === 'CylinderGeometry') o.scale.set(2.6, 1, 2.6); else o.scale.multiplyScalar(2.0);
        return;
      }
      if (m.alphaTest > 0 && m.transparent) return;                 // las caras dibujadas se quedan como están
      if (o.isInstancedMesh && m.vertexColors) return;              // hierba y trigal: ya tienen su color por brizna
      if (m.isMeshToonMaterial || m.isMeshStandardMaterial) o.material = clay(m);
    });
    // la luz de una mesa de animación: sombras más suaves
    scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) { o.shadow.radius = 7; o.shadow.blurSamples = 16; } });
  }

  // ---------- post: miniatura (tilt-shift; tilt.uFull 0..1 desenfoca también el centro, para planos de "no ves") + color cálido + parpadeo de exposición por imagen ----------
  const [W, H] = [renderer.domElement.width, renderer.domElement.height];
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType }));
  composer.setPixelRatio(1); composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new OutputPass());
  const tilt = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uPx: { value: new THREE.Vector2(1 / W, 1 / H) }, uAmt: { value: 7.0 }, uFull: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uPx; uniform float uAmt; uniform float uFull; varying vec2 vUv;
      void main(){ float d = max(smoothstep(.16, .48, abs(vUv.y - .52)), uFull); vec4 c = vec4(0.); float tw = 0.;
        for (int i = -3; i <= 3; i++) for (int j = -3; j <= 3; j++) { float w = exp(-float(i*i + j*j) / 6.);
          c += texture2D(tDiffuse, vUv + vec2(float(i), float(j)) * uPx * uAmt * d) * w; tw += w; }
        gl_FragColor = c / tw; }`,
  });
  composer.addPass(tilt);
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uVig: { value: 0.32 }, uSat: { value: 1.05 }, uCon: { value: 0.96 }, uTint: { value: new THREE.Vector3(1.04, 1.0, 0.93) }, uExp: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uVig, uSat, uCon, uExp; uniform vec3 uTint; varying vec2 vUv;
      void main(){ vec4 c = texture2D(tDiffuse, vUv); c.rgb *= uExp;
        float l = dot(c.rgb, vec3(.299, .587, .114));
        c.rgb = mix(vec3(l), c.rgb, uSat); c.rgb = (c.rgb - .5) * uCon + .5; c.rgb *= uTint;
        vec2 q = vUv - .5; q.x *= .5625; c.rgb *= 1. - uVig * smoothstep(.2, .62, length(q));
        gl_FragColor = vec4(clamp(c.rgb, 0., 1.), 1.); }`,
  });
  composer.addPass(grade);

  return {
    ...kit,
    name: 'clay',
    grade: grade.uniforms, tilt: tilt.uniforms,
    frame(t, shot) {
      kit.frame(t, shot);
      if (!converted) convert();
      const step = Math.floor(t * meta.stepFps + 1e-6);                // cada "foto" del stop-motion tiene su exposición
      const h = Math.sin(step * 12.9898) * 43758.5453; grade.uniforms.uExp.value = 1 + 0.018 * ((h - Math.floor(h)) - 0.5);
    },
    render() { composer.render(); },
  };
}
