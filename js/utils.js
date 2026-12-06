/* Shared helpers: window.A7 = { $, $$, reduceMotion } */
(function () {
  'use strict';
  window.A7 = {
    reduceMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    $: function (s, r) { return (r || document).querySelector(s); },
    $$: function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  };
})();
