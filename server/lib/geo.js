// Location helpers for the details drawer, using OpenStreetMap services. Results are cached per permit (permit_geo).
//   GEO_LOOKUPS=off      disable all outside calls (tests)
//   NOMINATIM_URL        geocoder base, default https://nominatim.openstreetmap.org
//   OVERPASS_URL         road data, default https://overpass-api.de/api/interpreter
// Only the public permit address is sent. Nominatim asks for at most 1 request per second and an identifying User-Agent.
import fs from 'node:fs';

const UA = () => `PermitPulse-Ontario/0.1 (+${process.env.APP_URL || 'https://permitpulse-ontario.onrender.com'})`;
export const geoEnabled = () => process.env.GEO_LOOKUPS !== 'off';

let lastGeocode = 0;
export async function geocode(address, city) {
  const wait = lastGeocode + 1100 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastGeocode = Date.now();
  const base = (process.env.NOMINATIM_URL || 'https://nominatim.openstreetmap.org').replace(/\/$/, '');
  const q = new URLSearchParams({ format: 'json', limit: '1', countrycodes: 'ca', q: `${address}, ${city}, Ontario` });
  const res = await fetch(`${base}/search?${q}`, { headers: { 'User-Agent': UA(), Accept: 'application/json' }, signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`Geocoder HTTP ${res.status}`);
  const hit = (await res.json())[0];
  if (!hit) return null;
  const lat = Number(hit.lat), lng = Number(hit.lon);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

// The GTA concession grid is tilted ~16° from true east-west (Steeles, 16th Ave, Hwy 7 rise toward the east).
const GRID_TILT = 16;
const SECONDARY_PENALTY = 1.4;

const ABBR = [[/\bAvenue\b/g, 'Ave'], [/\bStreet\b/g, 'St'], [/\bRoad\b/g, 'Rd'], [/\bDrive\b/g, 'Dr'], [/\bBoulevard\b/g, 'Blvd'],
  [/\bParkway\b/g, 'Pkwy'], [/\bCrescent\b/g, 'Cres'], [/\bHighway\b/g, 'Hwy'], [/\bEast\b/g, 'E'], [/\bWest\b/g, 'W'], [/\bNorth\b/g, 'N'], [/\bSouth\b(?= *$)/g, 'S']];
const short = (s) => ABBR.reduce((t, [re, r]) => t.replace(re, r), s);

/** Nearest north-south and east-west arterials around a point, and which corner of that intersection the point is on. */
export function intersectionFromWays(lat, lng, ways) {
  const kx = 111320 * Math.cos((lat * Math.PI) / 180), ky = 110540;
  const xy = (g) => [(g.lon - lng) * kx, (g.lat - lat) * ky];
  const best = {};
  for (const w of ways) {
    const name = w.tags?.name;
    if (!name || !Array.isArray(w.geometry) || w.geometry.length < 2) continue;
    for (let i = 1; i < w.geometry.length; i++) {
      const [ax, ay] = xy(w.geometry[i - 1]), [bx, by] = xy(w.geometry[i]);
      const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
      if (!len2) continue;
      const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2));
      const cx = ax + t * dx, cy = ay + t * dy; // nearest point on the road; the permit is at the origin
      const dist = Math.hypot(cx, cy);
      const ang = ((((Math.atan2(dy, dx) * 180) / Math.PI - GRID_TILT) % 180) + 180) % 180;
      const axis = ang < 45 || ang >= 135 ? 'ew' : 'ns';
      // Orient the segment north (ns) or east (ew), then the cross product tells which side the point is on.
      let [vx, vy] = [dx, dy];
      if ((axis === 'ns' && vy < 0) || (axis === 'ew' && vx < 0)) { vx = -vx; vy = -vy; }
      const cross = vx * -cy - vy * -cx;
      const side = axis === 'ns' ? (cross < 0 ? 'east' : 'west') : (cross > 0 ? 'north' : 'south');
      // Contractors navigate by the big concession roads, so a secondary road has to be much closer to win.
      const score = dist * (w.tags.highway === 'secondary' ? SECONDARY_PENALTY : 1);
      const cur = best[name];
      if (!cur || score < cur.score) best[name] = { name, dist, score, axis, side };
    }
  }
  const roads = Object.values(best).sort((a, b) => a.score - b.score);
  const ns = roads.find((r) => r.axis === 'ns'), ew = roads.find((r) => r.axis === 'ew');
  if (!ns && !ew) return null;
  if (!ns || !ew) {
    const r = ns || ew;
    return { label: `On or near ${short(r.name)}`, roads: [r.name], distance_m: Math.round(r.dist) };
  }
  const corner = `${ew.side === 'north' ? 'North' : 'South'}-${ns.side}`;
  const distance = Math.round(Math.hypot(ns.dist, ew.dist) / 50) * 50;
  return {
    label: `${corner} of ${short(ns.name)} & ${short(ew.name)}`,
    roads: [ns.name, ew.name],
    distance_m: distance,
  };
}

// Public Overpass servers are often busy, so try a few in turn.
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];

// Local road extract (server/scripts/extract-arterials.js), indexed into ~2 km cells so a lookup checks a few hundred segments.
let local;
const CELL = 0.02;
const cellKey = (lat, lng) => `${Math.floor(lat / CELL)}:${Math.floor(lng / CELL)}`;
function loadLocal() {
  if (local !== undefined) return local;
  try {
    const file = new URL('../data/arterials.json', import.meta.url);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const cells = new Map();
    data.ways.forEach((w, i) => {
      for (const k of new Set(w.g.map(([la, ln]) => cellKey(la, ln)))) (cells.get(k) || cells.set(k, []).get(k)).push(i);
    });
    local = { bbox: data.bbox, ways: data.ways, cells };
  } catch { local = null; }
  return local;
}

function localIntersection(lat, lng) {
  const L = loadLocal();
  if (!L) return undefined;
  const [s, w, n, e] = L.bbox;
  if (lat < s || lat > n || lng < w || lng > e) return undefined;
  const ids = new Set();
  const [cy, cx] = [Math.floor(lat / CELL), Math.floor(lng / CELL)];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) for (const i of L.cells.get(`${cy + dy}:${cx + dx}`) || []) ids.add(i);
  const ways = [...ids].map((i) => ({ tags: { name: L.ways[i].n, highway: L.ways[i].c === 2 ? 'secondary' : 'primary' }, geometry: L.ways[i].g.map(([la, ln]) => ({ lat: la, lon: ln })) }));
  return intersectionFromWays(lat, lng, ways);
}

export async function nearestIntersection(lat, lng) {
  const hit = localIntersection(lat, lng);
  if (hit !== undefined) return hit;
  const query = `[out:json][timeout:15];way(around:2000,${lat},${lng})["highway"~"^(trunk|primary|secondary)$"]["name"];out geom;`;
  let last;
  for (const url of process.env.OVERPASS_URL ? [process.env.OVERPASS_URL] : OVERPASS) {
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'User-Agent': UA(), 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`, signal: AbortSignal.timeout(12000) });
      if (!res.ok) throw new Error(`Overpass HTTP ${res.status}`);
      const j = await res.json();
      return intersectionFromWays(lat, lng, (j.elements || []).filter((e) => e.type === 'way'));
    } catch (e) { last = e; }
  }
  throw last;
}
