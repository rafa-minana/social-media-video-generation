// Mira en el buscador público de YouTube (EE. UU.) cuánto se ha contado ya una costumbre.
// Uso: node .claude/skills/costumbres/vistas.mjs "polterabend" "roman urine laundry" ...
const num = (s = '') => {
  const m = s.replace(/,/g, '').match(/([\d.]+)\s*(thousand|million|billion|K|M|B)?\s*views?/i);
  if (!m) return null;
  return Math.round(+m[1] * ({ thousand: 1e3, k: 1e3, million: 1e6, m: 1e6, billion: 1e9, b: 1e9 }[(m[2] || '').toLowerCase()] || 1));
};
const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + ' M' : n >= 1e3 ? Math.round(n / 1e3) + ' K' : String(n);
const qs = process.argv.slice(2);
if (!qs.length) { console.error('uso: vistas.mjs "búsqueda en inglés" ...'); process.exit(1); }
for (const q of qs) {
  console.log('\n## ' + q);
  try {
    const url = 'https://www.youtube.com/results?hl=en&gl=US&search_query=' + encodeURIComponent(q + ' shorts');
    const html = await (await fetch(url, { headers: { 'Accept-Language': 'en-US', Cookie: 'SOCS=CAI' } })).text();
    const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/s);
    if (!m) { console.log('YouTube no ha devuelto resultados; prueba más tarde'); continue; }
    const r = [];
    (function walk(o) {
      if (!o || typeof o !== 'object') return;
      if (o.videoRenderer) { const v = o.videoRenderer; r.push([v.title?.runs?.[0]?.text, num(v.viewCountText?.simpleText)]); return; }
      if (o.shortsLockupViewModel) { const s = o.shortsLockupViewModel; r.push([s.overlayMetadata?.primaryText?.content, num(s.accessibilityText) ?? num(s.overlayMetadata?.secondaryText?.content)]); return; }
      for (const k in o) walk(o[k]);
    })(JSON.parse(m[1]).contents);
    const v = r.filter(x => x[1] !== null).sort((a, b) => b[1] - a[1]);
    console.log(`${r.length} vídeos · ${v.filter(x => x[1] >= 1e5).length} con más de 100 K · ${v.filter(x => x[1] >= 1e6).length} con más de 1 M`);
    for (const [t, n] of v.slice(0, 4)) console.log(`  ${fmt(n).padStart(7)}  ${(t || '').slice(0, 90)}`);
  } catch (e) { console.log('error: ' + (e.cause?.message || e.message)); }
  await new Promise(r => setTimeout(r, 1500));
}
