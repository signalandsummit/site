// Gear explorer: pick gear on the diagram or from the list to read about it.
(function () {
  var root = document.getElementById('gear-demo');
  if (!root) return;
  var $ = function (s) { return root.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
  var NS = 'http://www.w3.org/2000/svg';

  var VIEWS = {
    kit: {
      svg: '#gx-kit',
      caption: 'The full gear on a diver, seen from the front left. Numbers match the list above.',
      items: [
        { id: 'mask', name: 'Mask', x: 165, y: 205, ax: 298, ay: 285,
          what: 'A soft skirt, a tempered glass lens and an adjustable strap.',
          does: 'Holds a pocket of air in front of your eyes. Water bends light, so without that air space everything looks blurry. It also covers your nose, so you can pinch your nose through it to equalize your ears and blow out through your nose to clear water.',
          check: ['It seals without the strap: breathe in gently through your nose and it should stay on your face.', 'The skirt is clean and not torn, and the strap and buckles are in good shape.', 'Anti-fog is on the lens.'] },
        { id: 'snorkel', name: 'Snorkel', x: 610, y: 105, ax: 466, ay: 125,
          what: 'A curved tube with a mouthpiece, usually clipped to the mask strap.',
          does: 'Lets you breathe at the surface with your face in the water, so you are not using up tank air while you swim or wait at the surface.',
          check: ['The mouthpiece is clean and not cracked.', 'The tube is clear and clipped firmly to the strap.'] },
        { id: 'suit', name: 'Wetsuit / Exposure Suit', x: 830, y: 1050, ax: 610, ay: 1080, link: ['/scuba/boyles-law/', 'Boyle\u2019s Law'],
          what: 'A neoprene wetsuit in a thickness that suits the water, sometimes with a hood, gloves and boots.',
          does: 'Neoprene traps a thin layer of water against your skin that your body warms. Water pulls heat from you about 25 times faster than air does, so insulation matters even in mild water. A suit also protects you from scrapes and stings. Its tiny gas bubbles squeeze smaller as you go deeper, so the suit gets less buoyant (Boyle\u2019s Law).',
          check: ['Snug, without restricting your breathing or movement.', 'Zippers and seams are in good shape.', 'A thicker suit floats more, which changes how much weight you need.'] },
        { id: 'bcd', name: 'BCD', x: 195, y: 820, ax: 392, ay: 735, link: ['/scuba/boyles-law/', 'Boyle\u2019s Law'],
          what: 'A buoyancy control device: an inflatable vest that also holds the tank on your back.',
          does: 'Adding air makes you more buoyant and releasing air makes you less, so you can float at the surface, hover at depth and control your ascent. As you rise the air inside expands (Boyle\u2019s Law), so you have to let air out on the way up.',
          check: ['It holds air when inflated, and the dump valves let it out.', 'The low-pressure hose clicks onto the inflator and the button adds air.', 'Straps and buckles are secure and the tank band is tight.'] },
        { id: 'tank', name: 'Tank and valve', x: 985, y: 760, ax: 800, ay: 730,
          what: 'A strong aluminum or steel cylinder of compressed air, with a valve on top.',
          does: 'Stores your breathing air at high pressure so a lot of it fits in a small cylinder. The valve opens and closes the flow of air, and the regulator attaches to it.',
          check: ['It has current inspection markings.', 'The valve is open and the gauge reads a full tank.', 'It is held firmly in the BCD band and cannot slip.'] },
        { id: 'regulator', name: 'Regulator', x: 120, y: 400, ax: 305, ay: 385, switchTo: 'reg',
          what: 'A first stage on the tank valve, hoses, and the second stages you breathe from.',
          does: 'Takes air from the tank at very high pressure and lowers it to match the pressure of the water around you, so every breath comes easily at any depth.',
          check: ['Breathe from it a few times before the dive: it should flow smoothly.', 'The hoses are not cracked and the fittings are tight.'] },
        { id: 'weights', name: 'Weight Belt', x: 215, y: 1040, ax: 425, ay: 862,
          what: 'A belt with lead weights, worn at the waist.',
          does: 'A wetsuit and the air in your lungs make you float. Weights balance that so you can sink and stay down when you want to. A quick release lets you drop them in an emergency.',
          check: ['The quick release works and you know which hand releases it.', 'Nothing is covering or tangled with the release.', 'Your instructor confirms the amount for your suit and tank.'] },
        { id: 'gauges', name: 'Submersible Pressure Gauge (SPG)', x: 195, y: 930, ax: 462, ay: 768,
          what: 'A pressure gauge on a high pressure hose, clipped near your BCD where you can see it.',
          does: 'Shows how much air is left in the tank, so you can end the dive with plenty of air in reserve.',
          check: ['The gauge reads a full tank when the valve is open.', 'The needle is steady as you breathe, not jumping or dropping.', 'It is clipped where you can reach it and will not drag.'] },
        { id: 'fins', name: 'Fins', x: 900, y: 1690, ax: 690, ay: 1650,
          what: 'Blades with a foot pocket, either open-heel (worn over boots) or full-foot.',
          does: 'Your legs are your biggest muscles. Fins turn each kick into much more push than bare feet could give, so you can move easily with little effort.',
          check: ['Straps and buckles are intact and adjusted so the fins stay on without pinching.', 'You try them on with your boots.', 'The blades have no cracks.'] }
      ]
    },
    reg: {
      svg: '#gx-reg',
      caption: 'A first stage regulator clamped to a tank valve. Numbers match the list above.',
      items: [
        { id: 'valve', name: 'Tank valve', x: 110, y: 790, ax: 300, ay: 745,
          what: 'The chrome-plated brass valve on top of the tank, with a handwheel on its side.',
          does: 'Opens and shuts the air. The handwheel turns counterclockwise to open. The regulator attaches to the valve outlet and seals against it with an O-ring.',
          check: ['The O-ring is in place and not damaged.', 'The handwheel turns smoothly.', 'The valve is fully open before you dive.'] },
        { id: 'first', name: 'First stage', x: 745, y: 385, ax: 650, ay: 495,
          what: 'The metal body that clamps onto the tank valve (a yoke clamp with a screw knob is shown), with ports for all the hoses.',
          does: 'Takes the very high pressure in the tank and reduces it to a much lower intermediate pressure, which it sends down the hoses.',
          check: ['It sits straight on the valve and the yoke screw is snug.', 'There are no air leaks at the connection.', 'The dust cap stays on whenever it is not mounted on a tank.'] },
        { id: 'second', name: 'Primary second stage', x: 890, y: 75, ax: 1030, ay: 170,
          what: 'The mouthpiece you breathe from, with a purge button on the front.',
          does: 'Lowers the pressure the rest of the way to match the water around you, and releases air each time you inhale. Exhaled bubbles leave through a one-way valve, and the purge button clears water out of it.',
          check: ['Breathe from it and press the purge button.', 'The mouthpiece is in good shape.', 'The hose is routed over your shoulder so it does not drag.'] },
        { id: 'octopus', name: 'Octopus / Alternate Air Source', x: 945, y: 425, ax: 1112, ay: 560,
          what: 'A second regulator, usually bright yellow.',
          does: 'Gives your buddy air if they run out, or gives you a backup if your own regulator fails. The bright color and a secure clip make it easy to find quickly.',
          check: ['It breathes freely.', 'You and your buddy both know where it is.', 'It is clipped in a spot you can reach quickly.'] },
        { id: 'spg', name: 'Submersible Pressure Gauge (SPG)', x: 1290, y: 1010, ax: 1128, ay: 1010,
          what: 'A gauge on the end of the high pressure hose.',
          does: 'Shows how much air is left in the tank, so you can end the dive with plenty of air in reserve.',
          check: ['It reads a full tank when the valve is open.', 'Watch the needle as you breathe in and out: it should not jump or drop quickly.', 'Check it often during the dive.'] },
        { id: 'hphose', name: 'High Pressure Hose', x: 840, y: 770, ax: 870, ay: 655,
          what: 'The thin hose that runs from the first stage to the submersible pressure gauge.',
          does: 'Carries full tank pressure to the gauge so you can read it. It is the only hose that carries that much pressure, and it goes only to the gauge.',
          check: ['The hose is not cracked, bulging or leaking.', 'The fittings at both ends are tight.', 'Never connect it to anything but the gauge.'] },
        { id: 'inflator', name: 'Low Pressure Hose (Inflator)', x: 850, y: 1110, ax: 508, ay: 1110,
          what: 'A hose that runs from the first stage to the BCD inflator.',
          does: 'Carries air at the lower intermediate pressure to your BCD. When you press the inflator button, air flows in to add buoyancy.',
          check: ['The connector clicks onto the BCD inflator and releases cleanly.', 'The button adds air and stops when you let go.', 'The hose is not cracked or kinked.'] }
      ]
    }
  };

  var state = { view: 'kit', id: null };
  var chips = $('#gx-chips'), card = $('#gx-card');

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function buildMarks(key) {
    var v = VIEWS[key], svg = $(v.svg), g = svg.querySelector('.gx-marks');
    g.innerHTML = '';
    v.items.forEach(function (it, i) {
      var m = document.createElementNS(NS, 'g');
      m.setAttribute('class', 'gx-mark'); m.setAttribute('data-item', it.id);
      m.innerHTML = '<line class="gx-lead" x1="' + it.x + '" y1="' + it.y + '" x2="' + it.ax + '" y2="' + it.ay + '"></line>' +
        '<circle class="gx-dot" cx="' + it.ax + '" cy="' + it.ay + '" r="9"></circle>' +
        '<circle class="gx-num" cx="' + it.x + '" cy="' + it.y + '" r="46"></circle>' +
        '<text x="' + it.x + '" y="' + (it.y + 16) + '" text-anchor="middle">' + (i + 1) + '</text>';
      g.appendChild(m);
    });
  }
  function buildChips() {
    var v = VIEWS[state.view];
    chips.innerHTML = '';
    v.items.forEach(function (it, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.dataset.item = it.id;
      b.innerHTML = '<span class="gx-n">' + (i + 1) + '</span>' + esc(it.name);
      chips.appendChild(b);
    });
  }
  function currentItem() {
    return VIEWS[state.view].items.filter(function (i) { return i.id === state.id; })[0];
  }
  function render() {
    var v = VIEWS[state.view], it = currentItem();
    root.classList.toggle('is-reg', state.view === 'reg');
    $$('.gx-svg').forEach(function (s) { if (('#' + s.id) !== v.svg) s.setAttribute('hidden', ''); else s.removeAttribute('hidden'); });
    $$('[data-view]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === state.view)); });
    $('#gx-caption').textContent = v.caption;
    $$('#gx-chips button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.item === state.id)); });
    $$('.gx-part, .gx-mark').forEach(function (n) { n.classList.toggle('is-sel', n.dataset.item === state.id && n.closest('svg').id === v.svg.slice(1)); });
    var idx = v.items.indexOf(it) + 1;
    var h = '<h3><span class="gx-n">' + idx + '</span>' + esc(it.name) + '</h3>' +
      '<p class="gx-what">' + esc(it.what) + '</p>' +
      '<h4>What it does</h4><p>' + esc(it.does) + '</p>' +
      '<h4>Check before the dive</h4><ul>' + it.check.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>';
    if (it.switchTo) h += '<p><button type="button" class="gx-go" data-go="' + it.switchTo + '">See the regulator close up</button></p>';
    if (it.link) h += '<p class="gx-link">Related: <a href="' + it.link[0] + '">' + esc(it.link[1]) + '</a></p>';
    card.innerHTML = h;
  }
  function select(id) { state.id = id; render(); }
  function setView(key) {
    state.view = key; state.id = VIEWS[key].items[0].id;
    buildChips(); render();
  }

  chips.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) select(b.dataset.item); });
  root.addEventListener('click', function (e) {
    var t = e.target.closest('.gx-part, .gx-mark');
    if (t && t.dataset.item) { select(t.dataset.item); return; }
    var v = e.target.closest('[data-view]'); if (v) { setView(v.dataset.view); return; }
    var g = e.target.closest('[data-go]'); if (g) { setView(g.dataset.go); }
  });

  buildMarks('kit'); buildMarks('reg');
  setView('kit');
})();
