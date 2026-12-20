// node render-still.mjs videos/<nombre> <ancho> <alto> <salida.png> [t=1]
// Una imagen fija a cualquier tamaño (miniaturas, banners) con el motor de los vídeos, sin tocarlo.
import { chromium } from 'playwright';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
const [dir, w, h, out, t = '1'] = process.argv.slice(2), W = Number(w), H = Number(h);
if (!dir || !W || !H || !out) throw new Error('usage: node render-still.mjs videos/<name> <width> <height> <out.png> [t]');
const root = resolve(import.meta.dirname), win = process.platform === 'win32';
const browser = await chromium.launch({ ...(win ? { channel: 'chrome' } : {}), args: [`--use-angle=${win ? 'd3d11' : 'metal'}`, '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
page.on('pageerror', e => console.error('page error:', e));
await page.route('http://whatif.local/**', r => {
  const path = decodeURIComponent(new URL(r.request().url()).pathname), p = join(root, path);
  if (!p.startsWith(root) || !existsSync(p)) return r.fulfill({ status: 404 });
  if (path === '/engine/engine.js') return r.fulfill({ contentType: 'text/javascript', body: readFileSync(p, 'utf8').replace('W = 1080, H = 1920', `W = ${W}, H = ${H}`) });
  if (path === '/engine/index.html') return r.fulfill({ contentType: 'text/html', body: readFileSync(p, 'utf8').replaceAll('1080px', `${W}px`).replaceAll('1920px', `${H}px`) });
  return r.fulfill({ path: p });
});
await page.goto(`http://whatif.local/engine/index.html?video=${encodeURIComponent(dir)}`);
await page.waitForFunction(() => window.engineReady, null, { timeout: 60000 });
await page.evaluate(t => window.renderFrame(t), Number(t));
mkdirSync(dirname(resolve(out)), { recursive: true });
await page.screenshot({ path: out, timeout: 120000 });
await browser.close(); console.log('wrote', out);
