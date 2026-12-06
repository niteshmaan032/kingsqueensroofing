/* ==========================================================================
   Royal Roofing Queens: blog.html (loads after js/kingsqueens.js)
   Topic chips + the kit pager (six posts a page, phones too).
   - "All": page 1 shows the featured post and two "Also new" posts above the
     grid, plus three grid cards: six in all. The three featured posts are
     also the first three grid items (data-in-featured), so the pager counts
     them; CSS hides them in the grid while the featured block shows them.
     Pages 2+ hide the featured block and show six grid cards.
   - A topic: the featured block hides, every matching post (featured ones
     included) goes in the grid, and the pager goes back to page 1.
   ========================================================================== */
(function () {
  'use strict';

  var list = document.getElementById('kq-bl-posts');
  var chips = Array.prototype.slice.call(document.querySelectorAll('.kq-bl-chip[data-filter]'));
  if (!list || !chips.length) return;

  var featured = document.querySelector('[data-kq-bl-featured]');
  var count = document.querySelector('[data-kq-bl-count]');
  var heading = document.querySelector('[data-kq-bl-heading]');
  var kicker = document.querySelector('[data-kq-bl-kicker]');
  var defaults = { heading: heading ? heading.textContent : '', kicker: kicker ? kicker.textContent : '' };
  var items = Array.prototype.slice.call(list.children);
  var topic = 'all';

  function showFeatured(page) {
    if (featured) featured.hidden = !(topic === 'all' && page === 1);
  }

  // The kit fires this on every page render (first render, page change, refresh).
  list.addEventListener('kq:paged', function (event) { showFeatured(event.detail.page); });

  function apply(next, label) {
    topic = next;
    var all = topic === 'all';
    list.setAttribute('data-view', all ? 'all' : 'topic');
    chips.forEach(function (chip) { chip.setAttribute('aria-pressed', String(chip.getAttribute('data-filter') === topic)); });

    var shown = 0;
    items.forEach(function (item) {
      if (all || item.getAttribute('data-topic') === topic) { item.removeAttribute('data-kq-out'); shown++; }
      else item.setAttribute('data-kq-out', '');
    });

    if (heading) heading.textContent = all ? defaults.heading : label;
    if (kicker) kicker.textContent = all ? defaults.kicker : 'Topic';
    if (count) count.textContent = all ? 'Showing all ' + shown + ' articles' : 'Showing ' + shown + ' articles on ' + label;

    if (window.kqPager) window.kqPager.refresh(list, true);
    showFeatured(1);
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      if (chip.getAttribute('aria-pressed') === 'true') return;
      apply(chip.getAttribute('data-filter'), chip.getAttribute('data-label') || '');
    });
  });
}());
