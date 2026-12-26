// Probada: piezas de atrezzo y apoyos que ya han pasado la revisión de contactos en un vídeo terminado.
// Úsalas antes de modelar algo nuevo: lo que se arregla aquí queda arreglado en todos los vídeos.
//
//   import { bowl, plantPot, bugOnMilo, groundY, standOn, riderHipsY } from '/engine/props.js';
//
// Reglas que respetan (y que una pieza nueva tiene que respetar también):
//   - Nada de dos tapas planas a la misma altura: el relleno (sopa, tierra, agua) es una bola aplastada que asoma por
//     encima del borde y el borde es un toro. Dos discos coplanarios parpadean a rayas ("pizza") con el tilt-shift.
//   - El origen de cada pieza está en su base: position.y = altura de la superficie donde se apoya.
//   - group.userData.top = altura (local) de la superficie de encima, para apoyar cosas (un gusano en la sopa).
import * as THREE from 'three';

const prop = (S, geo, color) => { const m = S.mesh(geo, color, { w: 0 }); m.castShadow = m.receiveShadow = true; return m; };
const ringAt = (S, r, tube, color, y) => { const m = prop(S, new THREE.TorusGeometry(r, tube, 10, 48), color); m.rotation.x = Math.PI / 2; m.position.y = y; return m; };
const domeAt = (S, r, h, color, y) => { const m = prop(S, new THREE.SphereGeometry(1, 32, 12), color); m.scale.set(r, h, r); m.position.y = y; return m; };

// cuenco con sopa (o agua, o leche): r es el radio de la boca
export function bowl(S, { r = 0.11, h = 0.07, color = 0x5b8fc4, fill = 0xe0a35a } = {}) {
  const g = new THREE.Group();
  const body = prop(S, new THREE.CylinderGeometry(r, r * 0.68, h, 48), color); body.position.y = h / 2; g.add(body);
  g.add(domeAt(S, r * 0.91, h * 0.2, fill, h), ringAt(S, r * 0.95, r * 0.082, color, h));
  g.userData.top = h + h * 0.2;        // donde se apoya lo que flota en la sopa
  return g;
}

// maceta con tierra, tallo y hojas detrás (lo que sale de la tierra va delante, en z > 0, para que se vea)
export function plantPot(S, { r = 0.16, h = 0.26, color = 0xb5603a, earth = 0x7a5636, leaf = 0x4f8a3a, seed = 4 } = {}) {
  const g = new THREE.Group();
  const body = prop(S, new THREE.CylinderGeometry(r, r * 0.75, h, 48), color); body.position.y = h / 2; g.add(body);
  g.add(domeAt(S, r * 0.925, h * 0.115, earth, h), ringAt(S, r * 0.97, r * 0.0875, color, h));
  const stem = prop(S, new THREE.CylinderGeometry(0.018, 0.022, 0.16, 10), leaf); stem.position.set(0, h + 0.08, -r / 2); g.add(stem);
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 6; i++) {
    const l = prop(S, new THREE.SphereGeometry(1, 20, 14), leaf); l.scale.set(0.05, 0.12, 0.03);
    l.position.set((rnd() - 0.5) * 0.12, h + 0.1 + rnd() * 0.14, -r / 2 + (rnd() - 0.5) * 0.05); l.rotation.z = (rnd() - 0.5) * 1.2; g.add(l);
  }
  g.userData.top = h + h * 0.115;
  return g;
}

// Bug sobre Milo (bug.scale 0.08). 'shoulder': de pie o sentado, fuera de la cabeza también en primer plano.
// 'back': Milo tumbado boca abajo (rotation.x = PI/2), Bug sobre la espalda, nunca junto a la cara.
export function bugOnMilo(milo, bug, where = 'shoulder') {
  if (bug.parent !== milo.milo.hood) milo.milo.hood.add(bug);
  bug.scale.setScalar(0.08);
  if (where === 'back') { bug.position.set(0.12, -0.19, -0.11); bug.rotation.set(-Math.PI / 2, 0, 0); }
  else { bug.position.set(-0.07, 0.015, 0.04); bug.rotation.set(0, 0, 0); }
}

// Altura de la superficie bajo (x, z): el primer objeto visible que toca un rayo desde arriba (sin `skip` ni sus hijos).
// Pura en t si la escena ya está colocada para ese t. Sin nada debajo, 0.
export function groundY(scene, x, z, skip = []) {
  scene.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(new THREE.Vector3(x, 50, z), new THREE.Vector3(0, -1, 0));
  const inSkip = o => { for (let p = o; p; p = p.parent) if (skip.includes(p) || !p.visible) return true; return false; };
  const hit = ray.intersectObjects(scene.children, true).find(h => h.object.isMesh && !h.object.userData.isOutline && !inSkip(h.object));
  return hit ? hit.point.y : 0;
}

// Coloca obj de pie en (x, z): su punto más bajo toca la superficie de debajo (ni flota ni se hunde).
export function standOn(scene, obj, x, z) {
  obj.position.x = x; obj.position.z = z; obj.position.y = 0; obj.updateMatrixWorld(true);
  const low = new THREE.Box3().setFromObject(obj).min.y - obj.position.y;
  obj.position.y = groundY(scene, x, z, [obj]) - low;
  return obj;
}

// Jinete de style.person() sobre un lomo: la cadera (origen de la persona + LL * escala) va encima del lomo, no el origen.
// backTop = altura del lomo; las piernas se abren a los lados (pose de montar) y nunca cuelgan por dentro del cuerpo.
export const riderHipsY = (backTop, scale = 0.82, LL = 0.5) => backTop + 0.02 - LL * scale;
