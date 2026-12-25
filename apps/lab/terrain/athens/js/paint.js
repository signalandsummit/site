// Draws the ground of each 512 m tile (grass, water, streets, parking, sports fields) on a canvas.
import { imageFrom, key } from './data.js';
export const seasons = {
  summer: { g: [[141, 163, 104], [88, 110, 72], [186, 178, 134], [176, 174, 168]], tree: [[.20, .31, .13], [.29, .40, .18], [.15, .25, .12], [.36, .43, .22]], conifer: 0 },
  fall: { g: [[150, 156, 102], [134, 108, 74], [188, 170, 124], [176, 174, 168]], tree: [[.55, .27, .11], [.58, .43, .17], [.40, .17, .10], [.30, .33, .14]] },
  winter: { g: [[226, 231, 232], [196, 198, 196], [232, 234, 232], [198, 200, 202]], tree: [[.34, .29, .25], [.40, .35, .30], [.30, .26, .23], [.16, .25, .17]] }
};
const covers = new Map();
export async function cover(s, season) { // land cover: high 4 bits = class, low 4 bits = brightness from the aerial photo
  const id = key(s.i, s.j); let c = covers.get(id);
  if (!c) { const im = await imageFrom(s.cov), cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, 512, 512).data, a = new Uint8Array(512 * 512); for (let i = 0; i < a.length; i++) a[i] = d[i * 4]; c = { a, cv: {} }; covers.set(id, c); }
  if (!c.cv[season]) { c.cv = {}; c.cv[season] = tint(c.a, 512, 512, season); }
  return c.cv[season];
}
export function tint(a, w, h, season) {
  const P = seasons[season].g, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'), im = x.createImageData(w, h), o = im.data;
  for (let i = 0; i < a.length; i++) { const c = P[Math.min(3, a[i] >> 4)], l = .86 + ((a[i] & 15) - (a[i] >> 4 === 1 ? 4 : 7)) * (season === 'winter' ? .012 : .026); o[i * 4] = c[0] * l; o[i * 4 + 1] = c[1] * l; o[i * 4 + 2] = c[2] * l; o[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); return cv;
}
let brick;
function brickPattern(x) {
  if (!brick) { brick = document.createElement('canvas'); brick.width = 32; brick.height = 32; const b = brick.getContext('2d'); b.fillStyle = '#93796d'; b.fillRect(0, 0, 32, 32); for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) { const v = Math.random() * 26 - 13; b.fillStyle = `rgb(${156 + v},${108 + v * .8},${92 + v * .7})`; b.fillRect(c * 16 + (r % 2) * 8 + 1, r * 8 + 1, 14, 6.4); } }
  const p = x.createPattern(brick, 'repeat'); p.setTransform(new DOMMatrix().scale(1 / 32, 1 / 32)); return p;
}
export const WATER = '#587f90';
export function paint(s, a, b, px, season, base, photo) {
  const T = 512, cv = document.createElement('canvas'); cv.width = cv.height = px; const x = cv.getContext('2d'), k = px / T, snow = season === 'winter';
  x.imageSmoothingQuality = 'high';
  if (photo) { const q = photo.width / 2; x.drawImage(photo, a * q, (1 - b) * q, q, q, 0, 0, px, px); return cv; }
  x.drawImage(base, a * 256, (1 - b) * 256, 256, 256, 0, 0, px, px);
  x.setTransform(k, 0, 0, -k, -a * T * k, px + b * T * k); x.lineJoin = 'round'; x.lineCap = 'round';
  const X0 = a * T - 14, Y0 = b * T - 14, X1 = X0 + T + 28, Y1 = Y0 + T + 28;
  const path = p => { x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); };
  const near = p => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < p.length; i += 2) { if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i]; if (p[i + 1] < y0) y0 = p[i + 1]; if (p[i + 1] > y1) y1 = p[i + 1]; } return x0 < X1 && x1 > X0 && y0 < Y1 && y1 > Y0; };
  const shape = r => { x.beginPath(); for (const c of r) { path(c); x.closePath(); } };
  const asphalt = '#6f7274', lot = '#8a8c8c';
  const fills = [WATER, snow ? '#cfd6d0' : '#8a9a66', lot, snow ? '#dfe6e0' : '#86a767', '#a5573f', '#58b4cf', snow ? '#d9cfc0' : '#c9a878', snow ? '#e6eae8' : '#8fae66', snow ? '#e4e9e8' : '#8db062', '#b39a76', '#b9aea2'];
  const areas = s.areas.filter(o => near(o.r[0]));
  x.strokeStyle = WATER; x.lineWidth = 2.2; for (const p of s.streams) if (near(p)) { x.beginPath(); path(p); x.stroke(); }
  for (const o of areas) { shape(o.r);
    if (o.t === 4) { x.save(); x.clip(); x.fillStyle = fills[3]; x.fill(); x.beginPath(); path(o.r[0]); x.closePath(); x.strokeStyle = fills[4]; x.lineWidth = 18; x.stroke(); x.restore(); continue; }
    x.fillStyle = fills[o.t]; x.globalAlpha = o.t === 8 || o.t === 7 ? .55 : o.t === 3 && o.x === 5 ? .35 : 1; x.fill('evenodd'); x.globalAlpha = 1;
    if (o.t === 0) { x.strokeStyle = snow ? '#c3c8c2' : '#7f8a5c'; x.lineWidth = 1.5; x.stroke(); }
    if (px >= 512 && o.t === 3 && o.f && o.x) field(x, o, snow); }
  const rd = s.roads.filter(r => !(r.f & 1) && near(r.p));
  // stalls beside parking aisles
  if (px >= 1024) { x.lineCap = 'butt'; x.strokeStyle = '#d9dad6'; for (const r of rd) if (r.c === 5 && r.w === 6) { x.beginPath(); path(r.p); x.lineWidth = 16; x.setLineDash([.14, 2.56]); x.stroke(); } x.setLineDash([]); x.lineCap = 'round'; }
  const edge = snow ? '#b9bcba' : '#b7b4aa';
  for (const r of rd) if (r.c <= 4 && r.c !== 1) { x.beginPath(); path(r.p); x.lineWidth = r.w + .9; x.strokeStyle = edge; x.stroke(); }
  const col = r => r.s === 1 ? (px >= 1024 ? brickPattern(x) : '#9d7364') : r.s === 2 ? '#a89470' : r.c === 12 ? '#5f6264' : r.c <= 4 ? asphalt : r.c === 5 ? '#7e8181' : r.c === 6 ? '#a89470' : r.c === 7 ? '#77706c' : r.c === 9 ? '#a48f6c' : r.c === 10 ? '#b8b4ab' : '#cbc7bd';
  for (const c of [9, 6, 8, 11, 10, 5, 7, 12, 4, 3, 2, 1, 0]) for (const r of rd) if (r.c === c && !(r.f & 4)) { x.beginPath(); path(r.p); x.lineWidth = r.w; x.strokeStyle = col(r); x.stroke();
    if (c === 10 && px >= 1024) { x.lineCap = 'butt'; x.setLineDash([.12, .36]); x.strokeStyle = '#7d7a73'; x.stroke(); x.setLineDash([]); x.lineCap = 'round'; } }
  if (px >= 512) { x.lineCap = 'butt';
    for (const r of rd) { if (r.s || r.c > 3 && r.c !== 12) continue; x.beginPath(); path(r.p);
      if (r.c === 12) { x.setLineDash([36, 24]); x.lineWidth = .9; x.strokeStyle = '#eceee8'; x.stroke(); x.setLineDash([]); continue; }
      if (r.c <= 1) { x.lineWidth = r.w - 1.6; x.strokeStyle = '#d8d6c8'; x.stroke(); x.lineWidth = r.w - 2; x.strokeStyle = asphalt; x.stroke(); if (r.c === 0) { x.setLineDash([3, 9]); x.lineWidth = .16; x.strokeStyle = '#eceee8'; x.stroke(); x.setLineDash([]); } continue; }
      if (!(r.f & 2)) { if (r.ln >= 4) { x.setLineDash([3, 9]); x.lineWidth = r.w * .52 + .15; x.strokeStyle = '#e4e6e0'; x.stroke(); x.setLineDash([]); x.lineWidth = r.w * .52 - .15; x.strokeStyle = asphalt; x.stroke(); }
        x.lineWidth = .5; x.strokeStyle = '#d8ac3a'; x.stroke(); x.lineWidth = .18; x.strokeStyle = asphalt; x.stroke(); }
      else if (r.ln >= 2) { x.setLineDash([3, 9]); x.lineWidth = .16; x.strokeStyle = '#e4e6e0'; x.stroke(); x.setLineDash([]); } }
    x.setLineDash([.55, .6]); x.strokeStyle = '#e9eae4'; x.lineWidth = 2.6; for (const r of rd) if (r.f & 4) { x.beginPath(); path(r.p); x.stroke(); } x.setLineDash([]); }
  // soft contact shade around buildings
  x.lineCap = 'round'; for (const o of s.bld) { const q = o.parts[0], n = q[1][0], v = q[2]; if (v[0] / 10 < X0 - 90 || v[0] / 10 > X1 + 90 || v[1] / 10 < Y0 - 90 || v[1] / 10 > Y1 + 90) continue;
    x.beginPath(); x.moveTo(v[0] / 10, v[1] / 10); for (let i = 1; i < n; i++) x.lineTo(v[i * 3] / 10, v[i * 3 + 1] / 10); x.closePath(); x.strokeStyle = '#1a201c26'; x.lineWidth = 3; x.stroke(); x.lineWidth = 1.2; x.stroke(); x.fillStyle = '#5c5a55'; x.fill(); }
  return cv;
}
function field(x, o, snow) { // markings, laid out in the field's own rectangle
  const f = o.f, ax = f[2] - f[0], ay = f[3] - f[1], bx = f[4] - f[2], by = f[5] - f[3], A = Math.hypot(ax, ay), B = Math.hypot(bx, by); if (A < 8 || B < 8) return;
  const long = A >= B, L = Math.max(A, B), W = Math.min(A, B), u = long ? [ax / A, ay / A] : [bx / B, by / B], v = long ? [bx / B, by / B] : [ax / A, ay / A], ox = long ? f[0] : f[2], oy = long ? f[1] : f[3], vv = long ? v : [-v[0], -v[1]];
  const l = (a, b, c, d) => { x.moveTo(ox + u[0] * a + vv[0] * b, oy + u[1] * a + vv[1] * b); x.lineTo(ox + u[0] * c + vv[0] * d, oy + u[1] * c + vv[1] * d); }, box = (a, b, c, d) => { l(a, b, c, b); l(c, b, c, d); l(c, d, a, d); l(a, d, a, b); };
  x.strokeStyle = snow ? '#8fa08f' : '#f3f5ee'; x.lineWidth = o.x === 1 || o.x === 2 ? .28 : .12; x.beginPath();
  if (o.x === 1) { const y = L / 120; box(.6, .6, L - .6, W - .6); for (let i = 10; i <= 110; i += 5) l(i * y, .6, i * y, W - .6); }
  else if (o.x === 2) { box(1, 1, L - 1, W - 1); l(L / 2, 1, L / 2, W - 1); const c = [ox + u[0] * L / 2 + vv[0] * W / 2, oy + u[1] * L / 2 + vv[1] * W / 2], r = Math.min(9.1, W / 6); x.moveTo(c[0] + r, c[1]); x.arc(c[0], c[1], r, 0, 7); const q = Math.min(16, L / 6), h = Math.min(20, W * .3); box(1, W / 2 - h, q, W / 2 + h); box(L - q, W / 2 - h, L - 1, W / 2 + h); }
  else if (o.x === 3) { const a = L > 1.35 * W ? 1 : Math.max(1, Math.round(L / 17)); const court = (cx, cy, d, e) => { box(cx - d, cy - e, cx + d, cy + e); l(cx, cy - e - .8, cx, cy + e + .8); l(cx - 6.4, cy, cx + 6.4, cy); l(cx - 6.4, cy - 4.1, cx - 6.4, cy + 4.1); l(cx + 6.4, cy - 4.1, cx + 6.4, cy + 4.1); };
    if (W < 24 && L < 45) court(L / 2, W / 2, Math.min(11.9, L / 2 - 1), Math.min(5.5, W / 2 - 1)); else for (let i = 0; i < Math.max(1, Math.floor(L / 17)); i++) { const c = (i + .5) * L / Math.max(1, Math.floor(L / 17)), e = Math.min(11.9, W / 2 - 1); box(c - 5.5, W / 2 - e, c + 5.5, W / 2 + e); l(c - 6.2, W / 2, c + 6.2, W / 2); l(c, W / 2 - 6.4, c, W / 2 + 6.4); } }
  else if (o.x === 4 || o.x === 6) { box(.6, .6, L - .6, W - .6); l(L / 2, .6, L / 2, W - .6); }
  x.stroke();
}
