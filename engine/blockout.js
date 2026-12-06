// Animatic world: used when a video has no scene.js yet. A grey floor grid and horizon so camera moves read,
// plus a card with the current shot's action and a ring on its focus point. Pure in t like any scene.
import { sky } from '/engine/kit.js';

export function build({ THREE, scene }) {
  scene.add(sky(THREE, [.55, .58, .62], [.7, .72, .75], [.82, .83, .85]));
  scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 2));
  const grid = new THREE.GridHelper(2000, 400, 0x555555, 0x888888); // 5 m cells
  scene.add(grid);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.MeshBasicMaterial({ color: 0xa0a0a0 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.01;
  scene.add(floor);

  const card = document.createElement('div');
  card.style.cssText = 'position:absolute;left:120px;right:120px;top:560px;padding:24px 30px;border-radius:20px;background:rgba(255,255,255,.9);'
    + 'font:600 40px/1.25 "Helvetica Neue",Arial,sans-serif;color:#111';
  const ring = document.createElement('div');
  ring.style.cssText = 'position:absolute;width:140px;height:140px;margin:-70px 0 0 -70px;border:8px solid #ff3b30;border-radius:50%';
  document.body.append(card, ring);

  return {
    update(t, shot) {
      card.style.visibility = ring.style.visibility = shot ? 'visible' : 'hidden';
      if (!shot) return;
      card.replaceChildren(
        Object.assign(document.createElement('div'), { textContent: `${shot.id} · ${shot.cut ?? 'cut'} · ${shot.t.toFixed(1)}s`, style: 'font-size:28px;color:#666' }),
        Object.assign(document.createElement('div'), { textContent: shot.action }),
        Object.assign(document.createElement('div'), { textContent: `revela: ${shot.reveals ?? '?'}`, style: 'font-size:30px;color:#c00;margin-top:8px' }),
      );
      const f = shot.focus ?? { x: 0.5, y: 0.5 };
      ring.style.left = `${f.x * 1080}px`;
      ring.style.top = `${f.y * 1920}px`;
    },
  };
}
