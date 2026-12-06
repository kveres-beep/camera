/* Gallery: click-to-fall physics, counter, EXIF typing */
(function () {
  'use strict';
  var A7 = window.A7, $ = A7.$, $$ = A7.$$, reduceMotion = A7.reduceMotion;

  (function initGallery() {
    var stack = $('.gallery__stack');
    if (!stack) return;
    var stage = stack.closest('.stage');
    var shots = $$('.shot', stack);
    var counter = $('[data-counter]');
    var hint = $('[data-hint]');
    var resetBtn = $('[data-reset]');
    var HINT_DEFAULT = hint.textContent;
    var HINT_END = 'Це всі кадри — натисни «Скинути», щоб почати знову';

    /* TODO: only DSC02379 comes from the Figma design. The other EXIF values are
       placeholders — replace them with the real data of your photos. */
    var EXIF = [
      { file: 'DSC02379', iso: '100',  aperture: 'f/5.6', shutter: '1/250 с', focal: '70 мм', meta: '2362×1575 · 1,66 МБ · EV 0' },
      { file: 'DSC02395', iso: '400',  aperture: 'f/4',   shutter: '1/125 с', focal: '35 мм', meta: '2362×1575 · 1,48 МБ · EV -0,3' },
      { file: 'DSC02266', iso: '200',  aperture: 'f/8',   shutter: '1/500 с', focal: '50 мм', meta: '2362×1575 · 1,72 МБ · EV 0' },
      { file: 'DSC02136', iso: '800',  aperture: 'f/2.8', shutter: '1/60 с',  focal: '28 мм', meta: '2362×1575 · 1,35 МБ · EV +0,7' },
      { file: 'DSC01959', iso: '1600', aperture: 'f/5.6', shutter: '1/160 с', focal: '70 мм', meta: '2362×1575 · 1,58 МБ · EV 0' },
      { file: 'DSC01550', iso: '3200', aperture: 'f/4',   shutter: '1/100 с', focal: '45 мм', meta: '2362×1575 · 1,63 МБ · EV -0,7' },
      { file: 'DSC03121', iso: '5000', aperture: 'f/3.5', shutter: '1/80 с',  focal: '28 мм', meta: '2362×1575 · 1,81 МБ · EV +0,3' }
    ];
    var exifEls = {};
    ['file', 'iso', 'aperture', 'shutter', 'focal', 'meta'].forEach(function (k) {
      exifEls[k] = $('[data-exif="' + k + '"]');
    });

    var state = shots.map(function (el, i) { return { el: el, k: i, fallen: false, anim: null }; });
    var fallenCount = 0;
    var typeToken = 0;

    function z() { state.forEach(function (s) { s.el.style.zIndex = String(10 - s.k); }); }
    z();

    function topIndex() {
      for (var i = 0; i < state.length; i++) if (!state[i].fallen) return i;
      return -1;
    }

    /* --- typewriter ---------------------------------------------------- */
    var headEl = $('.exif__head:not([data-exif])');
    var labelEls = $$('.exif__label');
    var staticText = new Map();
    [headEl].concat(labelEls).forEach(function (el) { if (el) staticText.set(el, el.textContent); });

    function stopTyping() {
      typeToken++;
      $$('.exif .is-typing').forEach(function (el) { el.classList.remove('is-typing'); });
    }

    /* items: [{ el, text }] typed one after another, like a typewriter */
    function typeSequence(items) {
      stopTyping();
      var token = typeToken;
      if (reduceMotion) { items.forEach(function (it) { it.el.textContent = it.text; }); return; }
      items.forEach(function (it) { it.el.textContent = ''; });
      var idx = 0;
      function nextItem() {
        if (token !== typeToken || idx >= items.length) return;
        var it = items[idx++], i = 0;
        it.el.classList.add('is-typing');
        (function tick() {
          if (token !== typeToken) return;
          i++;
          it.el.textContent = it.text.slice(0, i);
          if (i < it.text.length) {
            setTimeout(tick, 45 + Math.random() * 55);       /* uneven key presses */
          } else {
            setTimeout(function () { it.el.classList.remove('is-typing'); nextItem(); }, 170);
          }
        })();
      }
      setTimeout(nextItem, 120);
    }

    var KEYS = ['file', 'iso', 'aperture', 'shutter', 'focal', 'meta'];
    function currentData() { var t = topIndex(); return EXIF[t === -1 ? state.length - 1 : t]; }

    /* mode: 'static' (no animation) | 'values' (new photo) | 'all' (first appearance, labels too) */
    function showExif(mode) {
      var d = currentData();
      if (mode !== 'all') staticText.forEach(function (txt, el) { el.textContent = txt; });  /* undo a half-typed first pass */
      if (mode === 'static') {
        stopTyping();
        KEYS.forEach(function (k) { exifEls[k].textContent = d[k]; });
        return;
      }
      var items = [];
      if (mode === 'all') {
        items.push({ el: headEl, text: staticText.get(headEl) });
        items.push({ el: exifEls.file, text: d.file });
        var rows = ['iso', 'aperture', 'shutter', 'focal'];
        labelEls.forEach(function (lab, n) {
          items.push({ el: lab, text: staticText.get(lab) });
          items.push({ el: exifEls[rows[n]], text: d[rows[n]] });
        });
        items.push({ el: exifEls.meta, text: d.meta });
      } else {
        KEYS.forEach(function (k) { items.push({ el: exifEls[k], text: d[k] }); });
      }
      typeSequence(items);
    }

    function updateUI(mode) {
      var t = topIndex();
      var shown = t === -1 ? state.length : t + 1;
      counter.textContent = String(shown).padStart(2, '0') + ' / ' + String(state.length).padStart(2, '0');
      hint.textContent = t === -1 ? HINT_END : HINT_DEFAULT;
      resetBtn.disabled = fallenCount === 0;
      state.forEach(function (s, i) { s.el.classList.toggle('is-top', i === t); });
      showExif(mode);
    }

    /* --- straight fall to the very end of the page ---------------------- */
    var END_GAP = 16;                       /* px between the card and the page bottom */
    function docBottom() { return Math.max(document.documentElement.scrollHeight, document.body.scrollHeight); }
    function distanceToEnd(el) {
      var prev = el.style.transform;
      el.style.transform = '';
      var r = el.getBoundingClientRect();
      var d = docBottom() - (r.bottom + window.scrollY) - END_GAP;
      el.style.transform = prev;
      return Math.max(0, d);
    }

    function fall(s) {
      if (s.fallen) return;
      s.fallen = true;
      fallenCount++;
      updateUI('values');

      var el = s.el;
      el.classList.remove('is-returning');
      el.classList.add('is-falling');
      el.style.zIndex = '50';

      if (reduceMotion) { el.classList.add('is-fallen'); return; }

      var D = distanceToEnd(el);
      s.dist = D;
      var g = 5200 * Math.max(0.6, el.getBoundingClientRect().height / 500);
      var y = 0, vy = 0, last = performance.now();
      s.anim = true;

      function frame(now) {
        if (!s.anim) return;
        var dt = Math.min(0.032, (now - last) / 1000);
        last = now;
        vy += g * dt;
        y += vy * dt;
        if (y >= D) {                      /* no bounce: the card simply lands and stays */
          y = D;
          s.anim = false;
          s.landed = true;
          el.classList.add('is-landed');
          el.style.zIndex = '40';
          /* the card lands, then fades away instead of staying at the bottom of the page */
          setTimeout(function () { if (s.landed) el.classList.add('is-fallen'); }, 350);
        }
        el.style.transform = 'translateY(' + y.toFixed(1) + 'px)';
        if (s.anim) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }

    window.addEventListener('resize', function () {
      state.forEach(function (s) {
        if (s.landed) s.el.style.transform = 'translateY(' + distanceToEnd(s.el).toFixed(1) + 'px)';
      });
    });

    function reset() {
      var fallen = state.filter(function (s) { return s.fallen; });
      if (!fallen.length) return;
      /* bottom cards return first so the stack rebuilds in order */
      fallen.slice().reverse().forEach(function (s, n) {
        s.anim = false; s.landed = false;
        var el = s.el;
        var delay = reduceMotion ? 0 : n * 90;
        el.classList.remove('is-falling', 'is-landed');
        el.classList.add('is-returning');
        el.style.transitionDelay = delay + 'ms';
        el.style.zIndex = '50';
        void el.offsetWidth;
        el.classList.remove('is-fallen');
        el.style.transform = '';
        setTimeout(function () {
          el.classList.remove('is-returning');
          el.style.transitionDelay = '';
          el.style.zIndex = String(10 - s.k);
        }, delay + 1300);
        s.fallen = false;
      });
      fallenCount = 0;
      updateUI('values');
    }

    state.forEach(function (s) {
      s.el.addEventListener('click', function () { fall(s); });
    });
    resetBtn.addEventListener('click', reset);
    updateUI('static');

    /* first time the parameters panel scrolls into view, type everything out */
    var exifBox = $('.exif');
    if (exifBox && 'IntersectionObserver' in window && !reduceMotion) {
      var typedOnce = false;
      var io = new IntersectionObserver(function (entries) {
        if (typedOnce || !entries[0].isIntersecting) return;
        typedOnce = true; io.disconnect();
        showExif('all');
      }, { threshold: 0.6 });
      io.observe(exifBox);
    }
  })();
})();
