// Topics dropdown: opens on hover (mouse) via CSS, and on tap / Enter / Space via this script.
(function () {
  var dd = document.querySelector('.nav-dropdown');
  if (dd) {
    var btn = dd.querySelector('.nav-dropdown-toggle');
    var set = function (open) {
      dd.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    };
    btn.addEventListener('click', function () { set(!dd.classList.contains('is-open')); });
    document.addEventListener('click', function (e) { if (!dd.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && dd.classList.contains('is-open')) { set(false); btn.focus(); }
    });
    dd.addEventListener('focusout', function (e) {
      if (e.relatedTarget && !dd.contains(e.relatedTarget)) set(false);
    });
  }

  // Scuba sub-nav: on small screens, scroll the current tab into view
  var list = document.querySelector('.subnav-list');
  var current = list && list.querySelector('[aria-current="page"]');
  if (current) list.scrollLeft = Math.max(0, current.offsetLeft - 24);
})();
