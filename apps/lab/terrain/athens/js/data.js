// Loading and decoding the map sectors, plus height lookups shared by everything else.
export const world = { m: null, around: null, sectors: new Map(), bridges: [], names: [] };
export const key = (i, j) => i + '_' + j;
const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
export const getJSON = async p => { const r = await fetch('data/' + p); if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); };
const image = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('image')); i.src = u; });
export const loadImage = p => image('data/' + p);
export const imageFrom = async b => { const u = URL.createObjectURL(new Blob([b], { type: 'image/png' })); try { return await image(u); } finally { URL.revokeObjectURL(u); } };

// Coordinates: x = metres east, n = metres north of the map origin. In the 3D scene z = -n.
export async function loadStart() {
  const [m, a, br, nm] = await Promise.all([getJSON('manifest.json'), getJSON('around.json'), getJSON('bridges.json'), getJSON('names.json')]);
  world.m = m; world.names = nm; world.S = m.sector;
  a.h = new Float32Array(new Int16Array(bytes(a.z).buffer)).map(v => v / 10); world.around = a;
  world.bridges = br.map(b => { const c = b[4], p = []; for (let i = 0; i < c.length; i += 3) p.push([c[i] / 10, c[i + 1] / 10, c[i + 2] / 10]); return { c: b[0], w: b[1] / 10, brick: b[2] === 1, oneway: b[3], p, name: b[5] }; });
  world.list = m.sectors.map(s => ({ i: s[0], j: s[1], x: s[0] * m.sector - m.origin[0], n: s[1] * m.sector - m.origin[1], hmax: s[3], count: s[4], trees: s[5] }));
  world.has = new Map(world.list.map(s => [key(s.x / m.sector, s.n / m.sector), s]));
}
const undelta = (c, k = 10) => { const p = new Float32Array(c.length); let x = 0, y = 0; for (let i = 0; i < c.length; i += 2) { x += c[i]; y += c[i + 1]; p[i] = x / k; p[i + 1] = y / k; } return p; };
export async function loadSector(s) {
  const d = await getJSON(`s/${key(s.i, s.j)}.json`), N = world.S / world.m.hs + 1;
  const dd = new Int16Array(bytes(d.h).buffer), H = new Float32Array(N * N), q = new Int32Array(N * N);
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) q[r * N + c] = dd[r * N + c] + (r ? q[(r - 1) * N + c] : 0);
  for (let r = 0; r < N; r++) for (let c = 0, t = 0; c < N; c++) { t += q[r * N + c]; H[r * N + c] = d.b + t / 20; }
  s.N = N; s.H = H; s.base = d.b; s.tr = bytes(d.tr); s.cov = bytes(d.cov);
  s.roads = d.rd.map(r => ({ c: r[0], w: r[1] / 10, s: r[2], f: r[3], ln: r[4], n: r[5], p: undelta(r[6]) }));
  s.areas = d.ar.map(a => ({ t: a[0], x: a[1], r: a[2].map(c => undelta(c)), f: a[3] ? undelta(a[3]) : null }));
  s.streams = d.st.map(c => undelta(c));
  s.bld = d.bld.map(b => ({ kind: b[0], roof: b[1], h: b[2], area: b[3], shape: b[4], est: b[5], name: b[6], addr: b[7], use: b[8], year: b[9], parts: b[10], s }));
  s.ready = true; return s;
}
export function groundAt(x, n) {
  const S = world.S, s = world.has.get(key(Math.floor(x / S), Math.floor(n / S)));
  if (s && s.H) {
    const g = world.m.hs, u = Math.min((x - s.x) / g, s.N - 1.001), v = Math.min((n - s.n) / g, s.N - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * s.N + i, H = s.H;
    return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + s.N] * (1 - a) + H[k + s.N + 1] * a) * b;
  }
  const o = world.around, u = Math.max(0, Math.min((x - o.x) / o.res, o.nx - 1.001)), v = Math.max(0, Math.min((n - o.y) / o.res, o.ny - 1.001)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * o.nx + i, H = o.h;
  return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + o.nx] * (1 - a) + H[k + o.nx + 1] * a) * b;
}
export const sectorAt = (x, n) => world.has.get(key(Math.floor(x / world.S), Math.floor(n / world.S)));
// Height to stand on: a bridge deck if one is just below, otherwise the ground.
export function standAt(x, n, y) {
  let g = groundAt(x, n);
  for (const b of world.bridges) {
    const q = b.p; if (Math.abs(q[0][0] - x) > 400 || Math.abs(q[0][1] - n) > 400) continue;
    for (let i = 1; i < q.length; i++) {
      const A = q[i - 1], B = q[i], dx = B[0] - A[0], dn = B[1] - A[1], L = dx * dx + dn * dn || 1, t = ((x - A[0]) * dx + (n - A[1]) * dn) / L;
      if (t < -.05 || t > 1.05) continue;
      if (Math.abs((x - A[0]) * dn - (n - A[1]) * dx) / Math.sqrt(L) > b.w / 2 + .6) continue;
      const z = A[2] + (B[2] - A[2]) * t; if (z > g && z < y + 1.6) g = z;
    }
  }
  return g;
}
export function inRing(p, x, n) { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > n) !== (p[j + 1] > n) && x < (p[j] - p[i]) * (n - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; }
export function ringOf(b) { if (!b.ring) { const q = b.parts[0], k = q[1][0], r = new Float32Array(k * 2); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < k; i++) { const x = r[i * 2] = q[2][i * 3] / 10 + b.s.x, y = r[i * 2 + 1] = q[2][i * 3 + 1] / 10 + b.s.n; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } b.ring = r; b.box = [x0, y0, x1, y1]; } return b.ring; }
export function buildingAt(x, n) { const s = sectorAt(x, n); if (!s || !s.bld) return null; for (const b of s.bld) { ringOf(b); if (x > b.box[0] && x < b.box[2] && n > b.box[1] && n < b.box[3] && b.kind !== 7 && inRing(b.ring, x, n)) return b; } return null; }
export function nearestRoad(x, n, max = 2, reach = 1e9) { // walkable or drivable street closest to a point
  let best = null; const S = world.S;
  for (const s of world.list) { if (!s.ready || x < s.x - reach || n < s.n - reach || x > s.x + S + reach || n > s.n + S + reach) continue; if (Math.hypot(x - s.x - S / 2, n - s.n - S / 2) > S * 1.2) continue;
    for (const r of s.roads) { if (max === 1 ? !r.n || r.c > 7 : r.c < 2 || r.c > 5) continue; const p = r.p;
      for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2] + s.x, an = p[i - 1] + s.n, dx = p[i] - p[i - 2], dn = p[i + 1] - p[i - 1], t = Math.max(0, Math.min(1, ((x - ax) * dx + (n - an) * dn) / (dx * dx + dn * dn || 1))), X = ax + dx * t, Y = an + dn * t, D = Math.hypot(X - x, Y - n), W = D + (max === 2 && !r.n ? 30 : 0); if (!best || W < best.w) best = { d: D, w: W, x: X, n: Y, dir: Math.atan2(dx, dn), name: r.n ? world.names[r.n - 1] : '', r }; } } }
  return best;
}
