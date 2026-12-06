/* Purchase flow: window over a blurred page. Cart (one product + quantity) → details → payment → done.
   DEMO ONLY: nothing is sent anywhere and no payment is processed. */
(function () {
  'use strict';
  var A7 = window.A7, $ = A7.$, $$ = A7.$$;

  var PRODUCTS = {
    body: { name: 'Sony Alpha 7 IV · Body', short: 'Body', desc: 'Тільки корпус — якщо вже є оптика', price: 2499 },
    kit:  { name: 'Sony Alpha 7 IV · Kit',  short: 'Kit',  desc: 'Корпус + універсальний зум-об’єктив FE 28–70', price: 2699 }
  };
  /* TODO: demo promo code — replace with a real rule/backend */
  var PROMOS = { A7IV10: 0.1 };
  var MAX_QTY = 9, KEY = 'a7iv-cart-v2';

  var root = $('#checkout');
  if (!root) return;
  var panel = $('.co__panel', root);
  var steps = $$('[data-step]', root);
  var countEl = $('[data-cart-count]');
  var lastFocus = null, step = 1;
  var s = { product: 'body', qty: 1, promo: null, delivery: 'np', pay: 'card' };

  var COPY = {
    1: { label: '/01&nbsp;&nbsp;КОШИК', title: 'Кошик', lead: 'Оберіть комплектацію й перевірте товар. Доставка по Україні безкоштовна, гарантія — 2 роки.', back: '' },
    2: { label: '/02&nbsp;&nbsp;ДАНІ', title: 'Дані доставки', lead: 'Вкажіть контакти та спосіб доставки. Перед відправкою ми зателефонуємо для підтвердження.', back: '← Назад до кошика' },
    3: { label: '/03&nbsp;&nbsp;ОПЛАТА', title: 'Оплата', lead: 'Платіж захищено шифруванням. Дані картки не зберігаються.', back: '← Назад до даних' },
    4: { label: '/04&nbsp;&nbsp;ГОТОВО', title: 'Дякуємо!', lead: 'Підтвердження та трекінг-номер надійдуть на вашу пошту.', back: '' }
  };

  function load() {
    try {
      var r = JSON.parse(localStorage.getItem(KEY) || '{}');
      if (PRODUCTS[r.product]) s.product = r.product;
      var q = parseInt(r.qty, 10); if (q > 0) s.qty = Math.min(q, MAX_QTY);
      s.hasCart = !!r.hasCart;
    } catch (e) { /* ignore */ }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ product: s.product, qty: s.qty, hasCart: s.hasCart })); } catch (e) { /* ignore */ } }
  function usd(n) { return '$' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function totals() {
    var sub = PRODUCTS[s.product].price * s.qty;
    var disc = s.promo ? sub * PROMOS[s.promo] : 0;
    return { sub: sub, disc: disc, total: sub - disc };
  }

  /* --- rendering -------------------------------------------------------- */
  function render() {
    var p = PRODUCTS[s.product], t = totals();
    root.dataset.sel = s.product;
    $$('[data-product]', root).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.product === s.product)); });
    $$('[data-delivery]', root).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.delivery === s.delivery)); });
    $$('[data-pay]', root).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.pay === s.pay)); });
    var label = p.name + (s.qty > 1 ? ' × ' + s.qty : '');
    $$('[data-sum-name]', root).forEach(function (e) { e.textContent = label; });
    $$('[data-sum-price]', root).forEach(function (e) { e.textContent = usd(t.sub); });
    $$('[data-sum-total]', root).forEach(function (e) { e.textContent = usd(t.total); });
    $$('[data-sum-discount]', root).forEach(function (e) { e.hidden = !s.promo; });
    $$('[data-sum-discount-label]', root).forEach(function (e) { e.textContent = 'Промокод ' + (s.promo || ''); });
    $$('[data-sum-discount-value]', root).forEach(function (e) { e.textContent = '−' + usd(t.disc); });
    $('[data-line-name]', root).textContent = p.name;
    $('[data-line-desc]', root).textContent = p.desc;
    $('[data-line-price]', root).textContent = usd(t.sub);
    $('[data-qty-value]', root).textContent = s.qty;
    $('[data-qty="-1"]', root).disabled = s.qty <= 1;
    $('[data-qty="1"]', root).disabled = s.qty >= MAX_QTY;
    $('[data-pay-cta]', root).textContent = s.pay === 'card' ? 'СПЛАТИТИ ' + usd(t.total) : 'ПІДТВЕРДИТИ ЗАМОВЛЕННЯ';
    $('[data-np-fields]', root).hidden = s.delivery === 'pickup';
    $('[data-card-fields]', root).hidden = s.pay !== 'card';
    $('[data-cash-note]', root).hidden = s.pay !== 'cash';
    if (countEl) { countEl.textContent = s.qty; countEl.hidden = !s.hasCart; }
  }

  function setStep(n, focus) {
    step = n; warnedStep = 0;
    steps.forEach(function (el) { el.hidden = el.dataset.step !== String(n); });
    $$('[data-step-label]', root).forEach(function (li) {
      var k = +li.dataset.stepLabel;
      li.classList.toggle('is-active', k === n);
      li.classList.toggle('is-done', k < n);
      if (k === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    var c = COPY[n];
    $('[data-note-label]', root).innerHTML = c.label;
    $('[data-note-title]', root).textContent = c.title;
    var lead = c.lead;
    if (n === 3 && s.pay === 'cash') lead = 'Передплата не потрібна — оплатіть замовлення при отриманні.';
    $('[data-lead]', root).textContent = lead;
    var back = $('[data-back]', root);
    back.hidden = !c.back; back.textContent = c.back;
    panel.scrollTop = 0;
    render();
    if (focus !== false) {
      var target = $('.co__step[data-step="' + n + '"] input, .co__step[data-step="' + n + '"] .tile, .done__title', root);
      var el = $('[data-step="' + n + '"]', root);
      target = n === 4 ? $('.done__title', el) : $('input, button', el);
      if (target) target.focus({ preventScroll: true });
    }
  }

  /* --- open / close ----------------------------------------------------- */
  function open(product) {
    if (product && PRODUCTS[product]) { s.product = product; if (!s.hasCart) s.qty = 1; }
    s.hasCart = true; s.promo = null; save();
    lastFocus = document.activeElement;
    root.hidden = false; root.removeAttribute('aria-hidden');
    void root.offsetWidth;
    root.classList.add('is-open');
    document.body.classList.add('is-locked');
    clearErrors(); var pr = $('#co-promo'); if (pr) pr.value = '';
    setStep(1, false);
    setTimeout(function () { root.focus({ preventScroll: true }); }, 0);
  }
  function close() {
    root.classList.remove('is-open');
    root.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    setTimeout(function () { if (!root.classList.contains('is-open')) root.hidden = true; }, 350);
    if (step === 4) { s.hasCart = false; s.qty = 1; save(); render(); resetForms(); }
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function resetForms() { $$('input', root).forEach(function (i) { i.value = ''; }); clearErrors(); }

  document.addEventListener('click', function (e) {
    var add = e.target.closest('[data-add]');
    if (add) { open(add.dataset.add); return; }
    if (e.target.closest('[data-open-cart]')) { open(null); return; }
  });
  root.addEventListener('mousedown', function (e) { if (e.target === root) close(); });
  document.addEventListener('keydown', function (e) {
    if (!root.classList.contains('is-open')) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'Tab') {                       /* focus trap */
      var f = $$('button:not([disabled]), input:not([disabled]), [tabindex="0"]', panel).filter(function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === root)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  root.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('[data-close]')) { close(); return; }
    if (t.closest('[data-back]')) { setStep(step - 1); return; }
    var b;
    if ((b = t.closest('[data-product]'))) { s.product = b.dataset.product; s.promo = null; clearError('promo'); save(); render(); return; }
    if ((b = t.closest('[data-delivery]'))) { s.delivery = b.dataset.delivery; clearErrors(); render(); return; }
    if ((b = t.closest('[data-pay]'))) { s.pay = b.dataset.pay; clearErrors(); setStep(3, false); return; }
    if ((b = t.closest('[data-qty]'))) {
      s.qty = Math.max(1, Math.min(MAX_QTY, s.qty + parseInt(b.dataset.qty, 10)));
      save(); render(); return;
    }
    if (t.closest('[data-track]')) {
      var st = $('[data-track-status]', root);
      st.hidden = false; st.textContent = 'Статус: замовлення прийнято, готуємо до відправки.';
    }
  });

  /* --- validation -------------------------------------------------------- */
  function field(name) { return $('[data-field="' + name + '"]', root); }
  function setError(name, msg) {
    var f = field(name); if (!f) return;
    f.classList.add('is-invalid');
    $('.field__error', f).textContent = msg;
    $('input', f).setAttribute('aria-invalid', 'true');
  }
  function clearError(name) {
    var f = field(name); if (!f) return;
    f.classList.remove('is-invalid');
    $('.field__error', f).textContent = '';
    $('input', f).removeAttribute('aria-invalid');
  }
  function clearErrors() { $$('[data-field]', root).forEach(function (f) { clearError(f.dataset.field); }); }
  function val(name) { return $('#co-' + name, root).value.trim(); }
  /* Prototype behaviour: the first press with missing/invalid data shows the errors,
     pressing the button again on the same step lets the user through anyway. */
  var warnedStep = 0;
  function failFirst(errs) {
    clearErrors();
    var names = Object.keys(errs);
    if (!names.length) return true;
    if (warnedStep === step) return true;
    warnedStep = step;
    names.forEach(function (n) { setError(n, errs[n]); });
    $('#co-' + names[0], root).focus();
    return false;
  }
  $$('input', root).forEach(function (i) {
    i.addEventListener('input', function () { var f = i.closest('[data-field]'); if (f) clearError(f.dataset.field); });
  });

  function validPhone(v) { var d = v.replace(/\D/g, ''); return /^[+\d\s()\-]+$/.test(v) && d.length >= 10 && d.length <= 13; }
  function validExp(v) {
    var m = /^(\d{2})\s*\/?\s*(\d{2})$/.exec(v); if (!m) return false;
    var mo = +m[1], yr = 2000 + +m[2], now = new Date();
    if (mo < 1 || mo > 12) return false;
    return yr > now.getFullYear() || (yr === now.getFullYear() && mo >= now.getMonth() + 1);
  }
  function luhnLen(v) { return v.replace(/\s/g, '').length === 16 && /^\d+$/.test(v.replace(/\s/g, '')); }

  /* input masks */
  $('#co-card').addEventListener('input', function (e) {
    var d = e.target.value.replace(/\D/g, '').slice(0, 16);
    e.target.value = d.replace(/(\d{4})(?=\d)/g, '$1 ');
  });
  $('#co-exp').addEventListener('input', function (e) {
    var d = e.target.value.replace(/\D/g, '').slice(0, 4);
    e.target.value = d.length > 2 ? d.slice(0, 2) + ' / ' + d.slice(2) : d;
  });
  $('#co-cvv').addEventListener('input', function (e) { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 3); });

  /* --- step submits ------------------------------------------------------ */
  $('[data-step="1"]', root).addEventListener('submit', function (e) {
    e.preventDefault();
    var code = val('promo').toUpperCase();
    s.promo = null;
    if (code) {
      if (PROMOS[code]) s.promo = code;
      else { render(); if (!failFirst({ promo: 'Промокод недійсний або прострочений' })) return; }
    }
    clearErrors(); setStep(2);
  });

  $('[data-step="2"]', root).addEventListener('submit', function (e) {
    e.preventDefault();
    var er = {};
    if (val('first').length < 2) er.first = 'Вкажіть імʼя';
    if (val('last').length < 2) er.last = 'Вкажіть прізвище';
    if (!validPhone(val('phone'))) er.phone = 'Невірний формат телефону';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('email'))) er.email = 'Невірна адреса email';
    if (s.delivery === 'np') {
      if (val('city').length < 2) er.city = 'Вкажіть місто';
      if (!val('dept')) er.dept = 'Вкажіть відділення';
    }
    if (failFirst(er)) setStep(3);
  });

  $('[data-step="3"]', root).addEventListener('submit', function (e) {
    e.preventDefault();
    var er = {};
    if (s.pay === 'card') {
      if (!luhnLen(val('card'))) er.card = 'Номер картки має 16 цифр';
      if (!validExp(val('exp'))) er.exp = 'Невірна або прострочена дата';
      if (!/^\d{3}$/.test(val('cvv'))) er.cvv = 'CVV — 3 цифри';
      if (val('holder').length < 3) er.holder = 'Вкажіть імʼя на картці';
    }
    if (!failFirst(er)) return;
    var id = 'A7-' + (2000 + Math.floor(Math.random() * 8000));
    var t = totals();
    $('[data-done-title]', root).textContent = '№' + id + ' прийнято';
    $('[data-done-id]', root).textContent = '№' + id;
    $('[data-done-item]', root).textContent = PRODUCTS[s.product].name + (s.qty > 1 ? ' × ' + s.qty : '') + ' · ' + usd(t.total);
    $('[data-track-status]', root).hidden = true;
    setStep(4);
  });

  load();
  render();
})();
