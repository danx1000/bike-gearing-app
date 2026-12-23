/* Bike Finder quiz UI. Depends on quiz-engine.js (window.BEQuiz).
   Answers live in memory only: nothing is stored or sent (site spec v4, 5.7).
   Results use real paths (/choose/result/<type>/) so Cloudflare Web Analytics can count
   completions; the host rewrites those paths to this page (see _redirects). */
(function () {
  'use strict';
  var Q = window.BEQuiz;
  var app = document.getElementById('quiz-app');
  if (!Q || !app) return;

  var QUIZ_PATH = '/choose/quiz/';
  var answers = {};
  var step = 0;
  var lastResult = null;
  /* Quote band: results only, never on question screens (QUOTE-04). */
  var quoteBand = document.getElementById('quote-band');
  function showQuote(on) { if (quoteBand) quoteBand.hidden = !on; }

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'class') n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function focusHeading(h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: false }); }

  /* ---------- Progress: the road ---------- */
  function road(i, total) {
    var pct = Math.round((i / total) * 100);
    var fill = el('div', { class: 'road-fill' });
    fill.style.width = pct + '%'; /* CSSOM style is allowed under a strict style-src CSP */
    return el('div', { class: 'road', 'aria-hidden': 'true' }, [
      el('div', { class: 'road-track' }, [fill]),
      el('div', { class: 'road-label' }, [el('span', { text: 'Start' }), el('span', { text: 'Your result' })])
    ]);
  }

  /* ---------- Question view ---------- */
  function renderQuestion(focus) {
    var q = Q.QUESTIONS[step];
    var total = Q.QUESTIONS.length;
    var multi = !!q.multi;
    var current = answers[q.id];
    var selected = multi ? (Array.isArray(current) ? current.slice() : []) : current;

    var h2 = el('h2', { id: 'q-title', text: q.text });
    var legend = el('legend', null, [el('span', { class: 'visually-hidden', text: 'Question ' + (step + 1) + ' of ' + total + ': ' }), h2]);
    var counter = el('p', { class: 'muted counter', text: 'Question ' + (step + 1) + ' of ' + total });
    var hint = q.hint ? el('p', { class: 'hint', id: 'q-hint', text: q.hint }) : null;
    var status = el('p', { class: 'status', id: 'q-status', role: 'status', 'aria-live': 'polite' });

    var cols = q.options.length > 6 ? 'choices two-col' : 'choices';
    var list = el('div', { class: cols });
    var inputs = [];
    q.options.forEach(function (opt) {
      var id = q.id + '-' + opt[0];
      var input = el('input', { type: multi ? 'checkbox' : 'radio', name: q.id, id: id, value: opt[0] });
      if (multi ? selected.indexOf(opt[0]) >= 0 : selected === opt[0]) input.checked = true;
      var kids = [input, el('span', { text: opt[1] })];
      var label = el('label', { class: 'choice', for: id }, kids);
      list.appendChild(label);
      inputs.push(input);
    });

    var exclusive = multi ? ['ns'].concat(q.exclusive || []) : [];
    function syncMulti(changed) {
      if (!multi) return;
      if (changed && changed.checked && exclusive.indexOf(changed.value) >= 0) {
        inputs.forEach(function (i) { if (i !== changed) i.checked = false; });
      } else if (changed && changed.checked) {
        inputs.forEach(function (i) { if (exclusive.indexOf(i.value) >= 0) i.checked = false; });
      }
      var chosen = inputs.filter(function (i) { return i.checked && exclusive.indexOf(i.value) < 0; }).length;
      var atMax = chosen >= q.multi;
      inputs.forEach(function (i) { if (exclusive.indexOf(i.value) < 0) i.disabled = atMax && !i.checked; });
      status.className = 'status';
      status.textContent = atMax && q.multi < q.options.length - 1 ? 'You\u2019ve picked ' + q.multi + '. Uncheck one to change your choice.' : '';
    }
    inputs.forEach(function (i) { i.addEventListener('change', function () { syncMulti(i); status.className = 'status'; }); });
    syncMulti(null);

    var back = el('button', { type: 'button', class: 'button secondary', text: 'Back' });
    if (step === 0) back.disabled = true;
    var next = el('button', { type: 'submit', class: 'button', text: step === total - 1 ? 'See my result' : 'Next question' });

    var fieldset = el('fieldset', hint ? { 'aria-describedby': 'q-hint' } : null, [legend, hint, list]);
    var form = el('form', { novalidate: '' }, [fieldset, status, el('div', { class: 'button-row' }, [back, next])]);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var picked = inputs.filter(function (i) { return i.checked; }).map(function (i) { return i.value; });
      if (!picked.length && !q.optional) {
        status.className = 'status error';
        status.textContent = 'Choose an answer to continue, or pick \u201cNot sure.\u201d';
        inputs[0].focus();
        return;
      }
      answers[q.id] = multi ? picked : picked[0];
      if (step < total - 1) { step++; renderQuestion(true); }
      else finish();
    });
    back.addEventListener('click', function () {
      var picked = inputs.filter(function (i) { return i.checked; }).map(function (i) { return i.value; });
      if (picked.length) answers[q.id] = multi ? picked : picked[0];
      if (step > 0) { step--; renderQuestion(true); }
    });

    app.replaceChildren(road(step, total), counter, form);
    showQuote(false);
    document.title = 'Bike Finder: question ' + (step + 1) + ' of ' + total + ' | BikesExplained';
    if (focus) focusHeading(h2);
  }

  /* ---------- Result view ---------- */
  function noteBlock(key, links) {
    var n = Q.NOTE[key], href = (links && links[key]) || n.link;
    return el('div', { class: 'callout note' }, [
      el('p', { class: 'title', text: n.title }),
      el('p', null, [n.text + ' ', el('a', { href: href, text: n.linkText })])
    ]);
  }

  /* Photos for result cards (QUIZ-02). Same files and alt text as content/_data/photos.json.
     Full-suspension has its own photo and never shows the hardtail one. */
  var PHOTOS = {
    road: ['road', 'White road bike with drop handlebars leaning against a mossy stone wall beside a country road.'],
    endurance: ['endurance', 'Red endurance road bike with drop handlebars leaning against a stone wall beside a country road.'],
    gravel: ['gravel', 'Slate blue gravel bike with drop handlebars and tan-wall knobby tires leaning against a fence post beside a dirt road.'],
    hardtail: ['hardtail', 'Olive green hardtail mountain bike with knobby tires leaning against a boulder beside a forest trail.'],
    fullsus: ['full-suspension', 'Dark gray full-suspension mountain bike with front and rear shocks leaning against a boulder beside a forest trail.'],
    hybrid: ['hybrid', 'Teal hybrid bike with a flat handlebar leaning against a park bench beside a paved path.'],
    city: ['city', 'Cream step-through city bike with fenders, a rear rack and a front light leaning against an ivy-covered brick wall.']
  };
  function photo(type) {
    var p = PHOTOS[type]; if (!p) return null;
    var base = '/assets/img/photos/' + p[0];
    return el('img', { class: 'photo', src: base + '-768.webp', srcset: base + '-768.webp 768w, ' + base + '-1536.webp 1536w',
      sizes: '(min-width: 36rem) 32rem, 100vw', width: '1536', height: '1024', alt: p[1], decoding: 'async' });
  }

  function resultCard(type, rank, reasons, conflicts) {
    var t = Q.TYPES[type];
    var kids = [
      photo(type),
      el('p', { class: 'rank', text: rank }),
      el('h2', { text: t.name }),
      el('p', { text: t.blurb })
    ];
    if (reasons && reasons.length) {
      kids.push(el('p', { class: 'why-title', text: 'Why it fits' }));
      kids.push(el('ul', null, reasons.map(function (r) { return el('li', { text: r }); })));
    }
    (conflicts || []).forEach(function (c) { kids.push(el('div', { class: 'callout' }, [el('p', { text: c })])); });
    kids.push(el('p', null, [el('a', { href: t.link, text: 'Read about ' + t.name.toLowerCase() + 's' })]));
    return el('article', { class: 'result' + (rank === 'Best match' ? ' primary' : '') }, kids);
  }

  function nextSteps(shared) {
    var restart = el('button', { type: 'button', class: 'button' + (shared ? '' : ' secondary'), text: shared ? 'Take the quiz' : 'Start over' });
    restart.addEventListener('click', function () {
      answers = {}; step = 0; lastResult = null;
      history.pushState({ view: 'quiz' }, '', QUIZ_PATH);
      renderQuestion(true);
    });
    return el('section', { class: 'notes', 'aria-labelledby': 'next-title' }, [
      el('h2', { id: 'next-title', text: 'Before you buy' }),
      el('ul', null, [
        el('li', null, [el('a', { href: '/choose/fit/', text: 'Confirm your size' }), ', then sit on and test-ride a few bikes at a local shop.']),
        el('li', null, [el('a', { href: '/choose/used/', text: 'Consider a used bike' }), ' while you work out what kind of riding you enjoy.']),
        el('li', null, [el('a', { href: '/bikes/', text: 'Compare all bike types' }), '.'])
      ]),
      el('p', { class: 'muted', text: 'This is a starting point, not a prescription. A test ride tells you more than any quiz.' }),
      el('div', { class: 'button-row' }, [restart])
    ]);
  }

  function renderResult(r) {
    var title = el('h2', { class: 'visually-hidden', id: 'result-title', text: 'Your result' });
    var parts = [title];
    if (r.low) {
      parts.push(el('article', { class: 'result primary' }, [
        el('p', { class: 'rank', text: 'A good place to start' }),
        el('h2', { text: 'Hybrid or gravel' }),
        el('p', { text: 'Your answers don\u2019t point clearly to one type, and that\u2019s fine. Hybrid and gravel bikes handle the widest range of riding, so they make flexible first bikes.' }),
        el('p', null, [el('a', { href: '/bikes/', text: 'See all bike types' })])
      ]));
    } else {
      r.results.forEach(function (x, i) {
        parts.push(resultCard(x.type, i === 0 ? 'Best match' : 'Also a good fit', x.reasons, i === 0 ? r.conflicts : null));
      });
    }
    if (r.notes.length) {
      parts.push(el('section', { class: 'notes', 'aria-labelledby': 'notes-title' },
        [el('h2', { id: 'notes-title', text: 'Worth knowing' })].concat(r.notes.map(function (k) { return noteBlock(k, r.noteLinks); }))));
    }
    parts.push(nextSteps(false));
    app.replaceChildren(el('div', { class: 'results' }, parts));
    showQuote(true);
    var name = r.low ? 'Hybrid or gravel' : Q.TYPES[r.results[0].type].name;
    document.title = 'Your result: ' + name + ' | BikesExplained';
    focusHeading(title);
  }

  function renderShared(slug) {
    var type = Q.SLUG_TO_TYPE[slug];
    var parts = [];
    if (type) {
      var t = Q.TYPES[type];
      parts.push(el('article', { class: 'result primary' }, [
        photo(type),
        el('p', { class: 'rank', text: 'A shared Bike Finder result' }),
        el('h2', { id: 'result-title', text: t.name }),
        el('p', { text: t.blurb }),
        el('p', null, [el('a', { href: t.link, text: 'Read about ' + t.name.toLowerCase() + 's' })])
      ]));
      document.title = 'Bike Finder result: ' + t.name + ' | BikesExplained';
    } else {
      parts.push(el('article', { class: 'result primary' }, [
        el('h2', { id: 'result-title', text: slug === 'start-here' ? 'Hybrid or gravel' : 'Find your type of bike' }),
        el('p', { text: 'Take the quiz to see which bike types fit your riding, and why.' })
      ]));
    }
    parts.push(nextSteps(true));
    app.replaceChildren(el('div', { class: 'results' }, parts));
    showQuote(true);
  }

  function finish() {
    lastResult = Q.score(answers);
    history.pushState({ view: 'result' }, '', lastResult.path);
    renderResult(lastResult);
  }

  function route(initial) {
    var m = location.pathname.match(/^\/choose\/result\/([a-z-]+)\/?$/);
    if (m) {
      if (lastResult && lastResult.path === '/choose/result/' + m[1] + '/') renderResult(lastResult);
      else renderShared(m[1]);
    } else {
      renderQuestion(!initial);
    }
  }
  window.addEventListener('popstate', function () { route(false); });
  route(true);
})();
