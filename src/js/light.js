// Light and color demo: colour loss with depth, a movable dive light, and refraction at the mask.
(function () {
  var root = document.getElementById('light-demo');
  if (!root || !window.LightModel) return;
  var LM = window.LightModel;
  var $ = function (s) { return root.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
  var NS = 'http://www.w3.org/2000/svg', DMAX = 40, FT = 3.3;   // 10 m = 33 ft, as on the other pages
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var st = { unit: 'm', water: 'clear', d: 0, on: false, x: 0.742, y: 0.835, dist: 4 };
  var LINE = { red: '#E8575A', orange: '#F08A3C', yellow: '#F2CB4E', green: '#5DB96B', blue: '#5B8DEF', violet: '#AE84E0' };

  function el(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function fmtD(m) { return st.unit === 'm' ? (+m.toFixed(1)) + ' m' : Math.round(m * FT) + ' ft'; }
  function enc(v) { v = Math.min(1, Math.max(0, v)); return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); }
  function css(c) { var m = Math.max(1, c[0], c[1], c[2]); return 'rgb(' + c.map(function (v) { return enc(v / m); }).join(',') + ')'; }
  function look(s, d) { var g = LM.gain(st.water, d); var c = LM.seen(s.refl, st.water, d).map(function (v, i) { return Math.max(0, v) * g[i]; }), l = LM.lum(c), k = d > 0 ? 0.86 : 1; return c.map(function (v) { return l + (v - l) * k; }); }
  function pct(v) { v *= 100; return v >= 1 ? Math.round(v) + '%' : 'under 1%'; }

  // ---------- Scene (WebGL) ----------
  var canvas = $('#light-canvas'), stage = $('#light-stage'), gl = null, U = {}, ready = false;
  var VS = 'attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  var FS = [
    'precision highp float;varying vec2 u;uniform sampler2D img,dst;uniform mat3 A,L;uniform vec3 kh,veil,haze;uniform vec2 pos;uniform float on,s;',
    'vec3 dec(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}',
    'vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));}',
    'void main(){vec3 r=dec(texture2D(img,u).rgb)*1.12;float t=texture2D(dst,u).r;float z=max(0.,t*10.-1.7)*.65;if(t>.985)z=60.;',
    'vec3 tr=exp(-(kh+s)*z);vec3 v=veil*mix(1.45,.6,smoothstep(0.,.75,u.y));',
    'vec3 c=max(A*r,0.)*tr+v*(1.-tr);',
    'c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.86);',
    'vec2 q=(u-pos)*vec2(1.6,1.);float h=length(q);float b=smoothstep(.34,.05,h)*.85+exp(-h*h*28.)*.35;',
    'c=c*(1.-on*min(b,1.)*.78*tr.g)+on*b*(max(L*r,0.)*tr/(1.+.05*z*z)*1.0+haze*.02);',
    'float m=max(max(c.r,c.g),max(c.b,1.));gl_FragColor=vec4(enc(c/m),1.);}'
  ].join('\n');

  function initGL() {
    try { gl = canvas.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: false }); } catch (e) { gl = null; }
    if (!gl) return false;
    function sh(t, src) { var x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); return x; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    ['img', 'dst', 'A', 'L', 'kh', 'veil', 'haze', 'pos', 'on', 's'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    return true;
  }
  function tex(unit, im) {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
  }
  function cols(M, g) { var o = [], c, r; for (c = 0; c < 3; c++) for (r = 0; r < 3; r++) o.push(M[r][c] * (g ? g[r] : 1)); return o; }
  var queued = false;
  function draw() { if (ready && !queued) { queued = true; requestAnimationFrame(paint); } }
  function paint() {
    queued = false;
    var w = Math.min(1600, Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2))), h = Math.round(w / 1.6);
    if (w && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, canvas.width, canvas.height);
    var g = LM.gain(st.water, st.d), W = LM.seen(LM.white, st.water, st.d + 7);
    var v = W.map(function (x, i) { return Math.max(0, x) * g[i] * (st.water === 'clear' ? 0.42 : 0.8); });
    gl.uniform1i(U.img, 0); gl.uniform1i(U.dst, 1);
    gl.uniformMatrix3fv(U.A, false, cols(LM.matrix(st.water, st.d), g));
    gl.uniformMatrix3fv(U.L, false, cols(LM.matrix(st.water, st.water === 'clear' ? 2 : 1.5)));
    gl.uniform3f(U.kh, LM.k(st.water, 610), LM.k(st.water, 540), LM.k(st.water, 465));
    gl.uniform1f(U.s, st.water === 'clear' ? 0.05 : 0.10);
    gl.uniform3f(U.veil, v[0], v[1], v[2]);
    if (st.water === 'clear') gl.uniform3f(U.haze, 0.5, 0.9, 1); else gl.uniform3f(U.haze, 0.6, 1, 0.5);
    gl.uniform2f(U.pos, st.x, st.y); gl.uniform1f(U.on, st.on ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function load(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); }
  function fallback() { stage.classList.add('no-gl'); $('#light-switch').hidden = true; render(); }
  function start() {
    if (!initGL()) { fallback(); return; }
    Promise.all([load('/assets/light/reef.webp'), load('/assets/light/reef-distance.webp')]).then(function (a) {
      tex(0, a[0]); tex(1, a[1]); ready = true; stage.classList.add('is-ready'); draw();
    }, fallback);
  }
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); ready = false; stage.classList.remove('is-ready'); });
  canvas.addEventListener('webglcontextrestored', start);

  function aim(e) {
    var r = canvas.getBoundingClientRect();
    st.x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); st.y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)); draw();
  }
  stage.addEventListener('pointermove', function (e) { if (st.on && (e.pointerType === 'mouse' || e.buttons)) aim(e); });
  stage.addEventListener('pointerdown', function (e) { if (!ready) return; if (!st.on) setLight(true); aim(e); });
  function setLight(on) {
    st.on = on; var b = $('#light-switch'); b.setAttribute('aria-pressed', String(on)); b.textContent = 'Dive light: ' + (on ? 'on' : 'off');
    $('#light-aim').hidden = !on; stage.classList.toggle('is-lit', on); caption(); draw();
  }
  $('#light-switch').addEventListener('click', function () { setLight(!st.on); });
  $('#light-aim').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; st.x = +b.dataset.x; st.y = +b.dataset.y; draw(); });

  // ---------- Colour rows ----------
  var rows = {};
  LM.SW.forEach(function (s) {
    var d = document.createElement('div'); d.className = 'light-row';
    d.innerHTML = '<span class="light-chip" aria-hidden="true"><i></i><i></i></span><span class="light-name">' + s.name + '</span>' +
      '<span class="light-track" aria-hidden="true"><b style="background:' + LINE[s.id] + '"></b></span><span class="light-pct"></span>';
    $('#light-rows').appendChild(d);
    var c = d.querySelectorAll('i'); rows[s.id] = { a: c[0], b: c[1], bar: d.querySelector('b'), pct: d.querySelector('.light-pct') };
    c[0].style.background = css(LM.seen(s.refl, 'clear', 0));
  });

  // ---------- Chart ----------
  var chart = $('#light-chart'), X0 = 40, X1 = 328, Y0 = 14, Y1 = 204, curves = {}, dots = {}, now, xt = [], xl;
  function cx(d) { return X0 + d / DMAX * (X1 - X0); } function cy(p) { return Y1 - p * (Y1 - Y0); }
  function txt(x, y, s, a) { var n = el('text', { x: x, y: y, 'text-anchor': a, fill: '#8B9693', 'font-size': 11.5, 'font-family': 'IBM Plex Mono, monospace' }, chart); n.textContent = s; return n; }
  [0, 0.25, 0.5, 0.75, 1].forEach(function (p) { el('line', { x1: X0, x2: X1, y1: cy(p), y2: cy(p), stroke: '#2B343A' }, chart); txt(X0 - 5, cy(p) + 4, Math.round(p * 100) + '%', 'end'); });
  [0, 10, 20, 30, 40].forEach(function (d) { xt.push([d, txt(cx(d), Y1 + 16, '', d === 40 ? 'end' : 'middle')]); });
  xl = txt((X0 + X1) / 2, Y1 + 36, '', 'middle');
  now = el('line', { y1: Y0, y2: Y1, stroke: '#C6D4E8', 'stroke-opacity': 0.6, 'stroke-dasharray': '3 4' }, chart);
  LM.SW.forEach(function (s) { curves[s.id] = el('polyline', { fill: 'none', stroke: LINE[s.id], 'stroke-width': 2.2 }, chart); });
  LM.SW.forEach(function (s) { dots[s.id] = el('circle', { r: 4.5, fill: LINE[s.id], stroke: '#1A2127', 'stroke-width': 2 }, chart); });

  // ---------- Text ----------
  function list(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function caption() {
    var gone = [], weak = [], cap;
    LM.SW.forEach(function (s) { var p = LM.left(st.water, s.wl, st.d); if (p < 0.1) gone.push(s.name.toLowerCase()); else if (p < 0.4) weak.push(s.name.toLowerCase()); });
    if (st.d === 0) cap = 'At the surface, every color is here.';
    else {
      cap = 'At ' + fmtD(st.d) + ': ';
      if (gone.length) cap += list(gone) + (gone.length > 1 ? ' are' : ' is') + ' almost gone' + (weak.length ? ', and ' + list(weak) + (weak.length > 1 ? ' are' : ' is') + ' fading.' : '.');
      else if (weak.length) cap += list(weak) + (weak.length > 1 ? ' are' : ' is') + ' fading.';
      else cap += 'the colors are only slightly weaker.';
    }
    if (st.on) cap += st.d >= 3 ? ' Your light brings the color back where you point it.' : ' There is plenty of daylight here, so your light changes little.';
    $('#light-cap').textContent = cap;
    return cap;
  }
  var slider = $('#light-depth'), capTimer;
  function render() {
    var d = st.d, lab = d === 0 ? 'Surface' : fmtD(d);
    LM.SW.forEach(function (s) {
      var p = LM.left(st.water, s.wl, d), r = rows[s.id];
      r.b.style.background = css(look(s, d)); r.bar.style.width = (p * 100).toFixed(1) + '%'; r.pct.textContent = pct(p);
      dots[s.id].setAttribute('cx', cx(d)); dots[s.id].setAttribute('cy', cy(p));
    });
    now.setAttribute('x1', cx(d)); now.setAttribute('x2', cx(d));
    $('#light-out').textContent = fmtD(d); $('#light-tag').textContent = lab;
    slider.value = Math.round(d * 10); slider.setAttribute('aria-valuetext', lab);
    clearTimeout(capTimer); capTimer = setTimeout(caption, raf ? 0 : 60);
    draw();
  }
  function curvesFor() {
    LM.SW.forEach(function (s) { var q = []; for (var m = 0; m <= DMAX; m++) q.push(cx(m).toFixed(1) + ',' + cy(LM.left(st.water, s.wl, m)).toFixed(1)); curves[s.id].setAttribute('points', q.join(' ')); });
  }
  function table() {
    $('#light-table').innerHTML = LM.SW.map(function (s) {
      return '<tr><td>' + s.name + '</td>' + ['clear', 'green'].map(function (w) {
        var m = Math.log(10) / LM.k(w, s.wl); return '<td>' + (m > DMAX ? 'Deeper than ' + fmtD(DMAX) : fmtD(m < 10 ? Math.round(m * 2) / 2 : Math.round(m))) + '</td>';
      }).join('') + '</tr>';
    }).join('');
  }

  // ---------- Controls ----------
  var pre = $('#light-presets');
  function setUnit(u) {
    st.unit = u; $$('[data-unit]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.unit === u)); });
    pre.innerHTML = '';
    (u === 'm' ? [0, 5, 10, 20, 30, 40] : [0, 15 / FT, 10, 20, 30, 40]).forEach(function (m) { var b = document.createElement('button'); b.type = 'button'; b.textContent = m ? fmtD(m) : 'Surface'; b.dataset.d = m; pre.appendChild(b); });
    xt.forEach(function (t) { t[1].textContent = u === 'm' ? t[0] : Math.round(t[0] * FT); }); xl.textContent = 'depth (' + (u === 'm' ? 'meters' : 'feet') + ')';
    table(); render(); bend();
  }
  function setWater(w) { st.water = w; $$('[data-water]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.water === w)); }); curvesFor(); render(); }
  $$('[data-unit]').forEach(function (b) { b.addEventListener('click', function () { setUnit(b.dataset.unit); }); });
  $$('[data-water]').forEach(function (b) { b.addEventListener('click', function () { setWater(b.dataset.water); }); });
  pre.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { stop(); st.d = +b.dataset.d; render(); label(); } });
  var play = $('#light-play'), raf = null, last = 0;
  function label() { play.textContent = raf ? 'Pause' : (st.d >= DMAX ? 'Replay' : 'Dive'); }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = null; label(); }
  function tick(t) { var dt = Math.min((t - last) / 1000, 0.05); last = t; st.d = Math.min(DMAX, st.d + dt * 3.2); if (st.d >= DMAX) { raf = null; render(); label(); return; } raf = requestAnimationFrame(tick); render(); }
  play.addEventListener('click', function () {
    if (raf) { stop(); return; }
    if (st.d >= DMAX) st.d = 0;
    if (reduce) { st.d = Math.min(DMAX, (Math.floor(st.d / 10) + 1) * 10); render(); label(); return; }
    last = performance.now(); raf = requestAnimationFrame(tick); label();
  });
  slider.addEventListener('input', function () { stop(); st.d = slider.value / 10; render(); label(); });

  // ---------- Part 2: refraction ----------
  var bs = $('#light-bend');
  var FISH = 'M-34 0 C-22 -19 8 -21 24 -7 L42 -17 Q36 0 42 17 L24 7 C8 21 -22 19 -34 0 Z';
  function bend() {
    var D = st.dist, gx = 112, S = 104, H = 46, mid = 118, a = 44, ex = gx - a;
    var rx = gx + D * S, ax = gx + D * S * 0.75, hg = H * (4 / 3) * a / (D * S + (4 / 3) * a);
    var h = '<defs><linearGradient id="lbw" x1="0" x2="1"><stop offset="0" stop-color="#1F5A74"/><stop offset="1" stop-color="#0D2E40"/></linearGradient></defs>' +
      '<rect width="680" height="230" fill="#0E1C24"/><rect x="' + gx + '" width="' + (680 - gx) + '" height="230" fill="url(#lbw)"/>';
    // mask and eye
    h += '<path d="M' + gx + ' 58 H66 Q44 58 44 82 V154 Q44 178 66 178 H' + gx + '" fill="#16262F" stroke="#0A1014" stroke-width="7" stroke-linejoin="round"/>' +
      '<rect x="' + (gx - 3) + '" y="54" width="6" height="128" rx="3" fill="#C6D4E8"/>' +
      '<path d="M' + (ex - 15) + ' ' + mid + ' Q' + (ex - 2) + ' ' + (mid - 15) + ' ' + (ex + 6) + ' ' + mid + ' Q' + (ex - 2) + ' ' + (mid + 15) + ' ' + (ex - 15) + ' ' + mid + 'Z" fill="#E4ECF6"/><circle cx="' + (ex - 1) + '" cy="' + mid + '" r="5.5" fill="#2F6C8A"/><circle cx="' + ex + '" cy="' + mid + '" r="2.6" fill="#0A1014"/>';
    // apparent and real fish: same drawn height, different distance
    var k = H / 16.1;
    h += '<g transform="translate(' + (ax + 3.2 * k * 0.62) + ' ' + mid + ') scale(' + k * 0.62 + ' ' + k + ')"><path d="' + FISH + '" fill="#F2C14E" fill-opacity="0.10" stroke="#F2C14E" stroke-width="2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/></g>';
    h += '<g transform="translate(' + (rx + 3.2 * k * 0.62) + ' ' + mid + ') scale(' + k * 0.62 + ' ' + k + ')"><path d="' + FISH + '" fill="#F08A3C"/><circle cx="-20" cy="-4" r="2.6" fill="#12171B"/><path d="M-6 -15 Q0 0 -6 15 M6 -14 Q12 0 6 14" stroke="#fff" stroke-opacity=".75" stroke-width="3" fill="none"/></g>';
    // rays
    [-1, 1].forEach(function (q) {
      var yg = mid + q * hg, yt = mid + q * H;
      h += '<path d="M' + rx + ' ' + yt + ' L' + gx + ' ' + yg + ' L' + ex + ' ' + mid + '" fill="none" stroke="#FFFFFF" stroke-width="2"/>' +
        '<path d="M' + gx + ' ' + yg + ' L' + ax + ' ' + yt + '" fill="none" stroke="#F2C14E" stroke-width="1.6" stroke-dasharray="5 5"/>';
    });
    h += '<text x="78" y="214" class="light-t" text-anchor="middle">air</text><text x="' + (gx + 14) + '" y="214" class="light-t">water</text>' +
      '<text x="' + ax + '" y="34" class="light-t" text-anchor="middle" style="fill:#F2C14E">looks here</text>' +
      '<text x="' + Math.max(290, Math.min(rx, 610)) + '" y="214" class="light-t" text-anchor="middle" style="fill:#F4A469">really here</text>';
    bs.innerHTML = h;
    var m = st.unit === 'm', f = function (v) { return m ? v.toFixed(1) + ' <small>m</small>' : (v * FT).toFixed(1) + ' <small>ft</small>'; };
    $('#lb-real').innerHTML = f(D); $('#lb-app').innerHTML = f(D * 0.75);
    $('#lb-len').innerHTML = m ? '30 <small>cm</small>' : '12 <small>in</small>'; $('#lb-alen').innerHTML = m ? '40 <small>cm</small>' : '16 <small>in</small>';
    var o = m ? D.toFixed(1).replace('.0', '') + ' m' : (D * FT).toFixed(1) + ' ft'; $('#light-dout').textContent = o;
    $('#light-dist').setAttribute('aria-valuetext', o + ', looks like ' + (m ? (D * 0.75).toFixed(1) + ' meters' : (D * 0.75 * FT).toFixed(1) + ' feet'));
  }
  $('#light-dist').addEventListener('input', function () { st.dist = this.value / 10; bend(); });

  window.addEventListener('resize', draw);
  curvesFor(); setUnit('m'); start();
})();
