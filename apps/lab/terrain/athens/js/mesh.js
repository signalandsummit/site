// Three.js geometry and materials: terrain, buildings, trees, bridges, sky.
import * as THREE from 'three';
import { world, groundAt } from './data.js';
import { seasons } from './paint.js';
export const U = { night: { value: 0 }, sky: { value: new THREE.Color(.6, .75, .9) }, sun: { value: new THREE.Vector3(0, 1, 0) }, photo: { value: 0 }, bare: { value: 0 }, snow: { value: 0 } };
const inject = (m, v, f, extra = {}) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, U, extra); s.vertexShader = v(s.vertexShader); s.fragmentShader = f(s.fragmentShader); }; return m; };
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
const world3 = s => s.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 w4=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw4=instanceMatrix*w4;\n#endif\nvW=(modelMatrix*w4).xyz;');

/* ---------- ground ---------- */
export function groundMaterial(map, wide) {
  return inject(new THREE.MeshLambertMaterial({ map }), world3, f => f.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform vec3 sky,sun;uniform float photo,night;' + NOISE)
    .replace('#include <map_fragment>', `#include <map_fragment>
      if(photo>.5) diffuseColor.rgb*=.78;
      float wet=photo>.5?0.:smoothstep(.10,.2,diffuseColor.b-diffuseColor.r)*step(diffuseColor.g*1.1,diffuseColor.b);
      if(photo<.5) diffuseColor.rgb*=.95+.1*vn(vW.xz*.35)*vn(vW.xz*.045+7.);${wide ? 'if(photo<.5){float gw=smoothstep(.0,.05,diffuseColor.g-diffuseColor.b)*(1.-smoothstep(.16,.3,diffuseColor.g));diffuseColor.rgb*=mix(1.,.72+.85*vn(vW.xz*.085)*(.55+.9*vn(vW.xz*.021)),gw);}' : ''}`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if(night>.02){float hi=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),lo=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));totalEmissiveRadiance+=vec3(1.,.68,.36)*.11*night*(1.-smoothstep(.05,.12,hi-lo))*smoothstep(.08,.14,hi)*(.45+.8*vn(vW.xz*.05));}`)
    .replace('#include <opaque_fragment>', `if(wet>.01){vec3 V=normalize(cameraPosition-vW);vec3 N=normalize(vec3((vn(vW.xz*.55)-.5)*.10,1.,(vn(vW.xz*.55+31.)-.5)*.10));float F=.06+.94*pow(1.-max(dot(N,V),0.),4.);
      vec3 c=mix(outgoingLight*.75,sky*(1.-.8*night),clamp(F+.18,0.,1.));c+=vec3(1.,.93,.8)*pow(max(dot(reflect(-sun,N),V),0.),180.)*1.2*(1.-night);outgoingLight=mix(outgoingLight,c,wet);}
      #include <opaque_fragment>`));
}
const grids = new Map();
function gridIndex(n) { // n cells a side plus a skirt that hides cracks between levels of detail
  if (grids.has(n)) return grids.get(n);
  const m = n + 1, I = [], a = (r, c) => r * m + c; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) I.push(a(r, c), a(r, c + 1), a(r + 1, c), a(r + 1, c), a(r, c + 1), a(r + 1, c + 1));
  const o = m * m, e = [[], [], [], []]; for (let k = 0; k < m; k++) { e[0].push(a(0, k)); e[1].push(a(k, n)); e[2].push(a(n, n - k)); e[3].push(a(n - k, 0)); }
  e.forEach((l, q) => { for (let k = 0; k < n; k++) { const t = l[k], u = l[k + 1], T = o + q * m + k, V = T + 1; I.push(t, T, u, u, T, V); } });
  const g = { index: new THREE.BufferAttribute(new Uint32Array(I), 1), edges: e }; grids.set(n, g); return g;
}
export function tileGeometry(s, a, b, step) {
  const M = 128 / step, m = M + 1, hs = world.m.hs, N = s.N, H = s.H, G = gridIndex(M), P = new Float32Array((m * m + 4 * m) * 3), Q = new Float32Array(P.length), T = new Float32Array((m * m + 4 * m) * 2);
  const x0 = s.x + a * 512, n0 = s.n + b * 512, c0 = a * 128, r0 = b * 128, hh = (r, c) => H[Math.max(0, Math.min(N - 1, r)) * N + Math.max(0, Math.min(N - 1, c))];
  for (let r = 0, k = 0; r < m; r++) for (let c = 0; c < m; c++, k++) { const R = r0 + r * step, C = c0 + c * step, y = hh(R, C); P[k * 3] = c * step * hs; P[k * 3 + 1] = y; P[k * 3 + 2] = -r * step * hs;
    const gx = (hh(R, C + 1) - hh(R, C - 1)) / (2 * hs), gy = (hh(R + 1, C) - hh(R - 1, C)) / (2 * hs), l = 1 / Math.hypot(gx, gy, 1); Q[k * 3] = -gx * l; Q[k * 3 + 1] = l; Q[k * 3 + 2] = gy * l; T[k * 2] = c / M; T[k * 2 + 1] = r / M; }
  G.edges.forEach((l, q) => l.forEach((v, i) => { const k = m * m + q * m + i; for (let d = 0; d < 3; d++) { P[k * 3 + d] = P[v * 3 + d]; Q[k * 3 + d] = Q[v * 3 + d]; } P[k * 3 + 1] -= 3 + step * 2; T[k * 2] = T[v * 2]; T[k * 2 + 1] = T[v * 2 + 1]; }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); g.setIndex(G.index); g.computeBoundingSphere(); g.userData = { x0, n0 }; return g;
}

/* ---------- buildings ---------- */
const HOUSE = [0xe9e6dd, 0xdcd6c6, 0xcfd3cf, 0xb9c3c6, 0xd9c9a8, 0xa9b3a0, 0xf0eee8, 0xc2b8a8, 0x9c5a48, 0x8fa0ab, 0xe4d9b8, 0xb7a58d, 0xa6654f, 0xf1efe9];
const BRICK = [0xa8705c, 0xb07a64, 0x9c6454, 0xb38570], UP = [0xa66e5b, 0xb5826b, 0xc2aa8e, 0x9a6252, 0xcfc2aa, 0x8f5f52, 0xbf987f], BIG = [0xd8d2c4, 0xc9c5bb, 0xbfae95, 0xdedbd2, 0xb58f77], PLAIN = [0xd6d3ca, 0xc4c2ba, 0xb5b0a4, 0xe2dfd6];
const wallOf = (b, r) => { const L = b.kind === 1 ? BRICK : b.kind === 2 ? UP : b.kind === 3 ? BIG : b.kind === 8 ? [...BRICK, ...HOUSE.slice(0, 5)] : b.kind === 5 ? [0x9c5a48, 0xe9e6dd, 0xb8a68e] : b.kind === 4 || b.kind === 6 ? PLAIN : b.kind === 9 ? [0xb9bab6] : HOUSE; return L[Math.floor(r * L.length)]; };
const SP = [3.3, 2.9, 2.5, 5, 9e9, 4.2, 9e9, 9e9, 3.1, 9e9];
export function buildingMaterial() {
  return inject(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), v => world3(v).replace('#include <common>', '#include <common>\nattribute vec4 aF;varying vec4 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=aF;'),
    f => f.replace('#include <common>', '#include <common>\nvarying vec4 vF;varying vec3 vW;uniform float night,snow;uniform vec3 sky;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 glow=vec3(0.);float K=floor(vF.w+.001),sd=fract(vF.w);
      if(vF.z>0.){
        float fh=K==1.?3.7:K==2.?4.:K==5.?6.5:K==3.?4.2:2.9,y=vF.y,H=vF.z;
        diffuseColor.rgb*=.93+.12*vn(vec2(vW.x+vW.z,vW.y)*.8);
        diffuseColor.rgb*=smoothstep(-.5,1.6,y)*.18+.82;
        if(K==1.||K==2.||K==8.){float t=smoothstep(H-.75,H-.65,y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.75,.68),t*.8);}
        if(K==1.) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.58,.52),1.-smoothstep(.9,1.,y));
        float fl=floor((y-.4)/fh),fy=fract((y-.4)/fh);vec2 c=vec2(vF.x,fy);float aw=fwidth(vF.x),ah=fwidth(y)/fh;
        float shop=K==2.&&fl<1.?1.:0.;vec4 r=shop>.5?vec4(.07,.93,.1,.74):K==1.?vec4(.3,.7,.24,.76):K==5.?vec4(.32,.68,.2,.85):K==3.?vec4(.1,.9,.28,.66):vec4(.31,.69,.3,.78);
        float has=step(.0,vF.x)*step(-.001,fl)*step((fl+r.w)*fh+.4,H-.2);
        float cx=fract(vF.x),wx=smoothstep(r.x-aw,r.x+aw,cx)*(1.-smoothstep(r.y-aw,r.y+aw,cx)),wy=smoothstep(r.z-ah,r.z+ah,fy)*(1.-smoothstep(r.w-ah,r.w+ah,fy));
        float avg=(r.y-r.x)*(r.w-r.z),far=smoothstep(.3,.8,max(aw,ah)),w=mix(wx*wy,avg,far)*has;
        float ox=smoothstep(r.x-.07-aw,r.x-.07+aw,cx)*(1.-smoothstep(r.y+.07-aw,r.y+.07+aw,cx))*smoothstep(r.z-.05-ah,r.z-.05+ah,fy)*(1.-smoothstep(r.w+.04-ah,r.w+.04+ah,fy))*has*(1.-far);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.85,.81),ox*(1.-wx*wy)*.85);
        vec2 id=vec2(floor(vF.x)+floor(vW.x*.09+vW.z*.07)*3.,fl+sd*91.);float on=step(K==3.||shop>.5?.35:.56,h21(id));on=mix(on,.42,far);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.13,.17,.2),sky*.42,.45),w);
        glow=mix(vec3(1.,.72,.38),vec3(1.,.86,.62),h21(id+3.))*w*on*night*1.15;
      } else {
        diffuseColor.rgb*=.92+.14*vn(vW.xz*1.3);
        if(vF.y>.5) diffuseColor.rgb*=.95+.08*step(.5,fract(vW.y*2.6))*(1.-smoothstep(.2,.6,fwidth(vW.y*2.6)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.92,.94),snow*.72);
      }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glow;'));
}
const c1 = new THREE.Color(), c2 = new THREE.Color();
export function buildingGeometry(s) {
  let nt = 0; for (const b of s.bld) for (const p of b.parts) { nt += p[3].length / 3; for (const r of p[1]) nt += r * 2; }
  const P = new Float32Array(nt * 9), N = new Int8Array(nt * 9), C = new Uint8Array(nt * 9), F = new Float32Array(nt * 12), first = new Uint32Array(s.bld.length + 1); let k = 0;
  const put = (x, y, z, nx, ny, nz, c, a, b, h, w) => { const i = k * 3; P[i] = x; P[i + 1] = y; P[i + 2] = z; N[i] = nx * 127; N[i + 1] = ny * 127; N[i + 2] = nz * 127; C[i] = c.r * 255; C[i + 1] = c.g * 255; C[i + 2] = c.b * 255; const j = k * 4; F[j] = a; F[j + 1] = b; F[j + 2] = h; F[j + 3] = w; k++; };
  s.bld.forEach((b, bi) => {
    first[bi] = k / 3; const q0 = b.parts[0][2], sd = Math.abs(Math.sin(q0[0] * 12.9898 + q0[1] * 78.233) * 43758.5453) % 1, kd = b.kind + Math.min(.98, sd);
    c1.setHex(wallOf(b, sd)); const pitched = b.shape !== 'flat';
    let R = b.roof >> 16, G = b.roof >> 8 & 255, B = b.roof & 255; const m = (R + G + B) / 3; R = m + (R - m) * .95 + 5; G = m + (G - m) * .9 + 3; B = m + (B - m) * .7; const dk = pitched ? .98 : .93; c2.setRGB(Math.max(0, Math.min(1, R / 255 * dk)), Math.max(0, Math.min(1, G / 255 * dk)), Math.max(0, Math.min(1, B / 255 * dk)), THREE.SRGBColorSpace);
    b.parts.forEach((p, pi) => {
      const v = p[2], X = i => s.x + v[i * 3] / 10, Y = i => s.n + v[i * 3 + 1] / 10, Z = i => s.base + v[i * 3 + 2] / 10; let base = s.base + p[0] / 10; if (b.kind === 7) base = Math.max(base, Z(0) - .5);
      let o = 0; p[1].forEach(n => { for (let i = 0; i < n; i++) { const a = o + i, c = o + (i + 1) % n, dx = X(c) - X(a), dy = Y(c) - Y(a), L = Math.hypot(dx, dy) || 1, nx = dy / L, nz = dx / L, h = Math.min(Z(a), Z(c)) - base - (pi ? 0 : 1.2), cells = Math.floor(L / SP[b.kind] + .25), u0 = cells ? 0 : -9, u1 = cells || -9, by = pi ? 0 : -1.2, tw = Z(a) - base + by, tc = Z(c) - base + by, W = pi ? Math.min(h, 2) : Math.max(.1, h);
          put(X(a), base, -Y(a), nx, 0, nz, c1, u0, by, W, kd); put(X(c), base, -Y(c), nx, 0, nz, c1, u1, by, W, kd); put(X(c), Z(c), -Y(c), nx, 0, nz, c1, u1, tc, W, kd);
          put(X(a), base, -Y(a), nx, 0, nz, c1, u0, by, W, kd); put(X(c), Z(c), -Y(c), nx, 0, nz, c1, u1, tc, W, kd); put(X(a), Z(a), -Y(a), nx, 0, nz, c1, u0, tw, W, kd); } o += n; });
      for (let i = 0; i < p[3].length; i += 3) { let a = p[3][i], c = p[3][i + 1], d = p[3][i + 2]; const ux = X(c) - X(a), uy = Z(c) - Z(a), uz = Y(a) - Y(c), wx = X(d) - X(a), wy = Z(d) - Z(a), wz = Y(a) - Y(d); let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; [c, d] = [d, c]; } const l = Math.hypot(nx, ny, nz) || 1, sl = ny / l < .985 ? 1 : 0;
        for (const e of [a, c, d]) put(X(e), Z(e), -Y(e), nx / l, ny / l, nz / l, c2, 0, sl, -1, kd); }
    });
  }); first[s.bld.length] = k / 3; s.first = first;
  const g = new THREE.BufferGeometry(), n = k; g.setAttribute('position', new THREE.BufferAttribute(P.subarray(0, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N.subarray(0, n * 3), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(C.subarray(0, n * 3), 3, true)); g.setAttribute('aF', new THREE.BufferAttribute(F.subarray(0, n * 4), 4)); g.computeBoundingSphere(); return g;
}

/* ---------- trees ---------- */
function crown(detail, trunk) { // unit tree: height 1, crown radius 1
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, P = [], N = [], T = [];
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const j = detail ? 1 + .16 * Math.sin(x * 7 + y * 5) * Math.cos(z * 6 - y * 4) : 1.06; N.push(x, y * .8 + .25, z); P.push(x * j * (y < 0 ? 1 : 1 - y * .12), (detail ? .63 : .6) + y * j * (detail ? .37 : .4), z * j * (y < 0 ? 1 : 1 - y * .12)); T.push(1); }
  if (trunk) for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, b = (i + 1) / 5 * 6.283, r = .075, q = [[a, 0], [b, 0], [b, .5], [a, 0], [b, .5], [a, .5]]; for (const [t, y] of q) { P.push(Math.cos(t) * r, y, Math.sin(t) * r); N.push(Math.cos(t), 0, Math.sin(t)); T.push(0); } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('leaf', new THREE.Float32BufferAttribute(T, 1)); return o;
}
export const treeGeo = [crown(1, true), crown(0, false), new THREE.BufferGeometry().copy(crown(0, false))];
{ // farthest trees: an 8-sided crown
  const g = new THREE.OctahedronGeometry(1, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, .58 + p.getY(i) * .44); const n = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { n[i * 3] = p.getX(i) * .8; n[i * 3 + 1] = .7; n[i * 3 + 2] = p.getZ(i) * .8; } g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('leaf', new THREE.BufferAttribute(new Float32Array(p.count).fill(1), 1)); g.deleteAttribute('uv'); treeGeo[2] = g;
}
const pal = { value: [0, 1, 2, 3].map(() => new THREE.Color()) };
export const setTreeSeason = n => { seasons[n].tree.forEach((c, i) => pal.value[i].setRGB(...c)); U.bare.value = U.snow.value = n === 'winter' ? 1 : 0; };
export const treeMat = [1, 1.18, 1.55].map(grow => {
  const G = { grow: { value: grow }, pal }, head = '#include <common>\nattribute float leaf;uniform float grow;varying float vL;varying float vR;varying vec3 vO;', body = '#include <begin_vertex>\nvL=leaf;vO=position*vec3(4.,6.,4.);vR=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);transformed.xz*=grow;', cut = 'if(bare>.5&&vL>.5&&vR<.86){vec3 q=floor(vO*3.2);if(fract(sin(dot(q,vec3(12.98,78.23,37.7))+vR*9.)*43758.5)>.42)discard;}';
  const m = inject(new THREE.MeshLambertMaterial(), v => world3(v.replace('#include <common>', head).replace('#include <begin_vertex>', body)),
    f => f.replace('#include <common>', '#include <common>\nvarying float vL,vR;varying vec3 vO,vW;uniform vec3 pal[4];uniform float bare;' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>\n${cut}
      float t=vR/.86*3.;vec3 c=vR>.86?pal[3]:t<1.?mix(pal[0],pal[1],t):t<2.?mix(pal[1],pal[2],t-1.):mix(pal[2],pal[0],t-2.);c*=.72+.5*vn(vO.xz*1.7+vO.y+vR*40.)+.12*(vO.y-3.6)*.3;diffuseColor.rgb=vL>.5?c:vec3(.23,.18,.13);`), G);
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); inject(d, v => v.replace('#include <common>', head).replace('#include <begin_vertex>', body), f => f.replace('#include <common>', '#include <common>\nvarying float vL,vR;varying vec3 vO;uniform float bare;').replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\n' + cut), G);
  m.userData.depth = d; return m;
});
export function treeSet(s, a, b) { // one 512 m tile of trees, street trees first
  const T = s.tr, L = []; for (let i = 0; i < T.length; i += 5) { const x = (T[i] | (T[i + 1] & 15) << 8) / 4, n = (T[i + 1] >> 4 | T[i + 2] << 4) / 4; if ((x >= 512 ? 1 : 0) === a && (n >= 512 ? 1 : 0) === b) L.push(x + s.x, n + s.n, T[i + 3] / 5, T[i + 4] / 30); }
  const n = L.length / 4; if (!n) return null; const M = new Float32Array(n * 16); let lo = 1e9, hi = 0;
  for (let i = 0; i < n; i++) { const x = L[i * 4], y = L[i * 4 + 1], h = L[i * 4 + 2], r = L[i * 4 + 3], g = groundAt(x, y) - .2, t = (x * 7.3 + y * 3.1) % 6.28, c = Math.cos(t) * r, q = Math.sin(t) * r; M[i * 16] = c; M[i * 16 + 2] = -q; M[i * 16 + 5] = h; M[i * 16 + 8] = q; M[i * 16 + 10] = c; M[i * 16 + 12] = x; M[i * 16 + 13] = g; M[i * 16 + 14] = -y; M[i * 16 + 15] = 1; lo = Math.min(lo, g); hi = Math.max(hi, g + h); }
  const attr = new THREE.InstancedBufferAttribute(M, 16), m = new THREE.InstancedMesh(treeGeo[2], treeMat[2], n); m.instanceMatrix = attr; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(s.x + a * 512 + 256, (lo + hi) / 2, -(s.n + b * 512 + 256)), 380 + (hi - lo) / 2); m.matrixAutoUpdate = false; m.userData.n = n; return m;
}

export function hillTrees() { // woods just outside the built area, in 2 km blocks, so the detailed part doesn't end at a hard edge
  const o = world.around, S = world.S, G = 27, B = 2048, blocks = new Map(), near = (x, n) => { let d = 1e9; for (const s of world.list) d = Math.min(d, Math.hypot(Math.max(0, Math.abs(x - s.x - S / 2) - S / 2), Math.max(0, Math.abs(n - s.n - S / 2) - S / 2))); return d; };
  let sd = 5; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (let y = o.y; y < o.y + o.hgt; y += G) for (let x = o.x; x < o.x + o.w; x += G) { const X = x + rnd() * G, N = y + rnd() * G, k = rnd(); if (world.has.has(Math.floor(X / S) + '_' + Math.floor(N / S)) || !o.wood((X - o.x) / o.w, (N - o.y) / o.hgt)) continue; const d = near(X, N); if (d > 1500 * Math.sqrt(k)) continue; const id = Math.floor(X / B) + '_' + Math.floor(N / B); if (!blocks.has(id)) blocks.set(id, []); blocks.get(id).push(X, N, 17 + rnd() * 9, 7.5 + rnd() * 3.5); }
  return [...blocks.values()].map(L => { const n = L.length / 4, m = new THREE.InstancedMesh(treeGeo[2], treeMat[2], n), A = m.instanceMatrix.array; for (let i = 0; i < n; i++) { const r = L[i * 4 + 3], t = i % 6, c = Math.cos(t) * r, q = Math.sin(t) * r; A.set([c, 0, -q, 0, 0, L[i * 4 + 2], 0, 0, q, 0, c, 0, L[i * 4], groundAt(L[i * 4], L[i * 4 + 1]) - 1, -L[i * 4 + 1], 1], i * 16); } m.computeBoundingSphere(); m.matrixAutoUpdate = false; return m; });
}

/* ---------- bridges ---------- */
export function bridgeMesh() {
  const P = [], C = [], tri = (c, ...v) => { for (const q of v) { P.push(q[0], q[1], q[2]); C.push(...c); } }, quad = (c, a, b, d, e) => tri(c, a, b, d, a, d, e);
  const road = [.165, .17, .175], walk = [.55, .53, .48], conc = [.52, .51, .47], br = [.30, .13, .09];
  for (const b of world.bridges) { const p = b.p, n = p.length, w = b.w / 2 + (b.c < 5 ? .5 : .2), top = b.brick ? br : b.c < 6 ? road : walk, L = [], R = [];
    for (let i = 0; i < n; i++) { const A = p[Math.max(0, i - 1)], B = p[Math.min(n - 1, i + 1)], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / l, nn = (B[0] - A[0]) / l; L.push([p[i][0] + nx * w, p[i][2] + .12, -(p[i][1] + nn * w)]); R.push([p[i][0] - nx * w, p[i][2] + .12, -(p[i][1] - nn * w)]); }
    const dn = (v, d) => [v[0], v[1] - d, v[2]], up = (v, d) => [v[0], v[1] + d, v[2]], T = b.c < 6 ? 1.1 : .5;
    for (let i = 1; i < n; i++) { const a = L[i - 1], c = L[i], d = R[i], e = R[i - 1]; quad(top, a, e, d, c); quad(conc, dn(a, T), dn(c, T), dn(d, T), dn(e, T)); for (const [q, r] of [[a, c], [d, e]]) quad(conc, dn(q, T), dn(r, T), up(r, .85), up(q, .85));
      if (i % 5 === 0 && b.c < 6) { const g = groundAt(p[i][0], p[i][1]), y = p[i][2] - T; if (y - g > 3) { const x = p[i][0], z = -p[i][1], k = .7; for (const o of [-.55, .55]) { const cx = x + (L[i][0] - x) * o, cz = z + (L[i][2] - z) * o; for (const [q, r] of [[[-k, -k], [k, -k]], [[k, -k], [k, k]], [[k, k], [-k, k]], [[-k, k], [-k, -k]]]) quad(conc, [cx + q[0], g - 1, cz + q[1]], [cx + r[0], g - 1, cz + r[1]], [cx + r[0], y, cz + r[1]], [cx + q[0], y, cz + q[1]]); } } } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; return m;
}

/* ---------- surrounding hills ---------- */
export function aroundMeshes(mat) {
  const o = world.around, S = world.S, R = o.res, X = i => o.x + i * R, Y = j => o.y + j * R, P = new Float32Array(o.nx * o.ny * 3), T = new Float32Array(o.nx * o.ny * 2);
  const built = (x, n) => world.has.has(Math.floor(x / S) + '_' + Math.floor(n / S)), all = (x, n) => built(x - 1, n - 1) && built(x + 1, n - 1) && built(x - 1, n + 1) && built(x + 1, n + 1), any = (x, n) => built(x - 1, n - 1) || built(x + 1, n - 1) || built(x - 1, n + 1) || built(x + 1, n + 1);
  for (let j = 0, k = 0; j < o.ny; j++) for (let i = 0; i < o.nx; i++, k++) { const x = X(i), n = Y(j), w = !any(x, n) && o.wood && o.wood(i * R / o.w, j * R / o.hgt) ? 7 + 5 * Math.abs(Math.sin(i * 12.9 + j * 78.2)) : 0; P[k * 3] = x; P[k * 3 + 1] = o.h[k] + w - (all(x, n) ? 7 : 0); P[k * 3 + 2] = -n; T[k * 2] = (x - o.x) / o.w; T[k * 2 + 1] = (n - o.y) / o.hgt; }
  const pos = new THREE.BufferAttribute(P, 3), uv = new THREE.BufferAttribute(T, 2), out = [], inner = new Map();
  for (let j = 0; j < o.ny - 1; j++) for (let i = 0; i < o.nx - 1; i++) { const a = j * o.nx + i, q = [a, a + 1, a + o.nx, a + o.nx, a + 1, a + o.nx + 1], x = X(i) + R / 2, n = Y(j) + R / 2; if (built(x, n)) { const id = Math.floor(x / S) + '_' + Math.floor(n / S); if (!inner.has(id)) inner.set(id, []); inner.get(id).push(...q); } else out.push(...q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', pos); g.setAttribute('uv', uv); g.setIndex(out.concat(...inner.values())); g.computeVertexNormals(); const nor = g.attributes.normal; g.setIndex(out);
  const mesh = new THREE.Mesh(g, mat), patches = new Map(); for (const [id, I] of inner) { const h = new THREE.BufferGeometry(); h.setAttribute('position', pos); h.setAttribute('uv', uv); h.setAttribute('normal', nor); h.setIndex(I); const m = new THREE.Mesh(h, mat); const s = world.has.get(id); h.boundingSphere = new THREE.Sphere(new THREE.Vector3(s.x + S / 2, 220, -s.n - S / 2), 800); patches.set(id, m); }
  return { mesh, patches };
}

/* ---------- sky ---------- */
export const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: U.sun, night: U.night, glow: { value: new THREE.Color() } },
  vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: NOISE + `varying vec3 d;uniform vec3 top,low,sun,glow;uniform float night;void main(){vec3 v=normalize(d);float h=max(v.y,0.);vec3 c=mix(low,top,pow(h,.55));float s=max(dot(v,sun),0.);c+=glow*(pow(s,6.)*.35+pow(s,900.)*4.);
    float cl=smoothstep(.55,.85,vn(v.xz/(h+.18)*1.6+3.)*.6+vn(v.xz/(h+.18)*4.2)*.4);c=mix(c,mix(vec3(1.),low,.35)*(1.-night*.93),cl*smoothstep(.02,.25,h)*.5);
    vec2 g=v.xz/(v.y+.3)*90.;c+=vec3(.9)*step(.993,h21(floor(g)))*smoothstep(.45,.1,length(fract(g)-.5))*night*smoothstep(.02,.3,h);gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` });
