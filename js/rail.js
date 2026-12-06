/* Scroll progress bar + side rail with the current section highlighted */
(function () {
  'use strict';
  var A7 = window.A7, $ = A7.$, $$ = A7.$$;
  var bar = $('[data-progress]');
  var links = $$('[data-rail]');
  var secs = links.map(function (a) { return document.getElementById(a.dataset.rail); });
  var ticking = false;

  function update() {
    ticking = false;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0).toFixed(4) + ')';
    var mid = window.innerHeight * 0.4, cur = -1;
    secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= mid) cur = i; });
    links.forEach(function (a, i) {
      a.classList.toggle('is-active', i === cur);
      if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
})();
