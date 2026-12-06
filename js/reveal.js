/* Reveal on scroll (IntersectionObserver) */
(function () {
  'use strict';
  var A7 = window.A7, $ = A7.$, $$ = A7.$$, reduceMotion = A7.reduceMotion;

  (function initReveal() {
    var targets = $$('[data-reveal], .anatomy__leaders');
    if (!('IntersectionObserver' in window)) {
      targets.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (el) { io.observe(el); });
  })();
})();
