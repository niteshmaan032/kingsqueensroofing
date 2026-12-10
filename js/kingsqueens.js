/* ==========================================================================
   Royal Roofing Queens: shared behaviour (every page)
   No dependencies. Each block looks for its own hooks and does nothing on
   pages without them.

     1. Desktop dropdown       .kq-nav__link[aria-controls] (1200px and up)
     2. Drawer                 .kq-burger + #kq-drawer (below 1200px)
     3. Quote forms            form[data-kq-form] + [data-kq-form-done]
     4. FAQ, one open at once  [data-accordion] > details
     5. Hero video             .kq-hero__video (paused for reduced motion)
     6. Pager                  [data-kq-pages] list + nav[data-kq-pager]
     7. Back button            keeps the visitor's place when they come back
   ========================================================================== */
(function () {
  'use strict';

  var DESKTOP = window.matchMedia('(min-width: 75rem)');
  var HOVER = window.matchMedia('(hover: hover) and (pointer: fine)');
  var REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)');
  var PHONE = window.matchMedia('(max-width: 40rem)');
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var onChange = function (mq, fn) { if (mq.addEventListener) mq.addEventListener('change', fn); else mq.addListener(fn); };


  /* 1. Desktop dropdown ----------------------------------------------------
     Click or keyboard toggles the panel; with a mouse, hovering the item
     opens it too. Escape, a click outside or tabbing out closes it. */
  (function dropdowns() {
    var triggers = $$('.kq-nav__link[aria-controls]');
    if (!triggers.length) return;

    function panelOf(trigger) { return document.getElementById(trigger.getAttribute('aria-controls')); }
    function set(trigger, open) {
      var panel = panelOf(trigger);
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (panel) panel.hidden = !open;
    }
    function closeAll(except) { triggers.forEach(function (t) { if (t !== except) set(t, false); }); }

    triggers.forEach(function (trigger) {
      var item = trigger.closest('.kq-nav__item');
      var timer = null;
      trigger.addEventListener('click', function (event) {
        event.preventDefault();
        var open = trigger.getAttribute('aria-expanded') !== 'true';
        closeAll(trigger);
        set(trigger, open);
      });
      if (!item) return;
      item.addEventListener('mouseenter', function () {
        if (!HOVER.matches || !DESKTOP.matches) return;
        window.clearTimeout(timer);
        closeAll(trigger);
        set(trigger, true);
      });
      item.addEventListener('mouseleave', function () {
        if (!HOVER.matches || !DESKTOP.matches) return;
        timer = window.setTimeout(function () { set(trigger, false); }, 140);
      });
      item.addEventListener('focusout', function (event) {
        if (!item.contains(event.relatedTarget)) set(trigger, false);
      });
      var panel = panelOf(trigger);
      if (panel) $$('a[href]', panel).forEach(function (a) { a.addEventListener('click', function () { set(trigger, false); }); });
    });

    document.addEventListener('click', function (event) {
      if (!event.target.closest('.kq-nav__item')) closeAll();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') return;
      triggers.forEach(function (t) {
        if (t.getAttribute('aria-expanded') !== 'true') return;
        var inside = t.closest('.kq-nav__item').contains(document.activeElement);
        set(t, false);
        if (inside) t.focus();
      });
    });
    onChange(DESKTOP, function () { closeAll(); });
  }());


  /* 2. Drawer --------------------------------------------------------------
     Drops down under the header. The "Menu" bars turn into an X while it is
     open. The four service groups open one at a time. Escape, a click
     outside the header or any link inside closes it. */
  (function drawer() {
    var toggle = document.querySelector('.kq-burger');
    var root = document.getElementById('kq-drawer');
    if (!toggle || !root) return;
    var header = toggle.closest('.kq-header') || document.body;

    function set(open) {
      root.hidden = !open;
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    function isOpen() { return !root.hidden; }

    toggle.addEventListener('click', function () { set(!isOpen()); });
    document.addEventListener('click', function (event) {
      if (isOpen() && !header.contains(event.target)) set(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && isOpen()) { set(false); toggle.focus(); }
    });
    $$('a[href]', root).forEach(function (link) { link.addEventListener('click', function () { set(false); }); });

    var groups = $$('.kq-drawer__link[aria-controls]', root);
    groups.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var willOpen = btn.getAttribute('aria-expanded') !== 'true';
        groups.forEach(function (other) {
          other.setAttribute('aria-expanded', 'false');
          var sub = document.getElementById(other.getAttribute('aria-controls'));
          if (sub) sub.hidden = true;
        });
        if (willOpen) {
          btn.setAttribute('aria-expanded', 'true');
          var mine = document.getElementById(btn.getAttribute('aria-controls'));
          if (mine) mine.hidden = false;
        }
      });
    });

    onChange(DESKTOP, function (e) { if (e.matches) set(false); });
  }());


  /* 3. Quote forms ---------------------------------------------------------
     Every field is required. Errors appear under the field; a valid form is
     swapped for the thank-you block that sits next to it
     (form.parentElement > [data-kq-form-done]). */
  (function forms() {
    var list = $$('form[data-kq-form]');
    if (!list.length) return;

    var MESSAGES = {
      name: 'Please enter your name.',
      phone: 'Please enter your phone number.',
      phoneBad: 'Please enter a 10-digit phone number.',
      address: 'Please enter the property address.',
      email: 'Please enter your email.',
      emailBad: 'Please enter a valid email address.',
      message: 'Please tell us a little about the job.'
    };

    function problem(field) {
      var v = field.value.trim();
      if (!v) return MESSAGES[field.name] || 'Please fill in this field.';
      if (field.type === 'tel' && v.replace(/\D/g, '').length < 10) return MESSAGES.phoneBad;
      if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return MESSAGES.emailBad;
      return '';
    }
    function show(field, msg) {
      var wrap = field.closest('.kq-field');
      var err = wrap ? wrap.querySelector('.kq-field__error') : null;
      if (!err) return;
      if (!err.id) err.id = field.id + '-error';
      if (msg) {
        field.setAttribute('aria-invalid', 'true');
        field.setAttribute('aria-describedby', err.id);
        err.textContent = msg;
        err.hidden = false;
      } else {
        field.removeAttribute('aria-invalid');
        field.removeAttribute('aria-describedby');
        err.textContent = '';
        err.hidden = true;
      }
    }

    list.forEach(function (form) {
      var fields = $$('input[required], textarea[required], select[required]', form);
      var done = form.parentElement.querySelector('[data-kq-form-done]');

      fields.forEach(function (field) {
        field.addEventListener('blur', function () { if (field.value.trim()) show(field, problem(field)); });
        field.addEventListener('input', function () {
          if (field.getAttribute('aria-invalid') === 'true') show(field, problem(field));
        });
      });

      form.addEventListener('submit', function (event) {
        event.preventDefault();
        var firstBad = null;
        fields.forEach(function (field) {
          var msg = problem(field);
          show(field, msg);
          if (msg && !firstBad) firstBad = field;
        });
        if (firstBad) { firstBad.focus(); return; }
        form.hidden = true;
        if (done) { done.hidden = false; done.focus({ preventScroll: true }); }
        form.reset();
      });
    });
  }());


  /* 4. FAQ: one answer open at a time --------------------------------------
     <details name="..."> already does this in current browsers; this covers
     the rest. Opt in with data-accordion on the element holding the details. */
  (function accordions() {
    $$('[data-accordion]').forEach(function (list) {
      var items = $$('details', list);
      items.forEach(function (d) {
        d.addEventListener('toggle', function () {
          if (!d.open) return;
          items.forEach(function (other) { if (other !== d && other.open) other.open = false; });
        });
      });
    });
  }());


  /* 5. Hero video -----------------------------------------------------------
     Reduced motion: stop the video (CSS hides it and the poster shows). */
  (function heroVideo() {
    var video = document.querySelector('.kq-hero__video');
    if (!video) return;
    function apply() {
      if (REDUCE.matches) { video.removeAttribute('autoplay'); video.pause(); }
      else if (video.paused) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
    }
    apply();
    onChange(REDUCE, apply);
  }());


  /* 6. Pager: six items a page on every screen size -------------------------
     <ul class="…" id="X" data-kq-pages="6"> …items… </ul>
     <nav class="kq-pager" data-kq-pager="X" aria-label="… pages" hidden></nav>
     Items carrying data-kq-out (set by a page's own filter) are skipped.
     After a filter change, call window.kqPager.refresh(list, true) to go
     back to page 1. Each render fires a "kq:paged" event on the list with
     detail { page, pages, shown, total } (for a count line or a lightbox).
     Put `hidden` on items 7+ in the HTML so nothing jumps while JS loads. */
  (function pager() {
    var navs = $$('nav[data-kq-pager]');
    var state = [];

    function slots(page, pages) {
      var max = PHONE.matches ? 5 : 7, out = [], i;
      if (pages <= max) { for (i = 1; i <= pages; i++) out.push(i); return out; }
      var mid = max - 2, side = (max - 5) / 2;
      if (page <= max - 3) {
        for (i = 1; i <= mid; i++) out.push(i);
        out.push('gap', pages);
      } else if (page >= pages - (max - 4)) {
        out.push(1, 'gap');
        for (i = pages - mid + 1; i <= pages; i++) out.push(i);
      } else {
        out.push(1, 'gap');
        for (i = page - side; i <= page + side; i++) out.push(i);
        out.push('gap', pages);
      }
      return out;
    }

    function render(s) {
      var per = parseInt(s.list.getAttribute('data-kq-pages'), 10) || 6;
      var items = Array.prototype.slice.call(s.list.children);
      var set = items.filter(function (el) { return !el.hasAttribute('data-kq-out'); });
      s.total = set.length;
      s.pages = Math.max(1, Math.ceil(set.length / per));
      s.page = Math.min(Math.max(1, s.page), s.pages);
      var first = (s.page - 1) * per;
      var shown = set.slice(first, first + per);
      items.forEach(function (el) { el.hidden = shown.indexOf(el) === -1; });
      build(s);
      s.list.dispatchEvent(new CustomEvent('kq:paged', { detail: { page: s.page, pages: s.pages, shown: shown, total: set.length, first: first } }));
    }

    function button(s, label, target, opts) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'kq-pager__btn' + (opts.cls ? ' ' + opts.cls : '');
      b.innerHTML = label;
      if (opts.aria) b.setAttribute('aria-label', opts.aria);
      if (opts.current) b.setAttribute('aria-current', 'page');
      if (opts.disabled) b.disabled = true;
      else b.addEventListener('click', function () { goTo(s, target); });
      var li = document.createElement('li');
      li.appendChild(b);
      return li;
    }

    function build(s) {
      // The boxed pager shows even when everything fits on one page
      // (‹ Prev 1 Next ›, both arrows disabled); only an empty list hides it.
      var nav = s.nav;
      nav.hidden = !s.total;
      nav.textContent = '';
      if (!s.total) return;
      var ul = document.createElement('ul');
      ul.className = 'kq-pager__list';
      ul.appendChild(button(s, '<span aria-hidden="true">&lsaquo;</span><span class="kq-pager__word">Prev</span>', s.page - 1,
        { cls: 'kq-pager__btn--step', aria: 'Previous page', disabled: s.page === 1 }));
      slots(s.page, s.pages).forEach(function (n) {
        if (n === 'gap') {
          var gap = document.createElement('li');
          gap.className = 'kq-pager__gap';
          gap.setAttribute('aria-hidden', 'true');
          gap.textContent = '…';
          ul.appendChild(gap);
        } else {
          ul.appendChild(button(s, String(n), n, { aria: 'Page ' + n, current: n === s.page }));
        }
      });
      ul.appendChild(button(s, '<span class="kq-pager__word">Next</span><span aria-hidden="true">&rsaquo;</span>', s.page + 1,
        { cls: 'kq-pager__btn--step', aria: 'Next page', disabled: s.page === s.pages }));
      nav.appendChild(ul);
    }

    // Page change: show the new six, bring the top of the list back into
    // view and move focus to the list (it gets tabindex -1 for this).
    function goTo(s, n) {
      if (n < 1 || n > s.pages || n === s.page) return;
      s.page = n;
      render(s);
      s.list.scrollIntoView({ block: 'start' });
      s.list.focus({ preventScroll: true });
    }

    navs.forEach(function (nav) {
      var list = document.getElementById(nav.getAttribute('data-kq-pager'));
      if (!list) return;
      if (!list.hasAttribute('tabindex')) list.setAttribute('tabindex', '-1');
      var s = { list: list, nav: nav, page: 1, pages: 1 };
      state.push(s);
      render(s);
    });
    onChange(PHONE, function () { state.forEach(build); });

    window.kqPager = {
      refresh: function (list, toFirst) {
        state.forEach(function (s) { if (s.list === list) { if (toFirst) s.page = 1; render(s); } });
      },
      goTo: function (list, n) {
        state.forEach(function (s) { if (s.list === list) goTo(s, n); });
      }
    };
  }());


  /* 7. Back button ----------------------------------------------------------
     A visitor clicks an estimate button, opens Contact Us and presses Back:
     they must land where they were. The browser restores the scroll spot
     on load, but the reviews widget draws a moment later and pushes the
     page down. So on leaving we note which section sits across the middle
     of the screen and where its top was; on a Back visit (not one restored
     whole from the back/forward cache) we put that section back in the
     same place each time something above it changes size, for a few
     seconds, and stop as soon as the visitor scrolls or taps. */
  (function keepPlaceOnBack() {
    var KEY = 'kq-place:' + location.pathname;
    function blocks() { return $$('main > section, main > div, footer'); }
    function store(value) { try { if (value) sessionStorage.setItem(KEY, value); else sessionStorage.removeItem(KEY); } catch (e) {} }

    window.addEventListener('pagehide', function () {
      if (window.scrollY < 2) { store(null); return; }
      var list = blocks(), mid = window.innerHeight / 2;
      for (var i = 0; i < list.length; i++) {
        var box = list[i].getBoundingClientRect();
        if (box.bottom > mid) { store(JSON.stringify({ i: i, top: box.top })); return; }
      }
      store(null);
    });

    var nav = window.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
    if (!nav || nav.type !== 'back_forward') return;
    var saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!saved) return;

    var active = true;
    function stop() { active = false; }
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (type) {
      window.addEventListener(type, stop, { passive: true, once: true });
    });
    function settle() {
      if (!active) return;
      var el = blocks()[saved.i];
      if (!el) return;
      var shift = el.getBoundingClientRect().top - saved.top;
      if (Math.abs(shift) > 1) window.scrollBy(0, shift);
    }
    window.addEventListener('load', settle);
    if ('ResizeObserver' in window) {
      var watch = new ResizeObserver(settle);
      watch.observe(document.body);
      window.setTimeout(function () { watch.disconnect(); active = false; }, 8000);
    }
  }());

}());
