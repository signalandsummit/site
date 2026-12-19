// Boyle's Law demo: P1 x V1 = P2 x V2 at constant temperature.
(function () {
  var root = document.getElementById('boyle-demo');
  if (!root) return;
  var $ = function (s) { return root.querySelector(s); };
  var NS = 'http://www.w3.org/2000/svg';
  var FT = 33, M = 10, GMAX = 4; // gauge atmospheres: 1 per 10 m / 33 ft, max 4 (= 5 ata)
  var OBJ = { balloon: { liters: 3, name: 'balloon' }, ball: { liters: 20, name: 'beach ball' } };
  var st = { g: 0, unit: 'm', obj: 'balloon' };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var slider = $('#boyle-depth'), playBtn = $('#boyle-play');
  var objG = $('#boyle-obj'), bodyG = $('#boyle-body');

  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  // Beach ball: six wedges, built once
  (function () {
    var g = $('#boyle-ball'), r = 58, cols = ['#E2674A', '#F4F1E8', '#3F7FC4', '#F4F1E8', '#F2C14E', '#F4F1E8'];
    for (var i = 0; i < 6; i++) {
      var a1 = (i * 60 - 90) * Math.PI / 180, a2 = ((i + 1) * 60 - 90) * Math.PI / 180;
      var d = 'M0 0 L' + (r * Math.cos(a1)).toFixed(2) + ' ' + (r * Math.sin(a1)).toFixed(2) +
        ' A' + r + ' ' + r + ' 0 0 1 ' + (r * Math.cos(a2)).toFixed(2) + ' ' + (r * Math.sin(a2)).toFixed(2) + ' Z';
      el('path', { d: d, fill: cols[i], stroke: '#12171B', 'stroke-opacity': 0.25, 'stroke-width': 1 }, g);
    }
    el('circle', { r: 9, fill: '#F4F1E8' }, g);
    el('circle', { r: r, fill: 'url(#bshine)' }, g);
  })();

  // Depth ticks on the water column
  function drawTicks() {
    var t = $('#boyle-ticks');
    while (t.firstChild) t.removeChild(t.firstChild);
    for (var i = 1; i <= GMAX; i++) {
      var y = 100 + i * 100;
      el('line', { x1: 0, x2: 340, y1: y, y2: y, stroke: '#C6D4E8', 'stroke-opacity': 0.18, 'stroke-dasharray': '2 6' }, t);
      var depth = st.unit === 'm' ? i * M + ' m' : i * FT + ' ft';
      var s = el('text', { x: 8, y: y - 6, fill: '#C6D4E8', 'fill-opacity': 0.75, 'font-size': 13, 'font-family': 'IBM Plex Mono, monospace' }, t);
      s.textContent = depth + ' \u00B7 ' + (i + 1) + ' ata';
    }
    var s0 = el('text', { x: 8, y: 92, fill: '#C6D4E8', 'fill-opacity': 0.75, 'font-size': 13, 'font-family': 'IBM Plex Mono, monospace' }, t);
    s0.textContent = 'surface \u00B7 1 ata';
  }

  // Chart
  var CH = { x0: 40, x1: 320, y0: 20, y1: 160 };
  function cx(g) { return CH.x0 + (g / GMAX) * (CH.x1 - CH.x0); }
  function cy(v) { return CH.y1 - v * (CH.y1 - CH.y0); }
  var marker, dropLine;
  function drawChart() {
    var c = $('#boyle-chart');
    while (c.firstChild) c.removeChild(c.firstChild);
    [0, 0.5, 1].forEach(function (v) {
      el('line', { x1: CH.x0, x2: CH.x1, y1: cy(v), y2: cy(v), stroke: '#2B343A' }, c);
      var s = el('text', { x: CH.x0 - 6, y: cy(v) + 4, 'text-anchor': 'end', fill: '#76817E', 'font-size': 10, 'font-family': 'IBM Plex Mono, monospace' }, c);
      s.textContent = Math.round(v * 100) + '%';
    });
    for (var i = 0; i <= GMAX; i++) {
      var s2 = el('text', { x: cx(i), y: 178, 'text-anchor': 'middle', fill: '#76817E', 'font-size': 10, 'font-family': 'IBM Plex Mono, monospace' }, c);
      s2.textContent = st.unit === 'm' ? i * M + ' m' : i * FT + ' ft';
    }
    var pts = [];
    for (var g = 0; g <= GMAX + 1e-9; g += 0.05) pts.push(cx(g).toFixed(1) + ',' + cy(1 / (1 + g)).toFixed(1));
    el('polyline', { points: pts.join(' '), fill: 'none', stroke: '#8EA9CE', 'stroke-width': 2 }, c);
    dropLine = el('line', { stroke: '#C6D4E8', 'stroke-opacity': 0.5, 'stroke-dasharray': '3 4' }, c);
    marker = el('circle', { r: 5, fill: '#E2674A', stroke: '#12171B', 'stroke-width': 2 }, c);
  }

  function fmtDepth(g) {
    return st.unit === 'm' ? (g * M).toFixed(1).replace('.0', '') + ' m' : Math.round(g * FT) + ' ft';
  }

  function render() {
    var g = st.g, P = 1 + g, V = 1 / P;
    var s = Math.cbrt(V);
    var y = 100 + g * 100;
    objG.setAttribute('transform', 'translate(170 ' + y.toFixed(1) + ')');
    bodyG.setAttribute('transform', 'scale(' + s.toFixed(4) + ')');
    var L = OBJ[st.obj].liters;
    $('#r-depth').textContent = fmtDepth(g);
    $('#r-press').innerHTML = P.toFixed(2) + ' <small>ata</small>';
    $('#r-vol').textContent = Math.round(V * 100) + '%';
    $('#r-lost').textContent = Math.round((1 - V) * 100) + '%';
    $('#r-eq').innerHTML = 'P<sub>1</sub> \u00D7 V<sub>1</sub> = P<sub>2</sub> \u00D7 V<sub>2</sub><br>1.00 \u00D7 ' + L + ' L = ' + P.toFixed(2) + ' \u00D7 ' + (L * V).toFixed(2) + ' L';
    marker.setAttribute('cx', cx(g)); marker.setAttribute('cy', cy(V));
    dropLine.setAttribute('x1', cx(g)); dropLine.setAttribute('x2', cx(g));
    dropLine.setAttribute('y1', CH.y1); dropLine.setAttribute('y2', cy(V));
    slider.value = Math.round(g * 100);
    slider.setAttribute('aria-valuetext', fmtDepth(g) + ', ' + P.toFixed(2) + ' atmospheres absolute, air volume ' + Math.round(V * 100) + ' percent of the surface volume');
  }

  function setUnit(u) {
    st.unit = u;
    root.querySelectorAll('[data-unit]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.unit === u)); });
    drawTicks(); drawChart(); buildPresets(); render();
  }
  function setObj(o) {
    st.obj = o;
    root.querySelectorAll('[data-obj]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.obj === o)); });
    $('#boyle-balloon').style.display = o === 'balloon' ? '' : 'none';
    $('#boyle-ball').style.display = o === 'ball' ? '' : 'none';
    $('#boyle-ball').removeAttribute('hidden');
    render();
  }
  function buildPresets() {
    var p = $('#boyle-presets');
    p.innerHTML = '';
    for (var i = 0; i <= GMAX; i++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = i === 0 ? 'Surface' : (st.unit === 'm' ? i * M + ' m' : i * FT + ' ft');
      b.dataset.g = i;
      p.appendChild(b);
    }
  }

  // Animation: dive to the bottom, then back up
  var raf = null, dir = 1, last = 0;
  function stop() { if (raf) cancelAnimationFrame(raf); raf = null; playBtn.textContent = st.g >= GMAX ? 'Surface' : 'Dive'; }
  function tick(t) {
    var dt = Math.min((t - last) / 1000, 0.05); last = t;
    st.g = Math.max(0, Math.min(GMAX, st.g + dir * dt * 0.55));
    render();
    if ((dir > 0 && st.g >= GMAX) || (dir < 0 && st.g <= 0)) { stop(); return; }
    raf = requestAnimationFrame(tick);
  }
  playBtn.addEventListener('click', function () {
    if (raf) { stop(); playBtn.textContent = 'Resume'; return; }
    dir = st.g >= GMAX ? -1 : (st.g <= 0 ? 1 : dir);
    if (reduce) { st.g = dir > 0 ? GMAX : 0; render(); stop(); return; }
    playBtn.textContent = 'Pause';
    last = performance.now(); raf = requestAnimationFrame(tick);
  });

  slider.addEventListener('input', function () { if (raf) { stop(); } st.g = slider.value / 100; playBtn.textContent = st.g >= GMAX ? 'Surface' : 'Dive'; render(); });
  $('#boyle-presets').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (raf) stop();
    st.g = +b.dataset.g; playBtn.textContent = st.g >= GMAX ? 'Surface' : 'Dive'; render();
  });
  root.querySelectorAll('[data-unit]').forEach(function (b) { b.addEventListener('click', function () { setUnit(b.dataset.unit); }); });
  root.querySelectorAll('[data-obj]').forEach(function (b) { b.addEventListener('click', function () { setObj(b.dataset.obj); }); });

  drawTicks(); drawChart(); buildPresets(); setObj('balloon');
})();
