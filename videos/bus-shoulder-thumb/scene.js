// Miniatura de bus-shoulder. node render-still.mjs videos/bus-shoulder-thumb 2160 3840 out/bus-shoulder-thumb/miniatura.png
import { thumb } from '../_consejos/thumb.js';
export const build = c => { const { THREE } = c; return thumb(c, { wall: 0x4aa0d8, ray: 0x3e92ca, l1: ['60 YEARS', 1.4, 0.72], l2: ['LATER', 1.6, 0.9], face: 'wow', dress: ({ K, N, A, you, beard, bd, put, obj, hand, onHead, SIT }) => {
  const he = N.folk(3, { color: '#7a5a3c', lower: '#3a3a46', lowerHex: 0x3a3a46, collar: '#ffffff', tie: '#d8322c', hair: 'short', hairColor: 0x2a1c14, skin: 0xe2ad84, size: [0.52, 0.6, 0.52] }), R = he.userData.toon.R; for (const s of [-1, 1]) { const g = K.prop(new THREE.TorusGeometry(R * 0.32, R * 0.045, 8, 30), 0x24222c); g.position.set(s * R * 0.36, R * 0.1, R * 1.02); g.rotation.y = s * 0.3; he.userData.toon.head.add(g); }
  beard(you, 0xf4f0ea, 3.2); beard(he, 0xe8e4de, 3.6); obj(A.seat(0xe8584a, 1.3), 0, 0, -0.35); put(he, 0.3, -0.3, 0, { eyes: 'half', mouth: 'flat', brows: 'worried', look: [-0.8, 0] }, SIT, -0.02); put(you, -0.29, -0.27, 0, { eyes: 'wide', mouth: 'o', brows: 'raised', look: [0, 0] }, { ...SIT, lean: [0, -0.24], head: [0.02, 0, -0.5] }, -0.02); bd(you, 0.4); bd(he, 0.4);
  hand(he, 'l', 0.43, 0.62, 0.02); hand(he, 'r', 0.17, 0.62, 0.02); hand(you, 'l', -0.16, 0.62, 0.05); hand(you, 'r', -0.42, 0.62, 0.05); onHead(he);
} }); };
