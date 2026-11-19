/* Site-wide behavior: theme toggle, mobile menu, expandable entries opened by the address, glossary terms. No dependencies. */
(function () {
  'use strict';
  var root = document.documentElement;

  /* ---- Theme toggle ---- */
  var toggle = document.getElementById('theme-toggle');
  function label() {
    if (!toggle) return;
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    toggle.setAttribute('aria-label', 'Switch to ' + next + ' theme');
    toggle.querySelector('.label').textContent = next === 'dark' ? 'Dark' : 'Light';
  }
  if (toggle) {
    label();
    toggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('be-theme', next); } catch (e) { /* not saved; still applied */ }
      label();
    });
  }

  /* ---- Mobile menu (disclosure pattern) ---- */
  var menuBtn = document.getElementById('menu-toggle');
  var nav = document.getElementById('site-nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = menuBtn.getAttribute('aria-expanded') === 'true';
      menuBtn.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('open', !open);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') {
        menuBtn.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); menuBtn.focus();
      }
    });
  }

  /* ---- Print buttons ----
     data-print="" prints the page. data-print="<id>" prints only that part of the page (its
     .print-target): the attribute on <html> lasts until printing ends, so Ctrl+P still prints
     the whole page. */
  var root = document.documentElement;
  window.addEventListener('afterprint', function () { root.removeAttribute('data-print-only'); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-print]'), function (b) {
    b.addEventListener('click', function () {
      var only = b.getAttribute('data-print');
      if (only) root.setAttribute('data-print-only', only);
      window.print();
    });
  });

  /* ---- Expandable entries opened by the address ----
     A link such as /bikes/#ebike opens that entry instead of scrolling to a closed one.
     Runs on page load and on hashchange. The entry stays a native <details>, so its
     summary remains a keyboard control; focus moves to the summary so keyboard and
     screen reader users land on the entry they asked for. */
  function openFromHash() {
    var id;
    try { id = decodeURIComponent(window.location.hash.slice(1)); } catch (e) { return; }
    if (!id) return;
    var target = document.getElementById(id);
    var entry = target && target.closest ? target.closest('details') : null;
    if (!entry) return;
    entry.open = true;
    var summary = entry.querySelector('summary');
    if (summary) {
      try { summary.focus({ preventScroll: true }); } catch (e) { summary.focus(); }
    }
    entry.scrollIntoView();
  }
  openFromHash();
  window.addEventListener('hashchange', openFromHash);

  /* ---- Glossary terms ----
     Markup: <span class="term" data-term="cadence">cadence</span>
     Becomes a button that shows a definition on hover, keyboard focus, or tap.
     Meets WCAG 2.2 SC 1.4.13: dismissible with Escape, hoverable, persistent. */
  var G = window.BE_GLOSSARY || {};
  var n = 0, openTip = null;
  function hide(t) { if (t) { t.tip.hidden = true; t.btn.setAttribute('aria-expanded', 'false'); if (openTip === t) openTip = null; } }
  function show(t) { if (openTip && openTip !== t) hide(openTip); t.tip.hidden = false; t.btn.setAttribute('aria-expanded', 'true'); openTip = t; }
  Array.prototype.forEach.call(document.querySelectorAll('span.term[data-term]'), function (span) {
    var key = span.getAttribute('data-term'), def = G[key];
    if (!def) return;
    var id = 'term-tip-' + (++n);
    var wrap = document.createElement('span'); wrap.className = 'term-wrap';
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'term';
    btn.textContent = span.textContent; btn.setAttribute('aria-describedby', id); btn.setAttribute('aria-expanded', 'false');
    var tip = document.createElement('span'); tip.className = 'term-tip'; tip.id = id; tip.setAttribute('role', 'tooltip'); tip.hidden = true;
    tip.textContent = def;
    wrap.appendChild(btn); wrap.appendChild(tip); span.replaceWith(wrap);
    var t = { btn: btn, tip: tip }, leaveTimer = null;
    function enter() { clearTimeout(leaveTimer); show(t); }
    function leave() { leaveTimer = setTimeout(function () { if (document.activeElement !== btn) hide(t); }, 200); }
    btn.addEventListener('mouseenter', enter); tip.addEventListener('mouseenter', enter);
    btn.addEventListener('mouseleave', leave); tip.addEventListener('mouseleave', leave);
    btn.addEventListener('focus', function () { show(t); });
    btn.addEventListener('blur', function () { hide(t); });
    btn.addEventListener('click', function () { if (tip.hidden) show(t); else hide(t); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openTip) hide(openTip); });
  document.addEventListener('click', function (e) { if (openTip && !openTip.btn.parentNode.contains(e.target)) hide(openTip); });
})();
