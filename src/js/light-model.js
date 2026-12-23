// Light underwater: colour model for the light and color demo.
// Attenuation (per metre of downward sunlight) from Jerlov 1976, as tabulated in DTIC report AD1012965.
(function (g) {
  var WL = [400, 425, 450, 475, 500, 525, 550, 575, 600, 625, 650, 675, 700];
  var KD = {
    clear: [0.028, 0.022, 0.019, 0.018, 0.027, 0.043, 0.063, 0.089, 0.235, 0.305, 0.36, 0.42, 0.56],   // oceanic type I
    green: [0.78, 0.54, 0.39, 0.29, 0.22, 0.20, 0.19, 0.21, 0.33, 0.40, 0.46, 0.56, 0.71]               // coastal type 3
  };
  function k(water, w) {
    var t = KD[water], i = Math.max(0, Math.min(WL.length - 2, Math.floor((w - 400) / 25)));
    var f = (w - WL[i]) / 25;
    return t[i] + (t[i + 1] - t[i]) * f;
  }
  function gs(x, m, a, b) { var t = (x - m) * (x < m ? a : b); return Math.exp(-0.5 * t * t); }
  // Eye response: Wyman, Sloan and Shirley 2013 fit to the CIE 1931 curves
  function cmf(w) {
    return [
      1.056 * gs(w, 599.8, 0.0264, 0.0323) + 0.362 * gs(w, 442.0, 0.0624, 0.0374) - 0.065 * gs(w, 501.1, 0.0490, 0.0382),
      0.821 * gs(w, 568.8, 0.0213, 0.0247) + 0.286 * gs(w, 530.9, 0.0613, 0.0322),
      1.217 * gs(w, 437.0, 0.0845, 0.0278) + 0.681 * gs(w, 459.0, 0.0385, 0.0725)
    ];
  }
  var W = [], C = [], i;
  for (i = 400; i <= 700; i += 5) { W.push(i); C.push(cmf(i)); }
  function lin(X, Y, Z) {
    return [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.2040 * Y + 1.0570 * Z];
  }
  function raw(refl, water, d) {
    var X = 0, Y = 0, Z = 0;
    for (var j = 0; j < W.length; j++) {
      var e = refl(W[j]) * Math.exp(-k(water, W[j]) * d);
      X += e * C[j][0]; Y += e * C[j][1]; Z += e * C[j][2];
    }
    return lin(X, Y, Z);
  }
  function one() { return 1; }
  var W0 = raw(one, 'clear', 0);
  // Linear RGB of a painted surface after d metres of water. White at the surface is 1,1,1.
  function seen(refl, water, d) { return raw(refl, water, d).map(function (v, n) { return v / W0[n]; }); }
  function lum(c) { return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }

  function step(c, w, hi, lo) { return function (x) { return lo + (hi - lo) / (1 + Math.exp(-(x - c) / w)); }; }
  function bump(m, s, hi, lo) { return function (x) { return lo + (hi - lo) * Math.exp(-0.5 * Math.pow((x - m) / s, 2)); }; }
  var SW = [
    { id: 'red', name: 'Red', wl: 650, refl: step(608, 6, 0.78, 0.025) },
    { id: 'orange', name: 'Orange', wl: 605, refl: step(580, 7, 0.88, 0.03) },
    { id: 'yellow', name: 'Yellow', wl: 580, refl: step(522, 9, 0.86, 0.04) },
    { id: 'green', name: 'Green', wl: 530, refl: bump(530, 27, 0.55, 0.035) },
    { id: 'blue', name: 'Blue', wl: 470, refl: bump(455, 30, 0.62, 0.03) },
    { id: 'violet', name: 'Violet', wl: 420, refl: (function () { var a = bump(425, 24, 0.6, 0.03), b = step(640, 10, 0.32, 0); return function (x) { return a(x) + b(x); }; })() }
  ];
  // 3x3 matrix that best maps surface colours to underwater colours, fitted over the swatches plus greys
  function inv3(m) {
    var a = m[0][0], b = m[0][1], c = m[0][2], d = m[1][0], e = m[1][1], f = m[1][2], q = m[2][0], h = m[2][1], n = m[2][2];
    var A = e * n - f * h, B = f * q - d * n, D = d * h - e * q, t = a * A + b * B + c * D;
    return [[A / t, (c * h - b * n) / t, (b * f - c * e) / t], [B / t, (a * n - c * q) / t, (c * d - a * f) / t], [D / t, (b * q - a * h) / t, (a * e - b * d) / t]];
  }
  var FIT = SW.map(function (s) { return s.refl; }).concat([one, function () { return 0.5; }]);
  var WT = [14, 4, 1, 1, 1, 1, 1, 1];   // reds are dark at depth, so weight them or the fit ignores them
  function matrix(water, d) {
    var A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], B = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], r, c;
    FIT.forEach(function (f, n) {
      var a = seen(f, 'clear', 0), b = seen(f, water, d).map(function (v) { return Math.max(0, v); });
      for (r = 0; r < 3; r++) for (c = 0; c < 3; c++) { A[r][c] += WT[n] * a[r] * a[c]; B[r][c] += WT[n] * b[r] * a[c]; }
    });
    var I = inv3(A), M = [];
    for (r = 0; r < 3; r++) { M.push([0, 0, 0]); for (c = 0; c < 3; c++) M[r][c] = B[r][0] * I[0][c] + B[r][1] * I[1][c] + B[r][2] * I[2][c]; }
    return M;
  }
  // How to draw a colour at depth. Eyes adapt, so the picture dims far less than the light does,
  // and part of the blue or green cast is taken back out. Returns one multiplier per channel.
  function gain(water, d) {
    var w = seen(one, water, d), L = Math.max(1e-6, lum(w)), g = Math.pow(L, 0.68) / L;
    var a = w.map(function (v) { return Math.pow(L / Math.max(v, 0.04 * L), 0.42); });
    var n = L / lum([w[0] * a[0], w[1] * a[1], w[2] * a[2]]);
    return a.map(function (v) { return v * n * g; });
  }
  function left(water, wl, d) { return Math.exp(-k(water, wl) * d); }
  g.LightModel = { SW: SW, seen: seen, matrix: matrix, gain: gain, left: left, lum: lum, white: one, k: k };
})(typeof window === 'undefined' ? globalThis : window);
