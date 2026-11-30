// One-time extract of named arterial roads (trunk / primary / secondary) for Toronto, Vaughan and Markham from
// OpenStreetMap, simplified and saved to server/data/arterials.json. Re-run when adding cities:
//   node server/scripts/extract-arterials.js
// Road data © OpenStreetMap contributors (ODbL).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'arterials.json');
const BBOX = [43.57, -79.70, 44.0, -79.10]; // south, west, north, east
const query = `[out:json][timeout:180];way(${BBOX.join(',')})["highway"~"^(trunk|primary|secondary)$"]["name"];out geom;`;
const URLS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];

// Drop points closer than ~25 m to the line between their neighbours (Douglas-Peucker in local metres).
function simplify(pts, tol = 25) {
  if (pts.length < 3) return pts;
  const kx = 111320 * Math.cos((pts[0][0] * Math.PI) / 180), ky = 110540;
  const keep = new Array(pts.length).fill(false);
  keep[0] = keep[pts.length - 1] = true;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ay, ax] = [pts[a][0] * ky, pts[a][1] * kx], [by, bx] = [pts[b][0] * ky, pts[b][1] * kx];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    let far = -1, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * (pts[i][1] * kx - ax) - dx * (pts[i][0] * ky - ay)) / len;
      if (d > far) { far = d; idx = i; }
    }
    if (far > tol) { keep[idx] = true; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

let data;
for (const url of URLS) {
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'User-Agent': 'PermitPulse-Ontario/0.1 (one-time road extract)', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(query)}`, signal: AbortSignal.timeout(240000) });
    if (!res.ok) { console.log(url, 'HTTP', res.status); continue; }
    data = await res.json();
    console.log('Downloaded from', url);
    break;
  } catch (e) { console.log(url, e.message); }
}
if (!data) { console.error('All Overpass servers failed. Try again later.'); process.exit(1); }

const ways = data.elements.filter((e) => e.type === 'way' && e.tags?.name && e.geometry?.length > 1)
  .map((e) => ({ n: e.tags.name, c: e.tags.highway === 'secondary' ? 2 : 1, g: simplify(e.geometry.map((p) => [Number(p.lat.toFixed(5)), Number(p.lon.toFixed(5))])) }));
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ source: 'OpenStreetMap contributors (ODbL)', bbox: BBOX, extracted: new Date().toISOString().slice(0, 10), ways }));
console.log(`Saved ${ways.length} road segments (${(fs.statSync(out).size / 1024).toFixed(0)} KB) to ${out}`);
