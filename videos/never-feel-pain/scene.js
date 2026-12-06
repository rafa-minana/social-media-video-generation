// World for "What if you could never feel pain?" — build() once, update(t) per frame (pure in t).
// Places (script.json camera coords): bedroom around x=-100, kitchen around x=-130, street along -z from the origin.
// Story beats are found by caption id, so re-timing the narration keeps the world in sync.
import { rng, sky } from '/engine/kit.js';

const SKIN = 0xd9a07c;
const clamp01 = x => Math.min(1, Math.max(0, x));
const smooth = (a, b, t) => { const x = clamp01((t - a) / (b - a)); return x * x * (3 - 2 * x); };

function makeHand(THREE, mat) {
  const hand = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.025, 0.1), mat);
  hand.add(palm);
  [-0.03, -0.01, 0.01, 0.03].forEach((x, i) => {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, [0.06, 0.07, 0.068, 0.055][i], 4, 8), mat);
    f.rotation.x = Math.PI / 2; f.position.set(x, 0, -0.09 + (i === 0 || i === 3 ? 0.006 : 0));
    hand.add(f);
  });
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.05, 4, 8), mat);
  thumb.rotation.set(Math.PI / 2, 0, 0.9); thumb.position.set(0.055, -0.005, -0.02);
  hand.add(thumb);
  const wrist = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.2, 4, 8), mat);
  wrist.rotation.x = Math.PI / 2; wrist.position.z = 0.16;
  hand.add(wrist);
  return hand;
}

function room(THREE, x, w, h, d, color) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, side: THREE.BackSide, roughness: 0.9 }));
  m.position.set(x, h / 2, 0);
  return m;
}

function xrayTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#04101c'; g.fillRect(0, 0, 512, 1024);
  g.shadowColor = '#9fd4ff'; g.shadowBlur = 30; g.fillStyle = '#cfe9ff';
  const bone = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  bone(170, 40, 110, 660, 50);  // tibia
  bone(320, 80, 50, 600, 25);   // fibula
  bone(150, 690, 210, 110, 50); // talus
  bone(120, 780, 330, 120, 55); // heel + foot
  g.shadowBlur = 0; g.strokeStyle = '#04101c'; g.lineWidth = 10; // the fracture
  g.beginPath(); g.moveTo(160, 520); g.lineTo(205, 545); g.lineTo(230, 525); g.lineTo(262, 560); g.lineTo(290, 548); g.stroke();
  g.fillStyle = '#ff4d4d'; g.font = 'bold 54px Helvetica Neue, Arial'; g.textAlign = 'center';
  g.fillText('FRACTURE', 256, 980);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function build({ THREE, scene, camera, script }) {
  const rand = rng(7);
  const T = Object.fromEntries(script.captions.filter(c => c.id).map(c => [c.id, c.start]));
  const endOf = id => script.captions.find(c => c.id === id).end;
  scene.add(camera); // camera children (hands, x-ray) only render if the camera is in the scene
  scene.fog = new THREE.Fog(0x000000, 60, 600);

  // ---------- lights shared by every place
  const hemi = new THREE.HemisphereLight(0xffffff, 0x303030, 1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(30, 60, 40);
  scene.add(sun);

  // ---------- bedroom (dawn)
  scene.add(room(THREE, -100, 4, 2.8, 4, 0xb8a894));
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 2.1), new THREE.MeshStandardMaterial({ color: 0xe8e4dc }));
  bed.position.set(-101.1, 0.25, 0.3); scene.add(bed);
  const window_ = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.1), new THREE.MeshBasicMaterial({ color: 0xffb36b }));
  window_.position.set(-100, 1.7, -1.99); scene.add(window_);
  const dawn = new THREE.PointLight(0xffb070, 6, 8, 1.5);
  dawn.position.set(-100, 1.8, -1.5); scene.add(dawn);

  // ---------- kitchen
  scene.add(room(THREE, -130, 5, 2.8, 5, 0xdfe3e6));
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3, 0.9, 0.7), new THREE.MeshStandardMaterial({ color: 0x6b4f3a }));
  counter.position.set(-130, 0.45, -1.2); scene.add(counter);
  const stove = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.02, 0.6), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.3 }));
  stove.position.set(-130, 0.91, -1.2); scene.add(stove);
  const burner = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 8, 32), new THREE.MeshBasicMaterial({ color: 0xff3a10 }));
  burner.rotation.x = Math.PI / 2; burner.position.set(-130, 0.925, -1.2); scene.add(burner);
  const metal = new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.8, roughness: 0.35 });
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.05, 32), metal);
  pan.position.set(-130, 0.955, -1.2); scene.add(pan);
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0xff4a10, emissiveIntensity: 0.6, metalness: 0.6, roughness: 0.4 });
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.03), handleMat);
  handle.position.set(-129.74, 0.97, -1.2); scene.add(handle);
  const kitchenLamp = new THREE.PointLight(0xfff0dd, 8, 10, 1.5);
  kitchenLamp.position.set(-130, 2.5, -0.5); scene.add(kitchenLamp);

  const burnMat = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.7, emissive: 0xff2200, emissiveIntensity: 0 });
  const grabHand = makeHand(THREE, burnMat);
  scene.add(grabHand);
  const blister = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), new THREE.MeshStandardMaterial({ color: 0xfff4e0, roughness: 0.2 }));
  blister.position.set(-0.015, 0.014, -0.02); grabHand.add(blister);
  const smoke = Array.from({ length: 6 }, () => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xdddddd, transparent: true, depthWrite: false }));
    scene.add(p); return p;
  });

  // ---------- street: day → dusk → night
  const skyDome = sky(THREE);
  scene.add(skyDome);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ color: 0x3b4a33, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -200); scene.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(9, 1200), new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.9 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, -500); scene.add(road);
  const box = new THREE.BoxGeometry(1, 1, 1);
  for (let i = 0; i < 220; i++) {
    const side = rand() < 0.5 ? -1 : 1, z = 20 - rand() * 700;
    if (side > 0 && z < -68 && z > -90) continue; // keep the rooftop building clear
    const w = 6 + rand() * 10, h = 4 + rand() ** 2 * 30, d = 6 + rand() * 10;
    const m = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0.07 + rand() * 0.08, 0.2, 0.3 + rand() * 0.3), roughness: 0.85 }));
    m.scale.set(w, h, d); m.position.set(side * (9 + w / 2 + rand() * 120), h / 2, z); scene.add(m);
  }
  const tower = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: 0x8a7a6a, roughness: 0.85 }));
  tower.scale.set(6, 14, 14); tower.position.set(12, 7, -79); scene.add(tower);
  const ledge = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: 0x5a4d40 }));
  ledge.scale.set(6.4, 0.4, 14.4); ledge.position.set(12, 14.2, -79); scene.add(ledge);

  // bed of hot coals across the road
  const coals = [];
  for (let i = 0; i < 90; i++) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09 + rand() * 0.07), new THREE.MeshStandardMaterial({ color: 0x1a0d08, emissive: 0xff5a14, emissiveIntensity: 1 }));
    m.position.set(-0.9 + rand() * 1.8, 0.05, -69 - rand() * 5); m.rotation.set(rand() * 3, rand() * 3, 0);
    m.userData.phase = rand() * 6.28; scene.add(m); coals.push(m);
  }
  const coalLight = new THREE.PointLight(0xff6a20, 25, 14, 1.5);
  coalLight.position.set(0, 1, -71.5); scene.add(coalLight);

  // the alarm: red light that pulses over the street in the payoff
  const alarm = new THREE.PointLight(0xff1a1a, 0, 80, 1);
  alarm.position.set(0, 8, -70); scene.add(alarm);

  // ---------- camera-space overlays: hands and the x-ray card
  const skin = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.7 });
  const hands = [-1, 1].map(s => {
    const h = makeHand(THREE, skin);
    h.position.set(0.13 * s, -0.17, -0.5); h.rotation.set(0.45, 0, 0); h.scale.x = s;
    camera.add(h); return h;
  });
  const handLight = new THREE.PointLight(0xffffff, 0.8, 2, 1);
  camera.add(handLight);
  const xray = new THREE.Mesh(new THREE.PlaneGeometry(0.062, 0.124), new THREE.MeshBasicMaterial({ map: xrayTexture(THREE), transparent: true, depthTest: false }));
  xray.position.set(0, 0.037, -0.3); xray.renderOrder = 10; camera.add(xray); // sits between counter and caption

  const c3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const DAY = { top: [.25, .45, .8], mid: [.5, .68, .9], low: [.85, .88, .92], fog: 0x9fb4c8, sun: 2.4, hemi: 1.2 };
  const DUSK = { top: [.04, .06, .16], mid: [.16, .2, .36], low: [.85, .45, .3], fog: 0x3a3550, sun: 0.7, hemi: 0.7 };
  const NIGHT = { top: [.005, .005, .02], mid: [.02, .02, .05], low: [.12, .05, .06], fog: 0x08060a, sun: 0.05, hemi: 0.25 };

  return {
    update(t) {
      // places
      const inBedroom = t < T.pan, inKitchen = t >= T.pan && t < T.street, outside = t >= T.street;
      const outro = t >= T.outro;
      hands.forEach(h => { h.visible = inBedroom || outro; });
      grabHand.visible = inKitchen;
      handLight.intensity = inBedroom || outro ? 0.8 : 0;

      // bedroom: hands turn palms-up while the condition is introduced, and again for the outro
      const turn = inBedroom ? smooth(T.setup, T.setup + 2, t) : 1;
      hands.forEach((h, i) => { h.rotation.z = (i ? -1 : 1) * Math.PI * turn; h.position.y = -0.17 + 0.03 * turn; });

      // kitchen: the hand lands on the handle and stays; skin heats up, a blister appears, smoke rises
      const grab = smooth(T.grab + 0.2, T.grab + 0.9, t);
      grabHand.position.set(-129.68 - 0.04 * grab, 1.25 - 0.25 * grab, -0.95 - 0.22 * grab);
      grabHand.rotation.set(0.15, 0.3, 0);
      burnMat.emissiveIntensity = 0.35 * smooth(T.grab + 0.9, endOf('blister'), t);
      blister.scale.setScalar(smooth(T.blister + 0.4, T.blister + 1.4, t) || 1e-3);
      smoke.forEach((p, i) => {
        const age = ((t - T.grab - 0.9) * 0.5 + i / smoke.length) % 1;
        p.visible = inKitchen && t > T.grab + 0.9;
        p.position.set(-129.68 + Math.sin(i * 2.1 + t) * 0.03, 1.0 + age * 0.45, -1.2);
        p.scale.setScalar(0.6 + age * 1.6);
        p.material.opacity = 0.35 * (1 - age);
      });

      // street time of day
      const toDusk = smooth(T.year - 0.01, T.year, t), toNight = smooth(T.quiet, T.quiet + 2, t);
      const a = toNight > 0 ? DUSK : DAY, b = toNight > 0 ? NIGHT : DUSK, k = toNight > 0 ? toNight : toDusk;
      const u = skyDome.material.uniforms;
      u.top.value.set(...c3(a.top, b.top, k)); u.mid.value.set(...c3(a.mid, b.mid, k)); u.low.value.set(...c3(a.low, b.low, k));
      scene.fog.color.set(a.fog).lerp(new THREE.Color(b.fog), k);
      sun.intensity = outside ? a.sun + (b.sun - a.sun) * k : 0.6;
      hemi.intensity = outside ? a.hemi + (b.hemi - a.hemi) * k : 0.5;
      sun.color.set(toDusk > 0 ? 0xffb080 : 0xffffff);

      coals.forEach(m => { m.material.emissiveIntensity = 0.7 + 0.5 * Math.sin(t * 5 + m.userData.phase); });
      coalLight.intensity = 20 + 6 * Math.sin(t * 7.3);

      // x-ray flash on the broken ankle line
      xray.material.opacity = smooth(T.ankle + 0.7, T.ankle + 0.9, t) * (1 - smooth(T.ankle + 2.0, T.ankle + 2.3, t));
      xray.visible = xray.material.opacity > 0;

      // alarm pulse: once per second from "It's the alarm..." until the outro
      const on = t >= T.alarm && t < T.outro;
      alarm.intensity = on ? 400 * Math.max(0, Math.sin(Math.PI * 2 * (t - T.alarm) - Math.PI / 2) * 0.5 + 0.5) ** 2 : 0;
    },
  };
}
