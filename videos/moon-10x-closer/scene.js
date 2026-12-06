// World for "What if the Moon was 10x closer?" — build() once, update(t) per frame (pure in t).
import { rng, sky } from '/engine/kit.js';

const MOON_R_KM = 1737, MOON_SCENE_DIST = 20000, MOON_ELEV = 18 * Math.PI / 180;

function moonTexture(THREE, rand) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#b9b6ae'; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 14; i++) { // maria
    g.fillStyle = `rgba(70,70,75,${0.25 + rand() * 0.3})`;
    g.beginPath(); g.ellipse(rand() * 1024, 100 + rand() * 312, 40 + rand() * 120, 30 + rand() * 80, rand() * 3, 0, 7); g.fill();
  }
  for (let i = 0; i < 500; i++) { // craters
    const x = rand() * 1024, y = rand() * 512, r = 2 + rand() ** 3 * 30;
    g.fillStyle = 'rgba(60,60,60,0.35)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = 'rgba(235,235,230,0.4)'; g.lineWidth = Math.max(1, r / 6); g.beginPath(); g.arc(x - r * 0.1, y - r * 0.1, r, 0, 7); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function build({ THREE, scene, counterAt }) {
  const rand = rng(42);
  scene.fog = new THREE.Fog(0x2a3350, 150, 1500);

  scene.add(sky(THREE)); // dusk

  scene.add(new THREE.HemisphereLight(0x8090c0, 0x202018, 0.9));
  const sun = new THREE.DirectionalLight(0xffe0c0, 2.2);
  sun.position.set(0, 3000, 20000); // behind the viewer: a full moon ahead
  scene.add(sun);

  // ground + road heading toward the moon
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshStandardMaterial({ color: 0x1d2a1c, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(8, 3000), new THREE.MeshStandardMaterial({ color: 0x222226, roughness: 0.9 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, -1400);
  scene.add(road);

  // houses / blocks either side of the road
  const box = new THREE.BoxGeometry(1, 1, 1);
  for (let i = 0; i < 260; i++) {
    const side = rand() < 0.5 ? -1 : 1;
    const x = side * (9 + rand() * 300), z = 40 - rand() * 900;
    const w = 6 + rand() * 12, h = 4 + rand() ** 3 * 40, d = 6 + rand() * 12;
    const m = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0.08 + rand() * 0.1, 0.15, 0.25 + rand() * 0.25), roughness: 0.8 }));
    m.scale.set(w, h, d); m.position.set(x, h / 2, z);
    scene.add(m);
  }

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(1, 64, 32),
    new THREE.MeshStandardMaterial({ map: moonTexture(THREE, rand), emissive: 0x222222, roughness: 1, fog: false }),
  );
  moon.position.set(0, Math.sin(MOON_ELEV) * MOON_SCENE_DIST, -Math.cos(MOON_ELEV) * MOON_SCENE_DIST);
  scene.add(moon);

  return {
    update(t) {
      // true angular size for the counter's distance, drawn at a fixed scene distance
      const r = MOON_SCENE_DIST * Math.tan(Math.asin(MOON_R_KM / counterAt(t)));
      moon.scale.setScalar(r);
      moon.rotation.y = t * 0.01;
    },
  };
}
