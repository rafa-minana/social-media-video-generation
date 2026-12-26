// Usage: node render.js videos/<name> [--seconds 4] [--at 1.5,20,42] [--style toon] [--workers 6] [--preview]
// --at only saves stills at those times to out/<name>/stills/ (quick look, no video)
// --resume keeps the frames already saved by a render that stopped halfway (only if the video files have not changed since)
// --workers N renders with N Chrome windows at once (default: half the CPU cores, up to 6). Every frame depends only on t,
//   so the pixels are the same as with one window. A frame whose image cannot differ from the previous one (clay holds each
//   pose for several frames; see the key renderFrame returns in engine.js) is copied instead of photographed again.
// --preview: quick review copy at 15 fps, JPEG frames, scaled to 540x960 -> out/<name>-preview.mp4 (never the upload)
// Renders every frame with headless Chrome, then ffmpeg joins frames + mixes sounds into out/<name>.mp4
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, readdirSync, copyFileSync } from 'node:fs';
import { join, resolve, basename } from 'node:path';
import { spawnSync } from 'node:child_process';
import { cpus } from 'node:os';

const W = 1080, H = 1920, FPS = 30;
const preview = process.argv.includes('--preview'), OUT_FPS = preview ? 15 : FPS, EXT = preview ? 'jpg' : 'png';
const root = resolve(import.meta.dirname);
const dir = process.argv[2]?.replace(/\/$/, '');
if (!dir) throw new Error('usage: node render.js videos/<name> [--seconds N]');
const sIdx = process.argv.indexOf('--seconds');
const atIdx = process.argv.indexOf('--at');
const styleIdx = process.argv.indexOf('--style');
const wIdx = process.argv.indexOf('--workers');
const WORKERS = Math.max(1, wIdx > 0 ? Number(process.argv[wIdx + 1]) : Math.min(6, Math.floor(cpus().length / 2)));
const script = JSON.parse(readFileSync(join(root, dir, 'script.json'), 'utf8'));
// visual style: --style overrides script.style (to try one video in another style); see engine/styles/README.md
const styleName = styleIdx > 0 ? process.argv[styleIdx + 1] : script.style;

// validate script.json before spending minutes rendering
const fail = m => { throw new Error(`script.json: ${m}`); };
if (!script.title) fail('missing title');
if (!script.counter?.keys?.length) fail('counter.keys missing');
if (!(script.duration >= 15)) fail('duration must be >= 15 seconds');   // el guion marca la duración; los shorts de voz real pueden quedar por debajo de 60 s
script.sounds.forEach(s => existsSync(join(root, s.file)) || fail(`sound not found: ${s.file}`));
if (styleName) {
  if (!existsSync(join(root, 'engine', 'styles', styleName, 'style.js'))) {
    const have = readdirSync(join(root, 'engine', 'styles'), { withFileTypes: true })
      .filter(d => d.isDirectory() && existsSync(join(root, 'engine', 'styles', d.name, 'style.js'))).map(d => d.name);
    fail(`style "${styleName}" not found in engine/styles/ (available: ${have.join(', ')})`);
  }
  // a styled video gets its look from the style module, not from realistic materials made in scene.js
  const scenePath = join(root, dir, 'scene.js');
  const direct = existsSync(scenePath) && readFileSync(scenePath, 'utf8').match(/Mesh(Standard|Physical)Material/g);
  if (direct) console.warn(`warning: scene.js creates ${direct.length} Mesh(Standard|Physical)Material directly; use the style kit (style.mesh / style.mat) so the look stays "${styleName}"`);
}
const readOptional = f => existsSync(join(root, dir, f)) ? JSON.parse(readFileSync(join(root, dir, f), 'utf8')) : null;
const shotsJson = readOptional('shots.json'), captionsJson = readOptional('captions.json');
if (shotsJson) {
  // director files: one clock (frame / fps), shots back to back from frame 0, every cut starts from a pose
  if (shotsJson.fps !== FPS) fail(`shots.json fps must be ${FPS}`);
  shotsJson.shots.forEach((s, i) => {
    const prevTo = i ? shotsJson.shots[i - 1].to : 0;
    if (s.from !== prevTo) fail(`shot ${s.id} starts at frame ${s.from}, expected ${prevTo} (no gaps or overlaps)`);
    if (!(s.to > s.from)) fail(`shot ${s.id} must end after it starts`);
    if (!s.camera?.pos && !s.camera?.look) fail(`shot ${s.id} needs a camera move`);
    if (i && s.cut === 'hard' && !s.camera.from) fail(`shot ${s.id} is a hard cut and needs camera.from`);
  });
}
if (captionsJson) {
  if (captionsJson.fps !== FPS) fail(`captions.json fps must be ${FPS}`);
  captionsJson.groups.forEach((g, i) => {
    if (!(g.to > g.from) || (i && g.from < captionsJson.groups[i - 1].to)) fail(`caption group ${i} has bad or overlapping frames`);
    if (g.words.some(w => w.from < g.from || w.to > g.to)) fail(`caption group ${i} has words outside its frames`);
  });
}
if (!captionsJson) script.captions.forEach((c, i) => {
  if (!(c.end > c.start)) fail(`caption ${i} end must be after start`);
  if (!shotsJson && !c.camera?.pos && !c.camera?.look) fail(`caption ${i} needs a camera move`);
});

const duration = sIdx > 0 ? Number(process.argv[sIdx + 1]) : script.duration;
const frames = Math.round(duration * OUT_FPS);
const tag = styleIdx > 0 ? `-${styleName}` : ''; // --style renders land next to the normal ones, not over them
const name = basename(dir) + tag + (sIdx > 0 ? `-test${duration}s` : '') + (preview ? '-preview' : '');
const framesDir = join(root, 'out', name, 'frames');
// --disable-partial-raster: text-stroke paints outside the repaint rect, so partial raster left stale pixels from earlier frames
// on Windows use the installed Chrome (no Playwright Chromium download) and Direct3D instead of Metal
const win = process.platform === 'win32';
const browsers = [];
async function openPage() {
  const browser = await chromium.launch({
    ...(win ? { channel: 'chrome' } : {}),
    args: [`--use-angle=${win ? 'd3d11' : 'metal'}`, '--enable-gpu', '--ignore-gpu-blocklist', '--disable-partial-raster'],
  });
  browsers.push(browser);
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('page error:', e));
  // serve the project folder on a fake origin so ES modules + fetch work without a server
  await page.route('http://whatif.local/**', r => {
    const p = join(root, decodeURIComponent(new URL(r.request().url()).pathname));
    return p.startsWith(root) && existsSync(p) ? r.fulfill({ path: p }) : r.fulfill({ status: 404 });
  });
  await page.goto(`http://whatif.local/engine/index.html?video=${encodeURIComponent(dir)}${styleIdx > 0 ? `&style=${encodeURIComponent(styleName)}` : ''}`);
  await page.waitForFunction(() => window.engineReady, null, { timeout: 60000 });
  return page;
}
const closeAll = () => Promise.all(browsers.map(b => b.close()));

// renders t; skips the screenshot when the frame's key equals skipIfKey (nothing on screen can have changed)
const shoot = async (page, t, path, skipIfKey) => {
  const key = await page.evaluate(t => window.renderFrame(t), t);
  if (skipIfKey !== undefined && key === skipIfKey) return { key, buf: null };
  // Chrome sometimes stalls on one screenshot: try again before giving up on the whole render
  for (let k = 0; ; k++) try {
    return { key, buf: await page.screenshot({ path, ...(EXT === 'jpg' ? { type: 'jpeg', quality: 85 } : { type: 'png' }) }) };
  } catch (e) { if (k >= 3) throw e; console.warn(`screenshot retry at ${t.toFixed(2)}s`); }
};
const framePath = i => join(framesDir, `${String(i).padStart(5, '0')}.${EXT}`);

if (atIdx > 0) {
  const page = await openPage();
  const stillsDir = join(root, 'out', basename(dir) + tag, 'stills');
  mkdirSync(stillsDir, { recursive: true });
  for (const t of process.argv[atIdx + 1].split(',').map(Number)) await shoot(page, t, join(stillsDir, `${t.toFixed(2)}.png`));
  console.log(`stills in out/${basename(dir) + tag}/stills/`);
  await closeAll();
  process.exit(0);
}

const resume = process.argv.includes('--resume') && existsSync(framesDir);
if (!resume) rmSync(framesDir, { recursive: true, force: true });
mkdirSync(framesDir, { recursive: true });
// the last saved frame may be half written, so it is rendered again (a resumed render runs in one window)
const first = resume ? Math.max(0, readdirSync(framesDir).length - 1) : 0;
const t0 = Date.now();
const pages = await Promise.all(Array.from({ length: Math.max(1, Math.min(resume ? 1 : WORKERS, frames - first)) }, openPage));
console.log(`${pages.length} window(s); GPU:`, await pages[0].evaluate(() => {
  const gl = document.querySelector('canvas').getContext('webgl2');
  return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
}));
// each window takes a block of frames in a row, so it can copy the frames that repeat inside its block
let done = 0, copied = 0;
const per = Math.ceil((frames - first) / pages.length);
await Promise.all(pages.map(async (page, w) => {
  let prev;
  for (let i = first + w * per; i < Math.min(frames, first + (w + 1) * per); i++) {
    const r = await shoot(page, i / OUT_FPS, framePath(i), prev);
    if (!r.buf) { copyFileSync(framePath(i - 1), framePath(i)); copied++; }
    prev = r.key;
    // a terminal gets a live counter; a log (or Claude reading it) gets one line every 10%, to keep the output short
    const tenth = Math.max(1, Math.round((frames - first) / 10));
    if (process.stdout.isTTY ? ++done % 30 === 0 : ++done % tenth === 0)
      process.stdout.write(process.stdout.isTTY ? `\rframe ${done}/${frames - first}` : `frame ${done}/${frames - first}\n`);
  }
}));
console.log(`\rrendered ${frames - first} frames (${copied} repeated, copied) with ${pages.length} window(s) in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

// determinism self-check: re-render frames out of order, must match byte for byte.
// The frames are picked across blocks, so this also checks copied frames and that every window draws the same pixels.
const check = [...new Set([Math.floor(frames / 2), Math.floor(frames / 3) + 1, frames - 2])].filter(i => i >= first && i > 0);
for (const [n, i] of check.entries()) {
  const page = pages[(n + 1) % pages.length];
  await shoot(page, 0, undefined);            // move the state elsewhere first
  const { buf } = await shoot(page, i / OUT_FPS, undefined);
  if (!buf.equals(readFileSync(framePath(i)))) {
    writeFileSync(join(root, 'out', name, `recheck-${i}.${EXT}`), buf);
    await closeAll();
    throw new Error(`frame ${i} not deterministic, compare ${framePath(i)} with out/${name}/recheck-${i}.${EXT}`);
  }
}
await closeAll();
console.log(`determinism check ok (frames ${check.join(', ')})`);

// ffmpeg: frames + each sound delayed to its time, mixed over a silent bed
const sounds = script.sounds.filter(s => s.t < duration);
// house rule: no sound effect, ambience or music may be louder than 25% of the voice volume
const SFX_MAX = 0.25, voVol = Math.max(0, ...sounds.filter(s => s.vo).map(s => s.volume ?? 1)) || 1;
const gain = s => s.vo ? (s.volume ?? 1) : Math.min(s.volume ?? 1, SFX_MAX * voVol);
const capped = sounds.filter(s => !s.vo && (s.volume ?? 1) > SFX_MAX * voVol);
if (capped.length) console.log(`sfx capped to ${SFX_MAX * 100}% of the voice: ${capped.length} sound(s)`);
const args = ['-y', '-loglevel', 'error', '-framerate', OUT_FPS, '-i', join(framesDir, `%05d.${EXT}`),
  '-f', 'lavfi', '-t', duration, '-i', 'anullsrc=r=48000:cl=stereo'];
sounds.forEach(s => args.push('-i', join(root, s.file)));
const chains = sounds.map((s, i) => {
  const ms = Math.round(s.t * 1000);
  return `[${i + 2}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${gain(s)},adelay=${ms}|${ms}[s${i}]`;
});
const mixIn = ['[1:a]', ...sounds.map((_, i) => `[s${i}]`)].join('');
args.push('-filter_complex', [...chains, `${mixIn}amix=inputs=${sounds.length + 1}:duration=first:normalize=0[a]`].join(';'),
  '-map', '0:v', '-map', '[a]', '-t', duration, ...(preview ? ['-vf', 'scale=540:960'] : []),
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', preview ? '26' : '18', '-r', OUT_FPS,
  '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', join(root, 'out', `${name}.mp4`));
const ff = spawnSync('ffmpeg', args.map(String), { stdio: ['ignore', 'ignore', 'inherit'] });
if (ff.status !== 0) throw new Error('ffmpeg failed');
console.log(`wrote out/${name}.mp4`);
