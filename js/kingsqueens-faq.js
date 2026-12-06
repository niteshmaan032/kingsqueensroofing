/* Royal Roofing Queens: FAQ page (faq.html).
   Loads after js/kingsqueens.js. Live search across all ten topics (with
   highlighted matches and per-topic counts) and a numbered topic index that
   follows the reader. One answer open at a time comes from the kit's
   [data-accordion] on .kq-fq-body. */
(function () {
  'use strict';
  function toArray(list) { return Array.prototype.slice.call(list); }

  var groups = toArray(document.querySelectorAll('.kq-fq-group'));
  var indexLinks = toArray(document.querySelectorAll('.kq-fq-index a[href^="#"]'));
  if (!groups.length) return;
  function linkFor(group) { return indexLinks.filter(function (a) { return a.getAttribute('href') === '#' + group.id; })[0]; }

  /* ---------- The numbered index follows the reader ---------- */
  var index = document.querySelector('.kq-fq-index');
  var updateActive = function () {};
  if (index) {
    var activeId = null;
    var setActive = function (id) {
      if (id === activeId) return;
      activeId = id;
      indexLinks.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + id;
        a.classList.toggle('is-active', on);
        if (on) {
          a.setAttribute('aria-current', 'true');
          // Sideways row (below 1200px): keep the active tab in view.
          var list = a.closest('.kq-fq-index__list');
          if (list && list.scrollWidth > list.clientWidth) list.scrollTo({ left: a.parentNode.offsetLeft - 20, behavior: 'smooth' });
        } else {
          a.removeAttribute('aria-current');
        }
      });
    };
    // Active topic = the last visible group whose top has passed just below the index bar.
    var ticking = false;
    updateActive = function () {
      ticking = false;
      var line = index.getBoundingClientRect().bottom + 40, current = null;
      var visible = groups.filter(function (g) { return !g.hidden; });
      visible.forEach(function (g) { if (g.getBoundingClientRect().top <= line) current = g.id; });
      if (!current && visible[0]) current = visible[0].id;
      if (current) setActive(current);
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(updateActive); } }, { passive: true });
    window.addEventListener('resize', updateActive);
    indexLinks.forEach(function (a) { a.addEventListener('click', function () { setActive(a.getAttribute('href').slice(1)); }); });
    updateActive();
  }

  /* ---------- Live search ---------- */
  var search = document.getElementById('kq-fq-search');
  if (!search) return;
  var status = document.querySelector('[data-faq-status]');
  var empty = document.querySelector('[data-faq-empty]');
  var quick = toArray(document.querySelectorAll('[data-faq-term]'));
  var defaultStatus = status ? status.textContent : '';
  var timer;
  function norm(s) { return s.toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim(); }
  // Highlight matches in the question and answer text (links stay intact).
  function unmark(root) {
    toArray(root.querySelectorAll('mark')).forEach(function (m) { m.replaceWith(document.createTextNode(m.textContent)); });
    root.normalize();
  }
  // Same length as the original text, so match positions line up.
  function fold(s) { return s.toLowerCase().replace(/[‘’]/g, "'"); }
  function mark(root, q) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      var i = fold(node.nodeValue).indexOf(q);
      while (i !== -1) {
        var hit = node.splitText(i), rest = hit.splitText(q.length), m = document.createElement('mark');
        hit.parentNode.replaceChild(m, hit); m.appendChild(hit);
        node = rest; i = fold(node.nodeValue).indexOf(q);
      }
    });
  }
  function runSearch() {
    var raw = search.value.trim(), q = norm(raw), matches = 0, firstOpened = false;
    groups.forEach(function (group) {
      var inGroup = 0;
      toArray(group.querySelectorAll('details')).forEach(function (d) {
        var hit = !q || norm(d.textContent).indexOf(q) !== -1;
        d.hidden = !hit;
        // Open the first match on the page so its answer shows at once.
        d.open = !!q && hit && !firstOpened;
        if (q && hit) firstOpened = true;
        unmark(d);
        if (q && hit) mark(d, q);
        if (hit) inGroup++;
      });
      group.hidden = inGroup === 0;
      matches += inGroup;
      var c = group.querySelector('[data-group-count]');
      if (c) c.textContent = inGroup + (inGroup === 1 ? ' question' : ' questions');
      var link = linkFor(group);
      if (link) link.parentNode.classList.toggle('is-empty', inGroup === 0);
    });
    if (empty) empty.hidden = matches !== 0;
    quick.forEach(function (b) { b.setAttribute('aria-pressed', String(!!q && norm(b.getAttribute('data-faq-term')) === q)); });
    if (status) {
      status.textContent = !q ? defaultStatus
        : matches === 0 ? 'No questions match “' + raw + '”'
        : matches + (matches === 1 ? ' question matches' : ' questions match') + ' “' + raw + '”';
    }
    updateActive();
  }
  search.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(runSearch, 120); });
  search.addEventListener('search', runSearch);
  quick.forEach(function (b) {
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () {
      var term = b.getAttribute('data-faq-term');
      search.value = b.getAttribute('aria-pressed') === 'true' ? '' : term;
      runSearch();
      var first = document.querySelector('.kq-fq-group:not([hidden])');
      if (search.value && first) first.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
  var clear = document.querySelector('[data-faq-clear]');
  if (clear) clear.addEventListener('click', function () { search.value = ''; runSearch(); search.focus(); });
})();
