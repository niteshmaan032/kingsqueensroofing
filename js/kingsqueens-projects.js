/* Royal Roofing Queens: projects page (projects.html).
   Loads after js/kingsqueens.js, which pages the photo list six at a time
   (window.kqPager). This file adds the sidebar filter (counts per chip, back
   to page 1 on every change), the "Showing 1-6 of 30" line, a row-filler
   card when the last page leaves a row short, and the photo lightbox (a
   native <dialog>: Esc closes it and focus stays inside). */
(function () {
  'use strict';
  function toArray(list) { return Array.prototype.slice.call(list); }

  var list = document.getElementById('kq-pj-list');
  if (!list || !window.kqPager) return;
  var PER = parseInt(list.getAttribute('data-kq-pages'), 10) || 6;
  var cards = toArray(list.querySelectorAll('.kq-pj-card[data-work]'));
  var filler = list.querySelector('[data-filler]');
  var chips = toArray(document.querySelectorAll('.kq-pj-chip[data-filter]'));
  var count = document.querySelector('[data-project-count]');
  var featured = list.querySelector('[data-featured]');

  function inSet() { return cards.filter(function (c) { return !c.hasAttribute('data-kq-out'); }); }

  /* ---------- Counts on the chips ---------- */
  chips.forEach(function (chip) {
    var f = chip.getAttribute('data-filter');
    var n = f === 'all' ? cards.length : cards.filter(function (c) { return c.getAttribute('data-work') === f; }).length;
    var badge = chip.querySelector('.kq-pj-chip__n');
    if (badge) badge.textContent = n;
  });

  /* ---------- Row filler: complete the last row of a short page ---------- */
  var lastShown = 0;
  function columns() {
    var cs = getComputedStyle(list);
    if (cs.display !== 'grid') return 0;
    return cs.gridTemplateColumns.split(' ').filter(Boolean).length;
  }
  function fillRow() {
    if (!filler) return;
    var cols = columns(), gap = cols > 1 ? (cols - (lastShown % cols)) % cols : 0;
    filler.hidden = gap === 0;
    filler.style.gridColumn = gap > 1 ? 'span ' + gap : '';
  }

  /* ---------- Each page render: count line + filler ---------- */
  list.addEventListener('kq:paged', function (e) {
    var d = e.detail, n = d.shown.length;
    lastShown = n;
    if (count) {
      count.textContent = d.total === 0 ? 'No photos'
        : 'Showing ' + (d.first + 1) + '–' + (d.first + n) + ' of ' + d.total + (d.total === 1 ? ' photo' : ' photos');
    }
    fillRow();
  });
  var resizeTimer;
  window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(fillRow, 120); });
  // The kit rendered page 1 before this listener existed: render it again.
  window.kqPager.refresh(list, false);

  /* ---------- Filter: always back to page 1 ---------- */
  function applyFilter(work) {
    chips.forEach(function (chip) { chip.setAttribute('aria-pressed', String(chip.getAttribute('data-filter') === work)); });
    cards.forEach(function (card) {
      if (work === 'all' || card.getAttribute('data-work') === work) card.removeAttribute('data-kq-out');
      else card.setAttribute('data-kq-out', '');
    });
    window.kqPager.refresh(list, true);
  }
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () { applyFilter(chip.getAttribute('data-filter')); });
  });

  /* ---------- Lightbox: steps through every photo in the current filter ---------- */
  var lb = document.getElementById('kq-pj-lightbox');
  if (!lb) return;
  var q = function (sel) { return lb.querySelector(sel); };
  var el = {
    img: q('[data-lb-img]'), building: q('[data-lb-building]'), service: q('[data-lb-service]'),
    title: q('[data-lb-title]'), work: q('[data-lb-work]'), scope: q('[data-lb-scope]'), count: q('[data-lb-count]'),
    prev: q('[data-lb-prev]'), next: q('[data-lb-next]'), close: q('[data-lb-close]')
  };
  var items = [], index = 0, opener = null;
  var text = function (node, sel) { var n = node.querySelector(sel); return n ? n.textContent.trim() : ''; };

  function render() {
    var item = items[index];
    var img = item.querySelector('[data-p-img]');
    el.img.src = img.currentSrc || img.src;
    el.img.alt = img.alt;
    el.img.setAttribute('width', img.getAttribute('width'));
    el.img.setAttribute('height', img.getAttribute('height'));
    el.building.textContent = text(item, '[data-p-building]');
    var icon = item.querySelector('.kq-pj-tag use'), lbIcon = lb.querySelector('.kq-pj-tag use');
    if (icon && lbIcon) lbIcon.setAttribute('href', icon.getAttribute('href'));
    el.service.textContent = text(item, '[data-p-service]');
    el.title.textContent = text(item, '[data-p-title]');
    el.work.textContent = text(item, '[data-p-work]');
    el.scope.textContent = text(item, '[data-p-scope]');
    el.count.textContent = 'Photo ' + (index + 1) + ' of ' + items.length;
    el.prev.hidden = el.next.hidden = items.length < 2;
  }

  function open(card, trigger) {
    items = inSet();
    if (items.indexOf(card) === -1) items = [card].concat(items);   // spotlight photo outside the filter
    index = Math.max(0, items.indexOf(card));
    opener = trigger;
    render();
    document.documentElement.classList.add('kq-pj-lock');
    if (typeof lb.showModal === 'function') lb.showModal(); else lb.setAttribute('open', '');
    el.close.focus();
  }
  function close() {
    if (typeof lb.close === 'function' && lb.open) lb.close(); else { lb.removeAttribute('open'); onClosed(); }
  }
  // Return focus to the photo now showing: jump the grid to its page first.
  function onClosed() {
    document.documentElement.classList.remove('kq-pj-lock');
    var item = items[index], set = inSet(), pos = set.indexOf(item);
    if (item && pos !== -1 && opener && opener.closest('.kq-pj-card')) {
      if (item.hidden) window.kqPager.goTo(list, Math.floor(pos / PER) + 1);
      var btn = item.querySelector('.kq-pj-card__open');
      btn.focus({ preventScroll: true });
      var box = item.getBoundingClientRect();
      if (box.top < 0 || box.bottom > window.innerHeight) item.scrollIntoView({ block: 'center' });
    } else if (opener) {
      opener.focus({ preventScroll: true });
    }
  }
  function step(d) {
    if (items.length < 2) return;
    index = (index + d + items.length) % items.length;
    render();
  }

  cards.forEach(function (card) {
    var btn = card.querySelector('.kq-pj-card__open');
    if (btn) btn.addEventListener('click', function () { open(card, btn); });
  });
  if (featured) {
    toArray(document.querySelectorAll('[data-open-featured]')).forEach(function (btn) {
      btn.addEventListener('click', function () { open(featured, btn); });
    });
  }
  el.prev.addEventListener('click', function () { step(-1); });
  el.next.addEventListener('click', function () { step(1); });
  el.close.addEventListener('click', close);
  lb.addEventListener('close', onClosed);
  // A click on the dimmed backdrop (the dialog box itself, outside its content) closes.
  lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
  lb.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'Escape' && typeof lb.showModal !== 'function') close();
  });

  // Swipe between photos inside the lightbox on touch screens.
  var stage = q('.kq-pj-lb__stage'), sx = null;
  stage.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx;
    sx = null;
    if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
  });
})();
