// Henry's Law demo: dissolved gas is proportional to partial pressure; tissues fill over time.
// Teaching model only. Not for dive planning.
(function () {
  var root = document.getElementById('henry-demo');
  if (!root) return;
  var $ = function (s) { return root.querySelector(s); };
  var NS = 'http://www.w3.org/2000/svg';
  var FT = 33, M = 10, GMAX = 4, N2 = 0.79, TMAX = 60;
  var TISSUES = [
    { key: 'fast', name: 'Fast tissue', half: 5, color: '#E8A65D' },
    { key: 'medium', name: 'Medium tissue', half: 40, color: '#8EA9CE' },
    { key: 'slow', name: 'Slow tissue', half: 120, color: '#7FB69A' }
  ];
  var st = { unit: 'm', g1: 0, g2: 2, t: 20 };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function fmtDepth(g) {
    return st.unit === 'm' ? (g * M).toFixed(1).replace('.0', '') + ' m' : Math.round(g * FT) + ' ft';
  }
  function presetLabel(i) { return i === 0 ? 'Surface' : (st.unit === 'm' ? i * M + ' m' : i * FT + ' ft'); }

  // Small seeded generator so dot positions are the same on every visit
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ---------- Part 1: the container ----------
  var gasG = $('#henry-gas'), disG = $('#henry-dissolved'), piston = $('#henry-piston'), rod = $('#henry-rod');
  var gasDots = [], waterDots = [];
  (function () {
    function drift(c) {
      c.style.setProperty('--dx', ((rnd() - 0.5) * 12).toFixed(1) + 'px');
      c.style.setProperty('--dy', ((rnd() - 0.5) * 12).toFixed(1) + 'px');
      c.style.animationDuration = (3 + rnd() * 3).toFixed(1) + 's';
      c.style.animationDelay = (-rnd() * 4).toFixed(1) + 's';
    }
    var i, cells = [];
    for (i = 0; i < 12; i++) {
      var fx = (i % 6 + 0.15 + rnd() * 0.7) / 6, fy = (Math.floor(i / 6) + 0.15 + rnd() * 0.7) / 2;
      var c = el('circle', { r: 3.5, fill: '#C6D4E8', 'fill-opacity': 0.85, 'class': 'henry-dot' }, gasG);
      drift(c);
      gasDots.push({ node: c, x: 30 + fx * 220, fy: fy });
    }
    for (i = 0; i < 40; i++) cells.push(i);
    shuffle(cells).forEach(function (n) {
      var col = n % 8, row = Math.floor(n / 8);
      var x = 32 + (col + 0.15 + rnd() * 0.7) * (216 / 8), y = 142 + (row + 0.15 + rnd() * 0.7) * (158 / 5);
      var c = el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 3.5, fill: '#F2C14E', 'class': 'henry-dot henry-wdot' }, disG);
      drift(c);
      waterDots.push(c);
    });
  })();

  var s1 = $('#henry-depth1');
  function render1() {
    var g = st.g1, P = 1 + g;
    var py = 130 - 100 / P;
    piston.setAttribute('y', (py - 8).toFixed(1));
    rod.setAttribute('y2', (py - 8).toFixed(1));
    gasDots.forEach(function (d) {
      d.node.setAttribute('cx', d.x.toFixed(1));
      d.node.setAttribute('cy', (py + 6 + d.fy * (130 - 6 - py - 6)).toFixed(1));
    });
    var n = Math.round(8 * P);
    waterDots.forEach(function (c, i) { c.style.opacity = i < n ? 1 : 0; });
    $('#h1-depth').textContent = fmtDepth(g);
    $('#h1-press').innerHTML = P.toFixed(2) + ' <small>ata</small>';
    $('#h1-n2').innerHTML = (N2 * P).toFixed(2) + ' <small>ata</small>';
    $('#h1-conc').innerHTML = P.toFixed(1) + '&times;';
    $('#h1-eq').innerHTML = 'C<sub>2</sub> = C<sub>1</sub> \u00D7 (P<sub>2</sub> \u00F7 P<sub>1</sub>)<br>' +
      '1.0 \u00D7 (' + P.toFixed(2) + ' \u00F7 1.00) = ' + P.toFixed(1) + '\u00D7';
    $('#henry-out1').textContent = fmtDepth(g);
    s1.value = Math.round(g * 100);
    s1.setAttribute('aria-valuetext', fmtDepth(g) + ', ' + P.toFixed(2) + ' atmospheres absolute, dissolved gas ' + P.toFixed(1) + ' times the surface amount');
  }

  // ---------- Part 2: tissues over time ----------
  var CH = { x0: 44, x1: 326, y0: 16, y1: 186 }, YMAX = 4.2;
  function cx(t) { return CH.x0 + (t / TMAX) * (CH.x1 - CH.x0); }
  function cy(p) { return CH.y1 - (p / YMAX) * (CH.y1 - CH.y0); }
  function load(T, g, t) { var pa = N2 * (1 + g); return N2 + (pa - N2) * (1 - Math.pow(2, -t / T.half)); }

  var chart = $('#henry-chart'), curves = {}, dots = {}, nowLine, ambLine, ambText;
  function txt(x, y, s, anchor, size) {
    var n = el('text', { x: x, y: y, 'text-anchor': anchor || 'start', fill: '#76817E', 'font-size': size || 11.5, 'font-family': 'IBM Plex Mono, monospace' }, chart);
    n.textContent = s; return n;
  }
  (function () {
    [0, 1, 2, 3, 4].forEach(function (v) {
      el('line', { x1: CH.x0, x2: CH.x1, y1: cy(v), y2: cy(v), stroke: '#2B343A' }, chart);
      txt(CH.x0 - 6, cy(v) + 3.5, String(v), 'end');
    });
    for (var t = 0; t <= TMAX; t += 10) txt(cx(t), 202, String(t), 'middle');
    txt((CH.x0 + CH.x1) / 2, 222, 'minutes at depth', 'middle');
    var yl = txt(12, (CH.y0 + CH.y1) / 2, 'nitrogen pressure (ata)', 'middle');
    yl.setAttribute('transform', 'rotate(-90 12 ' + ((CH.y0 + CH.y1) / 2) + ')');
    el('line', { x1: CH.x0, x2: CH.x1, y1: cy(N2), y2: cy(N2), stroke: '#76817E', 'stroke-dasharray': '2 4' }, chart);
    ambLine = el('line', { x1: CH.x0, x2: CH.x1, stroke: '#C6D4E8', 'stroke-opacity': 0.8, 'stroke-dasharray': '6 4', 'stroke-width': 1.5 }, chart);
    ambText = el('text', { x: CH.x1 - 4, 'text-anchor': 'end', fill: '#C6D4E8', 'font-size': 11.5, 'font-family': 'IBM Plex Mono, monospace' }, chart);
    nowLine = el('line', { y1: CH.y0, y2: CH.y1, stroke: '#C6D4E8', 'stroke-opacity': 0.5, 'stroke-dasharray': '3 4' }, chart);
    TISSUES.forEach(function (T) {
      curves[T.key] = el('polyline', { fill: 'none', stroke: T.color, 'stroke-width': 2 }, chart);
    });
    TISSUES.forEach(function (T) {
      dots[T.key] = el('circle', { r: 4.5, fill: T.color, stroke: '#12171B', 'stroke-width': 2 }, chart);
    });
  })();

  var barsBox = $('#henry-bars'), bars = {};
  TISSUES.forEach(function (T) {
    var d = document.createElement('div');
    d.className = 'henry-bar';
    d.innerHTML = '<div class="henry-bar-top"><span class="henry-sw" style="background:' + T.color + '"></span>' +
      '<span class="henry-bar-name">' + T.name + '</span><span class="henry-bar-half">half-time ' + T.half + ' min</span></div>' +
      '<div class="henry-track"><div class="henry-fill" style="background:' + T.color + '"></div></div>' +
      '<div class="henry-bar-val"></div>';
    barsBox.appendChild(d);
    bars[T.key] = { fill: d.querySelector('.henry-fill'), val: d.querySelector('.henry-bar-val') };
  });

  var s2 = $('#henry-depth2'), st2 = $('#henry-time'), playBtn = $('#henry-play');
  function render2() {
    var g = st.g2, P = 1 + g, pa = N2 * P, t = st.t, summary = [];
    ambLine.setAttribute('y1', cy(pa)); ambLine.setAttribute('y2', cy(pa));
    ambText.setAttribute('y', cy(pa) - 5);
    ambText.textContent = g > 0 ? 'water: ' + pa.toFixed(2) : '';
    nowLine.setAttribute('x1', cx(t)); nowLine.setAttribute('x2', cx(t));
    TISSUES.forEach(function (T) {
      var pts = [];
      for (var m = 0; m <= TMAX; m++) pts.push(cx(m).toFixed(1) + ',' + cy(load(T, g, m)).toFixed(1));
      curves[T.key].setAttribute('points', pts.join(' '));
      var p = load(T, g, t);
      dots[T.key].setAttribute('cx', cx(t)); dots[T.key].setAttribute('cy', cy(p));
      var pct = g > 0 ? (p - N2) / (pa - N2) : 0;
      bars[T.key].fill.style.width = (pct * 100).toFixed(1) + '%';
      bars[T.key].val.innerHTML = g > 0
        ? Math.round(pct * 100) + '% of the way full \u00B7 holds ' + (p / N2).toFixed(2) + '\u00D7 the surface amount'
        : 'Nothing to load at the surface';
      summary.push(T.name.toLowerCase() + ' ' + Math.round(pct * 100) + ' percent full');
    });
    $('#h2-depth').textContent = fmtDepth(g);
    $('#h2-time').innerHTML = Math.round(t) + ' <small>min</small>';
    $('#h2-press').innerHTML = P.toFixed(2) + ' <small>ata</small>';
    $('#h2-n2').innerHTML = pa.toFixed(2) + ' <small>ata</small>';
    $('#henry-out2').textContent = fmtDepth(g);
    $('#henry-outt').textContent = Math.round(t) + ' min';
    s2.value = Math.round(g * 100);
    st2.value = Math.round(t);
    s2.setAttribute('aria-valuetext', fmtDepth(g) + ', ' + P.toFixed(2) + ' atmospheres absolute');
    st2.setAttribute('aria-valuetext', Math.round(t) + ' minutes at depth: ' + summary.join(', '));
  }

  // ---------- Presets, units ----------
  function buildPresets(id, from) {
    var p = $(id); p.innerHTML = '';
    for (var i = from; i <= GMAX; i++) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = presetLabel(i); b.dataset.g = i; p.appendChild(b);
    }
  }
  function setUnit(u) {
    st.unit = u;
    root.querySelectorAll('[data-unit]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.unit === u)); });
    buildPresets('#henry-presets1', 0); buildPresets('#henry-presets2', 1);
    render1(); render2();
  }

  // ---------- Animation: time passing at depth ----------
  var raf = null, last = 0;
  function stop() { if (raf) cancelAnimationFrame(raf); raf = null; playBtn.textContent = st.t >= TMAX ? 'Replay' : 'Play'; }
  function tick(now) {
    var dt = Math.min((now - last) / 1000, 0.05); last = now;
    st.t = Math.min(TMAX, st.t + dt * 7);
    render2();
    if (st.t >= TMAX) { stop(); return; }
    raf = requestAnimationFrame(tick);
  }
  playBtn.addEventListener('click', function () {
    if (raf) { stop(); playBtn.textContent = 'Resume'; return; }
    if (st.t >= TMAX) st.t = 0;
    if (reduce) { st.t = TMAX; render2(); stop(); return; }
    playBtn.textContent = 'Pause';
    last = performance.now(); raf = requestAnimationFrame(tick);
  });

  s1.addEventListener('input', function () { st.g1 = s1.value / 100; render1(); });
  s2.addEventListener('input', function () { st.g2 = s2.value / 100; render2(); });
  st2.addEventListener('input', function () { if (raf) stop(); st.t = +st2.value; playBtn.textContent = st.t >= TMAX ? 'Replay' : 'Play'; render2(); });
  $('#henry-presets1').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; st.g1 = +b.dataset.g; render1();
  });
  $('#henry-presets2').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; st.g2 = +b.dataset.g; render2();
  });
  root.querySelectorAll('[data-unit]').forEach(function (b) { b.addEventListener('click', function () { setUnit(b.dataset.unit); }); });

  setUnit('m');
})();
