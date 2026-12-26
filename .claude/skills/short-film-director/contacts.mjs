// Detector de choques: mide cada plano con la geometría de la escena (no a ojo) y escribe una lista de texto.
//   node .claude/skills/short-film-director/contacts.mjs videos/<nombre>                 # 3 momentos por plano (10 %, 50 %, 90 %)
//   node .claude/skills/short-film-director/contacts.mjs videos/<nombre> --only P26,P30  # solo esos planos
//   node .claude/skills/short-film-director/contacts.mjs videos/<nombre> --at 0.1,0.5,0.9
//   node .claude/skills/short-film-director/contacts.mjs videos/<nombre> --zoom          # además, hojas de primer plano de Milo y Bug
// Escribe out/<nombre>/contacts/informe.txt, un recorte de cada aviso (aviso-N.png) y, con --zoom, zoom-N.png.
//
// Qué mira (solo lo que está en cuadro y a menos de 25 m de la cámara):
//   - Bug dentro de la cabeza de Milo, tapado por algo o demasiado pequeño para leerse
//   - personajes que se atraviesan (pieza contra pieza, no la caja entera)
//   - pies que flotan o se hunden: rayo hacia abajo desde el personaje
//   - dos superficies planas a la misma altura que se solapan (parpadeo tipo "pizza", como la sopa y el cuenco)
// Los personajes se reconocen por userData.entity: Milo ('milo', engine/hero.js), Bug ('bug', engine/mascot.js) y la gente
// de style.person() ('person') ya lo llevan. En scene.js, marca lo demás que se mueve o se apoya:
//   g.userData.entity = 'horse'    // animales, criaturas, vehículos
//   g.userData.air = true          // vuela o está en pleno salto (no se mira si toca el suelo)
//   g.userData.touch = ['horse']   // puede tocar a ese otro (la jinete y su caballo)
//   m.userData.noZCheck = true     // superficie que coincide a propósito (una calcomanía con polygonOffset)
// Es un triaje: lo que marca hay que mirarlo en el recorte; lo que no marca puede seguir fallando (manos, expresiones).
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, basename, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../../..');
const dir = process.argv[2]?.replace(/\/$/, '');
if (!dir) { console.log('uso: node contacts.mjs videos/<nombre> [--only P01,P02] [--at 0.1,0.5,0.9] [--zoom]'); process.exit(1); }
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const name = basename(dir), out = join(root, 'out', name, 'contacts');
const { fps = 30, shots } = JSON.parse(readFileSync(join(root, dir, 'shots.json'), 'utf8'));
const only = arg('--only')?.split(',').map(s => s.trim().toUpperCase());
const fracs = (arg('--at') ?? '0.1,0.5,0.9').split(',').map(Number);
const zoom = process.argv.includes('--zoom');
const list = shots.filter(s => !only || only.includes(s.id.split('-')[0].toUpperCase()));
const items = list.flatMap(s => fracs.map(f => ({ id: s.id, t: (s.from + Math.min(s.to - s.from - 1, Math.round((s.to - s.from) * f))) / fps })));

rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const win = process.platform === 'win32';
const browser = await chromium.launch({ ...(win ? { channel: 'chrome' } : {}), args: [`--use-angle=${win ? 'd3d11' : 'metal'}`, '--enable-gpu', '--ignore-gpu-blocklist', '--disable-partial-raster'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on('pageerror', e => console.error('page error:', e));
await page.route('http://whatif.local/**', r => {
  const p = join(root, decodeURIComponent(new URL(r.request().url()).pathname));
  return p.startsWith(root) && existsSync(p) ? r.fulfill({ path: p }) : r.fulfill({ status: 404 });
});
await page.goto(`http://whatif.local/engine/index.html?video=${encodeURIComponent(dir)}`);
await page.waitForFunction(() => window.engineReady, null, { timeout: 60000 });

// runs inside the page, after renderFrame(t): returns the problems found and the screen boxes for the crops
const inspect = t => {
  window.renderFrame(t);
  const { THREE, scene, camera } = window.__debug;
  scene.updateMatrixWorld(true);
  const shown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const owner = o => { for (let p = o; p; p = p.parent) if (p.userData.entity) return p; return null; };
  const hex = m => '#' + (m.material?.color?.getHexString?.() ?? '??????');
  const frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const camPos = camera.getWorldPosition(new THREE.Vector3());
  const boxOf = m => { const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox.clone().applyMatrix4(m.matrixWorld); };
  // every visible solid mesh near the camera, with its world box and the character it belongs to
  const meshes = [], all = [];
  scene.traverse(o => {
    if (!o.isMesh || o.userData.isOutline || !o.geometry || !shown(o)) return;
    const box = boxOf(o), size = box.getSize(new THREE.Vector3());
    all.push({ o, box, ent: owner(o) });                              // every surface something can stand on
    if (size.length() > 60) return;                                   // backdrops, sky, sea plane
    if (!frustum.intersectsBox(box) || box.distanceToPoint(camPos) > 25) return;
    meshes.push({ o, box, size, ent: owner(o) });
  });
  const ents = new Map();
  for (const m of meshes) if (m.ent) { const e = ents.get(m.ent) ?? { o: m.ent, kind: m.ent.userData.entity, meshes: [], box: new THREE.Box3() }; e.meshes.push(m); e.box.union(m.box); ents.set(m.ent, e); }
  const E = [...ents.values()];
  const label = e => e.kind + (E.filter(x => x.kind === e.kind).length > 1 ? `@(${e.box.getCenter(new THREE.Vector3()).toArray().map(v => v.toFixed(1)).join(',')})` : '');
  const toScreen = box => {
    const pts = []; for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) pts.push(new THREE.Vector3(x, y, z).project(camera));
    const xs = pts.map(p => (p.x + 1) / 2 * 1080), ys = pts.map(p => (1 - p.y) / 2 * 1920);
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  };
  const issues = [];
  const add = (kind, text, box) => issues.push({ kind, text, rect: toScreen(box) });

  // 1. Bug: inside Milo's head, hidden behind something, or too small to read
  const bug = E.find(e => e.kind === 'bug'), milo = E.find(e => e.kind === 'milo');
  const rects = {};
  if (milo) {
    const head = milo.meshes.find(m => m.o.userData.part === 'head');
    if (head) rects.head = toScreen(head.box);
    if (bug && head) {
      // Bug's two big pieces (body and head) against the head sphere, measured in the head's own space (its scale included)
      const R = head.o.geometry.parameters?.radius ?? 0.17;
      const big = [...bug.meshes].sort((a, b) => b.size.length() - a.size.length()).slice(0, 2);
      const inside = big.map(m => head.o.worldToLocal(m.box.getCenter(new THREE.Vector3())).length() / R).filter(d => d < 0.95);
      if (inside.length) add('bug', `Bug se mete en la cabeza de Milo (a ${Math.round(Math.min(...inside) * 100)} % del radio del centro)`, bug.box);
    }
  }
  if (bug) {
    rects.bug = toScreen(bug.box);
    const r = rects.bug, h = r.y1 - r.y0;
    if (h < 22) add('bug', `Bug apenas se ve: ${h.toFixed(0)} px de alto`, bug.box);
    // line of sight: rays from the camera to 5 points of Bug; hidden if most of them hit something else first
    const c = bug.box.getCenter(new THREE.Vector3()), s = bug.box.getSize(new THREE.Vector3()).multiplyScalar(0.25);
    const ray = new THREE.Raycaster(), solid = meshes.map(m => m.o);
    let blocked = 0, by = new Map();
    for (const p of [c, c.clone().add(new THREE.Vector3(s.x, 0, 0)), c.clone().add(new THREE.Vector3(-s.x, 0, 0)), c.clone().add(new THREE.Vector3(0, s.y, 0)), c.clone().add(new THREE.Vector3(0, -s.y, 0))]) {
      const d = p.clone().sub(camPos), dist = d.length(); ray.set(camPos, d.normalize()); ray.far = dist;
      const hit = ray.intersectObjects(solid, false).find(h => owner(h.object)?.userData.entity !== 'bug');
      if (hit && hit.distance < dist - 0.01) { blocked++; const who = owner(hit.object)?.userData.entity ?? `decorado ${hex(hit.object)}`; by.set(who, (by.get(who) ?? 0) + 1); }
    }
    if (blocked >= 3) add('bug', `Bug tapado por ${[...by.keys()].join(' y ')} (${blocked}/5 rayos)`, bug.box);
  }

  // 2. characters through each other: piece against piece, ignoring pairs that may touch
  const may = (a, b) => (a.o.userData.touch ?? []).includes(b.kind) || (b.o.userData.touch ?? []).includes(a.kind) || (a.kind === 'bug' && b.kind === 'milo') || (a.kind === 'milo' && b.kind === 'bug');
  for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) {
    const a = E[i], b = E[j];
    if (may(a, b) || !a.box.intersectsBox(b.box)) continue;
    let worst = 0, where = null;
    for (const ma of a.meshes) for (const mb of b.meshes) {
      if (!ma.box.intersectsBox(mb.box)) continue;
      const ov = ma.box.clone().intersect(mb.box).getSize(new THREE.Vector3());
      const depth = Math.min(ov.x, ov.y, ov.z) / Math.max(0.01, Math.min(...ma.size.toArray(), ...mb.size.toArray()));
      if (depth > worst) { worst = depth; where = ma.box.clone().intersect(mb.box); }
    }
    if (worst > 0.35) add('choque', `${label(a)} atraviesa a ${label(b)} (${Math.round(worst * 100)} %)`, where.union(a.box).union(b.box));
  }

  // 3. feet: ray down from inside the character onto anything that is not a character (or onto one it may touch)
  const groundOf = e => all.filter(m => !m.ent || (e.o.userData.touch ?? []).includes(m.ent.userData.entity)).map(m => m.o);
  for (const e of E) {
    if (e.kind === 'bug' || e.o.userData.air) continue;
    // the lowest piece is the foot (or hoof) that carries the weight: measure straight down from just above it
    const solid = e.meshes.filter(m => m.size.y > 0.004); if (!solid.length) continue;   // a flat shadow disc is not a foot
    const foot = solid.reduce((a, b) => (b.box.min.y < a.box.min.y ? b : a));
    const fc = foot.box.getCenter(new THREE.Vector3()), h = e.box.max.y - e.box.min.y, tol = Math.max(0.03, h * 0.03);
    const sole = new THREE.Vector3(fc.x, foot.box.min.y + 0.01, fc.z);
    if (!frustum.containsPoint(sole)) continue;                                              // feet out of frame: nobody sees them
    { const d = sole.clone().sub(camPos), dist = d.length();                                // feet hidden behind a desk or a wall: same
      const hit = new THREE.Raycaster(camPos, d.normalize(), 0, dist).intersectObjects(all.map(m => m.o), false).find(h => owner(h.object) !== e.o);
      if (hit && hit.distance < dist - 0.05) continue; }
    const ray = new THREE.Raycaster(new THREE.Vector3(fc.x, foot.box.max.y + 0.25, fc.z), new THREE.Vector3(0, -1, 0), 0, foot.box.max.y - foot.box.min.y + 0.85);
    const hit = ray.intersectObjects(groundOf(e), false)[0];
    // no surface found: the style's ground is not always pickable, so y = 0 counts as the floor
    if (!hit && Math.abs(foot.box.min.y) <= tol) continue;
    if (!hit) { add('suelo', `${label(e)} no tiene nada debajo de los pies (a ${foot.box.min.y.toFixed(2)} m)`, e.box); continue; }
    const gap = foot.box.min.y - hit.point.y;
    if (gap > tol) add('suelo', `${label(e)} flota ${(gap * 100).toFixed(0)} cm sobre ${owner(hit.object)?.userData.entity ?? 'el suelo ' + hex(hit.object)}`, e.box);
    else if (gap < -tol * 2) add('suelo', `${label(e)} se hunde ${(-gap * 100).toFixed(0)} cm en ${owner(hit.object)?.userData.entity ?? 'el suelo ' + hex(hit.object)}`, e.box);
  }

  // 4. flat surfaces at the same height that overlap: they flicker in stripes (the soup and its bowl)
  // a flat top: the vertices at the very top spread over at least half of the piece (a cap, a disc, a squashed ball), not a pole
  const flatTop = m => {
    const pos = m.o.geometry.attributes.position, v = new THREE.Vector3(); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.o.matrixWorld);
      if (m.box.max.y - v.y < 0.0015) { x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); } }
    return x1 - x0 > 0.5 * m.size.x && z1 - z0 > 0.5 * m.size.z;
  };
  const flats = meshes.filter(m => !m.o.userData.noZCheck && m.size.x > 0.02 && m.size.z > 0.02 && m.size.y < 3 && flatTop(m)).sort((a, b) => a.box.max.y - b.box.max.y);
  const seen = new Set();
  for (let i = 0; i < flats.length; i++) for (let j = i + 1; j < flats.length && flats[j].box.max.y - flats[i].box.max.y < 0.0015; j++) {
    const a = flats[i], b = flats[j];
    if (a.o.material === b.o.material || hex(a.o) === hex(b.o)) continue;
    const ox = Math.min(a.box.max.x, b.box.max.x) - Math.max(a.box.min.x, b.box.min.x), oz = Math.min(a.box.max.z, b.box.max.z) - Math.max(a.box.min.z, b.box.min.z);
    if (ox <= 0 || oz <= 0 || ox * oz < 0.3 * Math.min(a.size.x * a.size.z, b.size.x * b.size.z)) continue;
    const k = hex(a.o) + hex(b.o) + a.box.max.y.toFixed(2); if (seen.has(k)) continue; seen.add(k);
    add('parpadeo', `superficies ${hex(a.o)} y ${hex(b.o)} a la misma altura (y=${a.box.max.y.toFixed(3)}) en (${a.box.getCenter(new THREE.Vector3()).x.toFixed(2)}, ${a.box.getCenter(new THREE.Vector3()).z.toFixed(2)})`, a.box.clone().union(b.box));
  }
  return { issues, rects };
};

const lines = [], crops = [];
let n = 0;
for (const it of items) {
  const { issues, rects } = await page.evaluate(inspect, it.t);
  it.rects = rects;
  for (const is of issues) {
    const k = `${it.id}|${is.text.replace(/[\d.]+/g, '#')}`;            // the same problem at 10 % and 90 % is one line
    if (lines.some(l => l.k === k)) continue;
    lines.push({ k, text: `${it.id} @ ${it.t.toFixed(2)} s · ${is.kind} · ${is.text}` });
    // crop around the problem (at least 360 px, inside the frame) so it can be judged without the whole sheet
    const r = is.rect, cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, sz = Math.min(1080, Math.max(360, (r.x1 - r.x0) * 1.6, (r.y1 - r.y0) * 1.6));
    const clip = { x: Math.max(0, Math.min(1080 - sz, cx - sz / 2)), y: Math.max(0, Math.min(1920 - sz, cy - sz / 2)), width: sz, height: sz };
    if (Number.isFinite(clip.x + clip.y)) {
      const file = join(out, `aviso-${++n}.png`);
      await page.screenshot({ path: file, clip });
      lines.at(-1).text += `  → aviso-${n}.png`;
    }
  }
}

// --zoom: one close-up per shot around Milo's head and Bug, to judge what the 270 px cells of review.mjs cannot show
const zooms = [];
if (zoom) {
  const cells = join(out, 'cells'); mkdirSync(cells, { recursive: true });
  for (const s of list) {
    const it = items.filter(i => i.id === s.id)[Math.floor(fracs.length / 2)];
    const rs = [it.rects.head, it.rects.bug].filter(Boolean); if (!rs.length) continue;
    const x0 = Math.min(...rs.map(r => r.x0)), x1 = Math.max(...rs.map(r => r.x1)), y0 = Math.min(...rs.map(r => r.y0)), y1 = Math.max(...rs.map(r => r.y1));
    const sz = Math.min(1080, Math.max(300, (x1 - x0) * 1.8, (y1 - y0) * 1.8)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    if (!Number.isFinite(cx + cy) || cx < -sz / 2 || cx > 1080 + sz / 2 || cy < -sz / 2 || cy > 1920 + sz / 2) continue;
    await page.evaluate(t => window.renderFrame(t), it.t);
    const file = join(cells, `${String(zooms.length).padStart(3, '0')}.png`);
    await page.screenshot({ path: file, clip: { x: Math.max(0, Math.min(1080 - sz, cx - sz / 2)), y: Math.max(0, Math.min(1920 - sz, cy - sz / 2)), width: sz, height: sz } });
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', file, '-vf', 'scale=360:360', file + '.s.png']);
    zooms.push({ id: s.id, t: it.t, file: file + '.s.png' });
  }
}
await browser.close();

const PER = 12, COLS = 4, idx = [];
for (let h = 0; h * PER < zooms.length; h++) {
  const part = zooms.slice(h * PER, h * PER + PER), ins = part.flatMap(z => ['-i', z.file]);
  const layout = part.map((_, k) => `${(k % COLS) * 360}_${Math.floor(k / COLS) * 360}`).join('|');
  const filter = part.length === 1 ? 'null' : part.map((_, k) => `[${k}]`).join('') + `xstack=inputs=${part.length}:layout=${layout}:fill=black`;
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...ins, '-filter_complex', filter, join(out, `zoom-${h + 1}.png`)]);
  idx.push(`zoom-${h + 1}.png`, ...part.map((z, k) => `  fila ${Math.floor(k / COLS) + 1}, col ${k % COLS + 1}: ${z.id} (${z.t.toFixed(2)}s)`));
}
const report = [`${items.length} momentos de ${list.length} planos revisados. ${lines.length} aviso(s).`, '', ...lines.map(l => l.text), ...(idx.length ? ['', ...idx] : [])].join('\n');
writeFileSync(join(out, 'informe.txt'), report + '\n');
console.log(report);
console.log(`\nInforme: out/${name}/contacts/informe.txt. Mira cada aviso-N.png: si es un fallo, apúntalo en director/REVISION.md y arréglalo.`);
