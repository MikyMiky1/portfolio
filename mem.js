/* Miky Mikx — the page. No framework, no build step.
   Everything his projects need is carried in projects.js. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ── the work: his projects, his words, his colours ─────────────── */
  /* dark bands keep their hue and saturation and only lose lightness, so a
     section still reads as its own colour instead of turning grey */
  /* the bands keep their real accent colour in dark mode: on near-black the
     accents already separate by lightness and hue, so nothing is darkened. */

  var P = [
    { key: 'garden', n: '01', title: 'my little garden', tint: 'var(--pink)',
      live: 'https://mikymiky1.github.io/my-little-garden/', url: 'mikymiky1.github.io/my-little-garden',
      tags: ['WebGL', 'Three.js', 'Personal'],
      desc: 'A garden of a hundred flowers, each one grown out of the words for "I love you" in dozens of languages. Every flower is built from twenty thousand instanced text cards, opens with its own animation, and can be sent as a link that reopens the same flower at the same moment.' },

    { key: 'flapper', n: '02', title: 'The Flapper', tint: 'var(--lemon)', box: [360, 540], play: 'space', tall: true,
      live: 'https://mikymiky1.github.io/Miky-Flaber/', url: 'mikymiky1.github.io/Miky-Flaber',
      /* the preview runs the game from a copy pulled off the live page, because the
         self-playing demo needs a script inside the frame and a cross-origin one
         cannot be reached. Run it and the link both go to the live game. */
      embed: true,
      tags: ['Game', 'Canvas', 'University'],
      desc: 'A Flappy Bird reimagining with three genuinely different difficulty modes: gravity, pipe gap and hitbox all change together. Delta-timed loop, particle and sparkle effects, and a high score kept separately for each mode in the browser.' },

    { key: 'tournament', n: '03', title: 'Flapper Tournament', tint: 'var(--lilac)',
      live: 'https://mikymiky1.github.io/Tournament-flyby-manger/', url: 'mikymiky1.github.io/Tournament-flyby-manger',
      tags: ['C++', 'OOP', 'Tournament', 'University'],
      desc: 'A team-management and tournament system, delivered twice: first as a C++ console application with an abstract Match class, best-of-three matches and BYE-handling brackets, then rewritten for the browser as a full tournament app with a two-player canvas game inside it.' },

    { key: 'dimensional', n: '04', title: 'Dimensional Collapse', tint: 'var(--coral)', book: true,
      tags: ['Design', 'CSS 3D', 'Personal'],
      desc: 'A pure HTML and CSS pitch for a roguelite where you shift between 2D, 3D and 4D. Six-weapon arsenal, a Noita-inspired chemistry system, permanent limb loss, twenty flip-card perks, a lore section and a four-year roadmap. Not one line of JavaScript of its own.' },

    { key: 's2r', n: '05', title: 'S2R Store', tint: 'var(--mint)',
      live: 'https://mikymiky1.github.io/saqr-store/', url: 'mikymiky1.github.io/saqr-store',
      tags: ['E-commerce', 'i18n', 'Personal'],
      desc: 'A bilingual Arabic and English storefront for a small business that sells. Three purchase tiers, ten colour variants, a deposit-first payment flow, and no backend at all: order state travels between pages in the URL and a WhatsApp deep link hands the order to the merchant.' },

    { key: 'sorting', n: '07', title: 'sorting shit', tint: 'var(--coral)',
      live: 'https://mikymiky1.github.io/sorting-shit/', url: 'mikymiky1.github.io/sorting-shit',
      tags: ['Study site', 'Data structures', 'Personal'],
      desc: 'A study site for a data-structures course: around thirty topic pages, each with a step-through visualiser you drive yourself, sorting algorithms traced step by step on the same array among them, a 3D view, a question bank, exam drills and an autograder that runs Python for real and a C++ subset that refuses what it cannot execute.' },

    { key: 'math', n: '09', title: 'Math Study Portfolio', tint: 'var(--lemon)',
      live: 'https://mikymiky1.github.io/math-collection/', url: 'mikymiky1.github.io/math-collection',
      tags: ['Education', 'Interactive', 'Personal'],
      desc: 'A hub for four interactive study tools: a calculus guide, a linear-algebra page with visualisers, a discrete-math page with a live truth-table generator, and a 4-to-16 decoder built from interactive SVG. Written for me and my friends the night before an exam.' },

    { key: 'calculus', n: '10', title: 'Calculus from the Ground Up', tint: 'var(--mint)',
      tags: ['Education', 'Plotly', 'Personal'],
      desc: 'Calculus taught through a driving-car analogy, from algebra to integration, with live plots you can drag instead of static figures. Built as one long page so the argument never leaves the screen.' },

    { key: 'linear', n: '11', title: 'Linear Algebra', tint: 'var(--pink)',
      tags: ['Education', 'Visualisers', 'University'],
      desc: 'A full course companion for linear algebra: vectors, matrices, determinants, eigenvalues, each with something you can move. Six canvas visualisers sit beside the proofs rather than replacing them.' },

    { key: 'discrete', n: '12', title: 'Discrete Mathematics', tint: 'var(--mint)',
      tags: ['Education', 'Logic', 'University'],
      desc: 'Logic, sets, functions, algorithms and graph theory, with a live truth-table generator so a proposition can be checked instead of believed. Course material rebuilt as something you can poke at.' },

    { key: 'decoder', n: '13', title: '4-to-16 Decoder', tint: 'var(--coral)',
      tags: ['Digital logic', 'SVG', 'University'],
      desc: 'The enable trick explained: two 3-to-8 decoders and one smart enable signal become a 4-to-16 decoder. Every gate is drawn, and the wiring lights up as you change the inputs.' },

    { key: 'csharp', n: '14', title: 'C# Lab Manual', tint: 'var(--lilac)',
      tags: ['Teaching', 'C#', 'Bilingual'],
      desc: 'Twelve lab sheets from an introductory programming course, with more than thirty-five code examples explained in English and Arabic. The sidebar lists the labs, the code sits in the middle and the explanation runs beside it, so the question and the answer stay on screen together.' },

    { key: 'tilt', n: '15', title: 'Flutter Tilt Explained', tint: 'var(--lemon)',
      tags: ['Writing', 'Dart', 'Personal'],
      desc: 'A walkthrough of four implementations of a Flutter tilt package: parallax layering, 3D tilt physics, dynamic lighting, shadow cascades and the child-layout system, with the maths behind each transform explained next to the code that applies it.' },

    { key: 'pixelneo', n: '16', title: 'PIXEL×NEO', tint: 'var(--lilac)',
      tags: ['Design', 'Typography', 'Personal'],
      desc: 'A manifesto for a studio that does not exist: 8-bit pixel grids set against the flat emptiness of neo-black design. No curves, no gradients, no soft shadows, and a palette held to a handful of values.' },

    { key: 'energy', n: '17', title: 'Clean Energy Advisor', tint: 'var(--lemon)',
      tags: ['Coursework', 'Tool', 'University'],
      desc: 'A guide that turns a household into a plan: what to change first, what it costs, what it saves, and which of it is actually affordable. Built as a course project and kept because the advice held up.' },

    { key: 'lifesim', n: '18', title: 'life:sim', tint: 'var(--pink)',
      tags: ['Game', 'Simulation', 'Personal'],
      desc: 'A small life simulator about friends, balance and bond: health, energy, money, mood and skills all pull against each other, and the interesting part is deciding what to let slide.' },

    { key: 'egypt', n: '19', title: 'Egypt Emergency Numbers', tint: 'var(--mint)',
      box: [390, 844], slim: true,
      tags: ['Utility', 'Accessibility', 'Personal'],
      desc: 'Every national hotline on one page — police, ambulance, fire, traffic, utilities — set large enough to read at a glance, in Arabic and English, with tap-to-call links, so it opens instantly on a phone with a bad connection.' }
  ];

  /* how each one got made: the process, not the pitch */
  var HOW = {
    garden: "Built in Three.js, one instanced mesh of text cards per flower, so a hundred flowers cost a hundred small scenes instead of a hundred thousand draw calls. The hard part was the link: every flower has to reopen at the moment it was sent, which means the moment travels in the URL rather than living on a server I do not have.",
    sorting: "One page, eleven hand-written modules and no framework: the routes are hash routes, the visualisers are plain canvas, and a service worker keeps the whole thing open with no connection. The autograder was the long part, because running the code for real means shipping CPython in WebAssembly and then refusing, honestly, the C++ it cannot execute.",
    tournament: "It began as a C++ console application for a university course: an abstract Match class, best-of-three brackets, and a bye to handle whenever the team count came out odd. The browser version is the same tournament logic rewritten in JavaScript, with ten fighter canvases drawn by hand and a match history that keeps score.",
    s2r: "No backend anywhere: the order is assembled in the page, carried to the payment page in the URL as option, colour, price, deposit and language, and handed to the shop on WhatsApp at the end. The bag photographs are inlined, so the page still works on a phone with a bad connection.",
    flapper: "Five versions in the repo before this one, v1 through v5, and most of that time went on the physics rather than the art. What makes the modes feel different is changing gravity, pipe gap and hitbox together instead of one at a time. The particles and sparkles are drawn in the same canvas as the game, and each mode keeps its own score.",
    dimensional: "Written as one long page of HTML and CSS with no script of its own: the dimension shifts, the flip cards and the section reveals are all transforms and transitions. The discipline was making a design document read like a pitch without a single line of JavaScript doing the work.",
    math: "Five files: an index and four tools, each tool built on its own first and then linked from the hub. The hub is deliberately thin, it is a table of contents with the four covers on it, because the tools were the work.",
    linear: "Four canvases, each one a small renderer written by hand, and all four sharing one projection so a change in the matrix shows up in the vectors, the determinant and the eigenvectors at the same time. The proofs sit beside the pictures rather than being replaced by them.",
    discrete: "The truth-table generator is where the thinking went: parse a proposition, find its variables, then fill the table row by row so the last column is computed rather than typed. The rest is course material rebuilt as something you can poke at instead of read.",
    csharp: "Twelve lab sheets on one page: the labs down the side, the code in the middle, the explanation beside it, in English and Arabic. Keeping the question, the code and the answer on the same screen was the whole design problem, and it decided the layout.",
    tilt: "Four implementations of the same effect, each one written out and then explained: parallax layers, tilt physics, dynamic lighting and a shadow cascade. The article is the code and the code is the article, so you can read the maths and then the four lines that apply it.",
    egypt: "The smart part is that it needs nothing to work. Every number lives in one data file the page already holds, and a service worker keeps the whole thing on the phone, so in an emergency it opens with no signal at all. Search runs as you type across fourteen languages at once, each entry carries its own GPS coordinates for the operator, and any number can be exported as a contact card so it lands in the address book instead of being read off a screen.",
    calculus: "One long page, with Plotly doing the plotting so every graph is a real function instead of a picture of one. The car analogy carries the whole thing: position, velocity and acceleration first, then the same road backwards through integration.",
    decoder: "One SVG drawn to scale, with the wiring lit by toggling attributes on the paths as the inputs change, so the diagram is the program. Two 3-to-8 decoders and one enable line do the work of a 4-to-16, and the page shows why that is not cheating.",
    pixelneo: "A design document with no pictures of itself: every specimen is type and CSS, held to a handful of colours, no curves, no gradients, no soft shadows. The constraint was the point, so anything that broke it was cut rather than softened.",
    energy: "Rebuilt as an audit sheet instead of a form: six questions, one per screen, and then the plan is computed rather than written. The bill is split across cooling, lighting, hot water, the fridge and standby, nine measures each carry a real cost in pounds and a real cut to the load they touch, and the budget answer decides which jobs can be done now and which are marked out of reach. One file with no network, because a household comparing prices should not need a connection to do it.",
    lifesim: "The rebuild moved it onto a dark stage: five bars along the bottom, one friend, and ten days of scenes where every choice shows its price now and hides the rest. The delayed cost was the part worth getting right, so it is drawn on the bar the moment you choose, as a hatched segment with a countdown, and the number only arrives when it lands. Then a verdict drawn from whichever bar you spent."
  };

  /* strongest first, weakest last — he asked for this order */
  var ORDER = ['garden', 'sorting', 'egypt', 'tournament', 's2r', 'flapper', 'dimensional', 'math', 'linear', 'discrete', 'csharp', 'tilt', 'calculus', 'decoder', 'pixelneo', 'energy', 'lifesim'];
  P.sort(function (a, b) { return ORDER.indexOf(a.key) - ORDER.indexOf(b.key); });
  P.forEach(function (p, i) { p.n = ('0' + (i + 1)).slice(-2); });

  /* ── theme: the switch he asked for ─────────────────────────────── */
  var root = document.documentElement;

  /* the header is fixed: keep its height available so anchors land below it */
  var hdr = document.querySelector('.hdr');
  function markHead() {
    if (hdr) root.style.setProperty('--hdr', hdr.offsetHeight + 'px');
  }
  markHead();
  addEventListener('resize', markHead);

  var themeBtn = $('#theme'), themeLabel = $('#themeLabel');
  var saved = null;
  try { saved = localStorage.getItem('mk-theme'); } catch (e) {}
  var theme = saved || 'light';
  var paintTheme = function () {
    root.setAttribute('data-theme', theme);
    if (themeBtn) themeBtn.setAttribute('aria-checked', theme === 'dark' ? 'true' : 'false');
    if (themeLabel) themeLabel.textContent = theme === 'dark' ? 'Dark' : 'Light';
    var meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#100E14' : '#F7F1DF');
  };
  paintTheme();

  /* ── the theme change arrives on a wave, the way it does on his sorting
     site: a wavy crest grows out of the switch and the new theme is
     revealed behind it. The frames of his projects are never inside the
     snapshot, so nothing about a running site is touched. ─────────── */
  var reduce = false;
  try { reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}

  var wavePath = function (cx, cy, R, amp) {
    var N = 64, LOBES = 8, d, i, a, b, mx, my, p0, r, ang;
    var pt = function (k) {
      ang = (Math.PI * 2 * k) / N;
      r = R + amp * Math.sin(LOBES * ang + 0.6) + amp * 0.38 * Math.sin(3 * ang + 1.9);
      return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
    };
    p0 = pt(0);
    d = 'M ' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' ';
    for (i = 1; i <= N; i++) {
      a = pt(i - 1); b = pt(i % N);
      mx = (a[0] + b[0]) / 2; my = (a[1] + b[1]) / 2;
      d += 'Q ' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + ' ' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ';
    }
    return 'path("' + d + 'Z")';
  };

  var swapTheme = function () {
    var next = theme === 'dark' ? 'light' : 'dark';
    var apply = function () {
      theme = next;
      try { localStorage.setItem('mk-theme', theme); } catch (e) {}
      paintTheme();
    };
    if (!document.startViewTransition || reduce || !themeBtn) { apply(); return; }
    var rect = themeBtn.getBoundingClientRect();
    var cx = Math.round(rect.left + rect.width / 2);
    var cy = Math.round(rect.top + rect.height / 2);
    var reach = Math.hypot(window.innerWidth, window.innerHeight);
    root.style.setProperty('--wave-from', wavePath(cx, cy, 16, 7));
    root.style.setProperty('--wave-to', wavePath(cx, cy, reach * 1.35, reach * 1.35 * 0.085));
    var vt = document.startViewTransition(apply);
    if (vt && vt.finished) vt.finished.catch(function () {});
  };

  /* a finger gets "tap", a mouse gets "press space" */
  try { if (window.matchMedia && matchMedia('(pointer: coarse)').matches) root.classList.add('is-touch'); } catch (e) {}
  if (themeBtn) themeBtn.addEventListener('click', swapTheme);

  /* ── the heavy files, fetched during the splash ──────────────────
     projects.js carries every site he built inside the page and bible.js
     carries the book: eight megabytes between them, and they used to hold
     the page up before anything was on screen. They are fetched while the
     MIKY MIKX panel is up now, with the real bytes counted along the bottom
     of it, and the panel lifts when they are in - never later than ten
     seconds, so a slow or broken file cannot keep anyone waiting. */
  var loading = {}, failedAt = {};
  var bar = $('#introBar');
  var bytes = { got: 0, total: 0 };
  var started = Date.now();
  var paintBar = function () {
    if (!bar) return;
    var pct = bytes.total
      ? Math.min(0.98, bytes.got / bytes.total)
      : Math.min(0.9, (Date.now() - started) / 9000);
    bar.style.width = (pct * 100).toFixed(1) + '%';
  };
  var barTimer = setInterval(paintBar, 140);

  var loadScript = function (src) {
    if (loading[src]) return loading[src];
    /* a file that just failed is not asked for again on every scroll: one
       attempt, then a quiet gap, then it may try once more */
    if (failedAt[src] && Date.now() - failedAt[src] < 15000) {
      return Promise.reject(new Error('could not load ' + src));
    }
    var tagLoad = function () {
      return new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = src;
        s.async = true;
        s.onload = function () { delete failedAt[src]; resolve(); };
        s.onerror = function () { delete loading[src]; failedAt[src] = Date.now(); reject(new Error('could not load ' + src)); };
        document.head.appendChild(s);
      });
    };
    /* counted down the wire where the browser can do it, so the bar is the
       real progress rather than a decoration; a plain script tag otherwise */
    var counted = function () {
      if (!(window.fetch && window.ReadableStream && window.Blob && window.URL && URL.createObjectURL)) return tagLoad();
      return fetch(src, { credentials: 'same-origin' }).then(function (res) {
        if (!res.ok || !res.body || !res.body.getReader) return tagLoad();
        /* a compressed response reports the compressed size, while the
           stream hands us the expanded bytes, so counting those would overshoot
           the bar: those files fall back to the timed estimate instead */
        var enc = (res.headers.get('content-encoding') || '').toLowerCase();
        if (!enc || enc === 'identity') bytes.total += +(res.headers.get('content-length') || 0);
        var reader = res.body.getReader(), chunks = [], pump;
        pump = function () {
          return reader.read().then(function (r) {
            if (r.done) {
              var blob = new Blob(chunks, { type: 'application/javascript' });
              chunks = null;
              return new Promise(function (resolve, reject) {
                var s = document.createElement('script');
                s.src = URL.createObjectURL(blob);
                s.onload = function () { delete failedAt[src]; resolve(); };
                s.onerror = function () { delete loading[src]; failedAt[src] = Date.now(); reject(new Error('could not run ' + src)); };
                document.head.appendChild(s);
              });
            }
            chunks.push(r.value);
            bytes.got += r.value.length;
            paintBar();
            return pump();
          });
        };
        return pump();
      }).catch(function () { return tagLoad(); });
    };
    loading[src] = counted();
    return loading[src];
  };
  var loadSites = function () {
    if (window.__SITES) return Promise.resolve();
    return loadScript('projects.js');
  };
  var loadBook = function () {
    if (window.pdfjsLib && window.__BIBLE_B64) return Promise.resolve();
    return Promise.all([loadScript('pdf.min.js'), loadScript('bible.js')]);
  };

  /* ── intro ──────────────────────────────────────────────────────
     He asked for the MIKY MIKX panel to hold while the page fills itself
     in, three to five seconds at least and about ten at the worst. The
     files start after the first paint, the panel lifts when they are in,
     and a flat timer lifts it at ten seconds whatever happens. */
  var intro = $('#intro');
  if (intro) {
    var lifted = false;
    var lift = function () {
      if (lifted) return;
      lifted = true;
      clearInterval(barTimer);
      if (bar) bar.style.width = '100%';
      startField();
      setTimeout(function () {
        if (!intro || !intro.parentNode) return;
        intro.classList.add('gone');
        setTimeout(function () { if (intro.parentNode) intro.parentNode.removeChild(intro); }, 900);
      }, 240);
    };
    setTimeout(lift, 6000);
    /* the background field is three.js and a scene to build: it is the
       heaviest thing on the main thread, and it is not needed while the
       panel is up, so it starts as the panel lifts instead of holding the
       timer behind it */
    var startField = function () {
      loadScript('three.min.js').then(function () { return loadScript('bg.js'); }).catch(function () {});
    };
    var begin = function () {
      /* the panel waits for the work section's file, not the book: the book
         is four megabytes of PDF that nobody needs until they scroll to it,
         and it keeps coming down in the background either way */
      loadBook().catch(function () {});
      loadSites().catch(function () {}).then(function () {
        setTimeout(lift, Math.max(0, 2800 - (Date.now() - started)));
      });
    };
    if (window.requestAnimationFrame) {
      requestAnimationFrame(function () { requestAnimationFrame(begin); });
    } else {
      setTimeout(begin, 60);
    }
  }

  /* ── ticker ─────────────────────────────────────────────────────── */
  var run = $('#tickerRun');
  if (run) {
    var words = [P.length + ' projects', 'games, shops, study pages', 'Cairo', 'a 219-page book', 'computer science, 2026'];
    var html = '';
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < words.length; i++) html += '<span>' + words[i] + '</span>';
    }
    run.innerHTML = html;
  }

  /* ── work panels ────────────────────────────────────────────────── */
  var list = $('#projList');
  var holders = {};
  var count = $('#workCount');
  if (count) count.textContent = P.length + ' projects';

  if (list) {
    var frag = document.createDocumentFragment();
    P.forEach(function (p, i) {
      var art = document.createElement('article');
      art.className = 'proj' + (i % 2 ? ' proj--flip' : '') + (p.slim ? ' proj--slim' : '') + (p.tall ? ' proj--tall' : '');
      art.style.setProperty('--tint', p.tint);
      art.id = 'p-' + p.key;
      var chips = p.tags.map(function (t) { return '<li>' + t + '</li>'; }).join('');
      var acts = '<button class="btn btn--ink" type="button" data-run="' + p.key + '">Run it</button>';
      var live = '<button class="screen__live" type="button" data-live="' + p.key + '">' +
        (p.play === 'space'
          ? '<span class="pk"><kbd>space</kbd> to play</span><span class="pt">tap to play</span>'
          : '<span class="pk">click to try it</span><span class="pt">tap to try it</span>') +
        '</button>' +
        '<button class="screen__off" type="button" data-off="' + p.key + '" aria-label="stop using this preview">✕</button>';
      if (p.live) acts += '<a class="btn" href="' + p.live + '" target="_blank" rel="noopener">Open the live site</a>';
      if (p.book) acts += '<button class="btn" type="button" data-read="en">Open the book</button>';

      /* the strip of panel colour above and below the card is empty, so two
         small shapes live there: alternating corners, and never the panel's
         own colour, or they would vanish into it */
      var tintName = (p.tint || '').replace('var(--', '').replace(')', '');
      var accents = ['lemon', 'pink', 'lilac', 'coral'].filter(function (c) { return c !== tintName; });
      var colA = accents[i % accents.length], colB = accents[(i + 1) % accents.length];
      var colC = accents[(i + 2) % accents.length];
      var kindA = ['dot', 'sq', 'ring', 'bar'][i % 4], kindB = ['sq', 'ring', 'bar', 'dot'][i % 4];
      var kindC = ['ring', 'bar', 'dot', 'sq'][i % 4];
      var flip = i % 2 === 0;
      var drops = '<div class="confetti" aria-hidden="true">' +
        '<span class="w w--' + kindA + (flip ? ' w--l' : ' w--r') + '" style="--c:var(--' + colA + ');top:8px"></span>' +
        '<span class="w w--' + kindB + (flip ? ' w--l' : ' w--r') + '" style="--c:var(--' + colB + ');bottom:8px"></span>' +
        '<span class="w w--' + kindC + ' w--gap' + (flip ? '' : ' w--gap-r') + '" style="--c:var(--' + colC + ')"></span>' +
        '</div>';

      art.innerHTML = drops +
        '<div class="proj__text rv">' +
          '<h2 class="proj__title"><em>' + p.title + '</em></h2>' +
          '<p class="proj__desc">' + p.desc + '</p>' +
          (HOW[p.key] ? '<p class="proj__how"><span class="lbl">How I built it</span>' + HOW[p.key] + '</p>' : '') +
          '<ul class="chips">' + chips + '</ul>' +
          '<div class="proj__acts">' + acts + '</div>' +
        '</div>' +
        '<div class="proj__screen rv">' +
          '<div class="screen">' +
            '<div class="screen__bar"><i></i><i></i><i></i><span class="u">' + (p.url || 'running from this page') + '</span></div>' +
            '<div class="screen__body" data-preview="' + p.key + '">' +
              '<div class="ph">loading ' + p.title + '</div>' +
              '<div class="screen__hint">press run it to take it full screen</div>' +
              live +
            '</div>' +
          '</div>' +
        '</div>';
      holders[p.key] = art.querySelector('[data-preview]');
      frag.appendChild(art);
    });
    list.appendChild(frag);
  }

  /* reveal on scroll */
  var rvs = $$('.rv');
  if ('IntersectionObserver' in window) {
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    rvs.forEach(function (el) { rio.observe(el); });
  } else {
    rvs.forEach(function (el) { el.classList.add('in'); });
  }

  /* ── previews: the real site, small, in its frame ───────────────── */
  var BASE_W = 1440, BASE_H = 900;
  var mounted = [];

  var byKey = {};
  P.forEach(function (p) { byKey[p.key] = p; });

  var boxOf = function (key) {
    var p = byKey[key];
    return (p && p.box) ? p.box : [BASE_W, BASE_H];
  };

  var fitPreview = function (holder) {
    var f = holder.querySelector('iframe');
    if (!f) return;
    var w = holder.clientWidth;
    if (!w) return;
    var box = boxOf(holder.dataset.preview);
    var s = w / box[0];
    f.style.width = box[0] + 'px';
    f.style.height = box[1] + 'px';
    f.style.transform = 'scale(' + s.toFixed(4) + ')';
  };

  var mountPreview = function (holder) {
    if (holder.dataset.mounted) return;
    holder.dataset.mounted = '1';
    var key = holder.dataset.preview;
    var p = byKey[key];
    if (!p) return;

    /* the frame is only built once its code is here. A site that lives
       somewhere else needs nothing; one carried inside projects.js waits for
       that file, and if it never comes the panel says so instead of sitting
       on "loading" for good. */
    var token = (holder.__mk || 0) + 1;
    holder.__mk = token;
    var build = function () {
      if (!holder.dataset.mounted || holder.__mk !== token) return;
      var f = document.createElement('iframe');
      f.setAttribute('title', p.title + ', running');
      f.setAttribute('loading', 'lazy');
      f.setAttribute('scrolling', 'no');
      /* size it before it loads, so the site measures the viewport it keeps */
      var box = boxOf(key);
      f.style.width = box[0] + 'px';
      f.style.height = box[1] + 'px';
      f.style.transformOrigin = '0 0';
      var w0 = holder.clientWidth || 700;
      f.style.transform = 'scale(' + (w0 / box[0]).toFixed(4) + ')';
      holder.appendChild(f);
      mounted.push(holder);
      if (p.live && !p.embed) { f.src = p.live; }
      else if (window.__SITES && window.__SITES[key]) { f.srcdoc = window.__SITES[key]; }
      else if (p.live) { f.src = p.live; }
      else { return; }
      if (p.play === 'space') {
        f.addEventListener('load', function () { demoKey(key); });
        setTimeout(function () { demoKey(key); }, 1200);
      }
      var ph = holder.querySelector('.ph');
      if (ph) setTimeout(function () { if (ph.parentNode) ph.parentNode.removeChild(ph); }, 900);
    };

    if (p.live || (window.__SITES && window.__SITES[key])) { build(); return; }
    loadSites().then(build, function () {
      var ph = holder.querySelector('.ph');
      if (ph) ph.textContent = p.title + ' needs a connection to open here';
    });
  };

  /* ── when a preview is built, and when it is let go ───────────────
     A panel is built two screens before it can be seen, so it is already
     running when it arrives and there is no wait to watch, and it is only
     let go once it is three screens away, so scrolling back to it never
     shows a reload. Between those two it stays up, warm, whatever it costs:
     a live site is a live site, and memory is cheaper than a blank panel. */
  var AHEAD = '200% 0px 200% 0px';
  var KEEP = '300% 0px 300% 0px';

  /* how far a panel is from the screen, in px, so the nearest one is built first */
  var distanceTo = function (el) {
    var r = el.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight || 800;
    if (r.bottom < 0) return -r.bottom;
    if (r.top > vh) return r.top - vh;
    return 0;
  };

  /* one preview at a time. Seventeen live sites mounting together is what
     used to lock the page up when the work section came into view. */
  var queue = [], pumping = false;
  var pump = function () {
    if (pumping || !queue.length) return;
    /* nearest first: the panel about to arrive is built before one further off,
       so a fast flick still finds the one under it already running */
    queue.sort(function (a, b) { return distanceTo(a) - distanceTo(b); });
    pumping = true;
    var next = queue.shift();
    mountPreview(next);
    setTimeout(function () { pumping = false; pump(); }, 420);
  };
  var request = function (el) {
    if (!el || el.dataset.mounted || queue.indexOf(el) !== -1) return;
    queue.push(el);
    pump();
  };

  /* take a preview down: the document goes, so the site actually stops instead
     of idling behind a hidden frame, and the placeholder comes back so the panel
     is never an empty box while it is being rebuilt */
  var unmountPreview = function (holder) {
    if (!holder || !holder.dataset.mounted) return;
    var f = holder.querySelector('iframe');
    if (f) {
      f.removeAttribute('srcdoc');
      f.removeAttribute('src');
      if (f.parentNode) f.parentNode.removeChild(f);
    }
    delete holder.dataset.mounted;
    var at = mounted.indexOf(holder);
    if (at > -1) mounted.splice(at, 1);
    var q = queue.indexOf(holder);
    if (q > -1) queue.splice(q, 1);
    if (!holder.querySelector('.ph')) {
      var p = byKey[holder.dataset.preview];
      var ph = document.createElement('div');
      ph.className = 'ph';
      ph.textContent = 'loading ' + (p ? p.title : 'this one');
      holder.appendChild(ph);
    }
  };

  var previews = $$('[data-preview]');
  if ('IntersectionObserver' in window) {
    var near = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) request(e.target); });
    }, { rootMargin: AHEAD });
    var far = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (!e.isIntersecting) unmountPreview(e.target); });
    }, { rootMargin: KEEP });
    previews.forEach(function (h) { near.observe(h); far.observe(h); });
  } else {
    previews.forEach(mountPreview);
  }

  addEventListener('resize', function () {
    mounted.forEach(fitPreview);
    fitRunner();
  });

  /* ── runner: one project, full screen ───────────────────────────── */
  var runner = $('#runner'), rnFrame = $('#rnFrame'), rnTitle = $('#rnTitle'), rnClose = $('#rnClose'), rnBody = $('#rnBody');
  var shown = '';

  var fitRunner = function () {
    if (!runner || runner.hidden || !rnBody || !rnFrame) return;
    var p = byKey[shown];
    var w = rnBody.clientWidth, h = rnBody.clientHeight;
    if (!w || !h) return;
    if (p && p.box) {
      var s = Math.min(w / p.box[0], (h * 0.95) / p.box[1]);
      s = Math.max(1, Math.min(s, 4));
      rnFrame.style.width = (w / s).toFixed(1) + 'px';
      rnFrame.style.height = (h / s).toFixed(1) + 'px';
      rnFrame.style.transform = 'scale(' + s.toFixed(4) + ')';
    } else {
      rnFrame.style.width = w + 'px';
      rnFrame.style.height = h + 'px';
      rnFrame.style.transform = 'none';
    }
  };

  var rnNote = document.querySelector('.runner__bar .n');
  if (rnFrame) {
    rnFrame.addEventListener('load', function () {
      if (rnNote) rnNote.textContent = 'his own build, running here';
    });
  }

  var shutRunner = function () {
    if (!runner || runner.hidden) return;
    runner.hidden = true;
    rnFrame.removeAttribute('srcdoc');
    rnFrame.removeAttribute('src');
    shown = '';
    document.body.style.overflow = '';
  };

  var runSite = function (key) {
    var p = byKey[key];
    if (!p || !runner) return;
    shown = key;
    rnTitle.textContent = p.title;
    runner.hidden = false;
    document.body.style.overflow = 'hidden';
    if (rnNote) rnNote.textContent = 'loading…';
    fitRunner();
    rnFrame.removeAttribute('srcdoc');
    rnFrame.removeAttribute('src');
    var open = function () {
      if (shown !== key) return;              /* closed again while it loaded */
      if (p.live) { rnFrame.src = p.live; }
      else if (window.__SITES && window.__SITES[key]) { rnFrame.srcdoc = window.__SITES[key]; }
    };
    if (p.live || (window.__SITES && window.__SITES[key])) { open(); }
    else {
      loadSites().then(open, function () {
        if (rnNote) rnNote.textContent = 'this one needs a connection to open';
      });
    }
    if (rnClose) rnClose.focus({ preventScroll: true });
  };

  var go = function (key) { return function (e) { if (e) { e.preventDefault(); e.stopPropagation(); } runSite(key); }; };
  $$('[data-run]').forEach(function (b) { b.addEventListener('click', go(b.dataset.run)); });
  $$('[data-preview]').forEach(function (s) { s.addEventListener('click', go(s.dataset.preview)); });
  document.addEventListener('click', function (e) {
    var lv = e.target.closest ? e.target.closest('[data-live]') : null;
    if (lv) { e.preventDefault(); e.stopPropagation(); arm(lv.dataset.live, lv.dataset.live === 'flapper'); return; }
    var of = e.target.closest ? e.target.closest('[data-off]') : null;
    if (of) { e.preventDefault(); e.stopPropagation(); disarm(of.dataset.off); return; }
    var b = e.target.closest ? e.target.closest('[data-run]') : null;
    if (b) { e.preventDefault(); runSite(b.dataset.run); return; }
    var s = e.target.closest ? e.target.closest('[data-preview]') : null;
    if (s && s.dataset.preview) { runSite(s.dataset.preview); }
  }, true);

  if (rnClose) rnClose.addEventListener('click', shutRunner);
  addEventListener('keydown', function (e) { if (e.key === 'Escape') shutRunner(); });

  /* ── the previews are live, not pictures ─────────────────────────
     One press and the frame is his real site under the pointer: the
     tournament's fighter select, the flapper's game, the maths pages.
     For the flapper the press is space, so the page listens for it and
     hands it to the frame - a frame without focus never hears a key. */
  var inView = function (el) {
    if (!el) return false;
    var r = el.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight || 800;
    var overlap = Math.min(r.bottom, vh) - Math.max(r.top, 0);
    return overlap > Math.min(r.height, vh) * 0.45;
  };

  var frameFor = function (key) {
    if (runner && !runner.hidden && shown === key) return rnFrame;
    var h = holders[key];
    return h ? h.querySelector('iframe') : null;
  };

  var playKey = function (key, solo) {
    var f = frameFor(key);
    if (!f || !f.contentWindow) return false;
    try { f.contentWindow.postMessage({ mk: 'play', solo: !!solo }, '*'); return true; } catch (err) { return false; }
  };

  /* the flapper keeps itself alive in its frame, so the panel is never a
     dead menu: it plays a run, and it restarts instead of sitting on over */
  var demoKey = function (key) {
    var h = holders[key];
    var f = h ? h.querySelector('iframe') : null;
    if (!f || !f.contentWindow) return;
    try { f.contentWindow.postMessage({ mk: 'demo' }, '*'); } catch (err) {}
  };

  var arm = function (key, start) {
    var h = holders[key];
    if (h) {
      h.classList.add('is-live');
      var f = h.querySelector('iframe');
      if (f) f.style.pointerEvents = 'auto';
    }
    if (start) playKey(key, false);
  };

  var disarm = function (key) {
    var h = holders[key];
    if (!h) return;
    h.classList.remove('is-live');
    var f = h.querySelector('iframe');
    if (f) f.style.pointerEvents = '';
  };

  addEventListener('message', function (e) {
    var d = e.data;
    if (!d) return;
    if (d.mk === 'open' && d.key && byKey[d.key]) { runSite(d.key); return; }
    if (d.mk === 'flapper' && holders.flapper) {
      var f = holders.flapper.querySelector('iframe');
      if (f && e.source === f.contentWindow) holders.flapper.classList.toggle('is-playing', !!d.running);
    }
  });

  addEventListener('keydown', function (e) {
    if (e.code !== 'Space' && e.key !== ' ') return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (runner && !runner.hidden) {
      if (shown === 'flapper' && playKey('flapper', true)) e.preventDefault();
      return;
    }
    if (holders.flapper && inView(holders.flapper)) {
      e.preventDefault();
      arm('flapper', true);
    }
  });

  var yr = $('#footYear');
  if (yr) yr.textContent = String(new Date().getFullYear());

  /* the story section invites the book, so the book starts coming down once
     that section is a screen away: by the time a thumb reaches the button the
     pages are already here instead of arriving after the press */
  var story = $('#story');
  if (story && 'IntersectionObserver' in window) {
    var bringBook = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        bringBook.disconnect();
        loadBook().catch(function () {});
      });
    }, { rootMargin: '900px 0px 900px 0px' });
    bringBook.observe(story);
  }

  /* ── the story bible, read in place ───────────────────────────────
     The PDF is carried inside the page (bible.js) and drawn page
     by page by pdf.js as you reach it, so it opens from a folder on a
     phone with nothing to download and nothing to connect to.           */
  (() => {
    const panel = $('#reader'), body = $('#readerBody'), load = $('#rLoad'),
          count = $('#rCount'), titleEl = $('#rTitle'), pageIn = $('#rPage'), jump = $('#rJump');
    if (!panel || !body) return;
    const TOTAL = 219, START = { en: 39, ar: 89 };
    let doc = null, boot = null, io = null, open = false, cur = START.en, want = START.en, ratioSet = false;

    const setCount = n => { if (count) count.textContent = n + ' / ' + TOTAL; };

    /* every page box is reserved at the book's own page ratio before anything
       is drawn. Without this the empty boxes are 200px, the page you asked for
       is measured against them, and then the drawn pages above grow and shove
       you up the book - which is how "read in English" landed on page 7. */
    const goTo = n => {
      const t = body.querySelector('[data-p="' + n + '"]');
      if (!t) return;
      body.scrollTop = t.offsetTop;
      cur = n;
      setCount(n);
    };

    const fitRatio = async () => {
      if (ratioSet) return;
      try {
        const d = await ensure();
        const probe = await d.getPage(1);
        const vp = probe.getViewport({ scale: 1 });
        body.style.setProperty('--pr', (vp.width / vp.height).toFixed(4));
        ratioSet = true;
        goTo(want);
      } catch (err) {}
    };

    const pill = $('#rLoadText'), pillBox = $('#rLoad');
    const say = t => { if (pill) pill.textContent = t; };
    const ensure = () => {
      if (doc) return Promise.resolve(doc);
      if (boot) return boot;
      /* the book is four megabytes of PDF plus the pdf engine, so it is only
         fetched when someone opens it - and while it comes, the count is on
         screen and the PDF link beside it works whether this finishes or not */
      const watcher = setInterval(() => {
        if (!bytes.total) return;
        say('Opening the book\u2026 ' + Math.round(Math.min(0.99, bytes.got / bytes.total) * 100) + '%');
      }, 400);
      boot = loadBook().then(async () => {
        if (!window.pdfjsLib || !window.__BIBLE_B64) throw new Error('no pdf engine');
        const raw = atob(window.__BIBLE_B64);
        const bytes = new Uint8Array(raw.length);
        for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
        const workerSrc = URL.createObjectURL(new Blob([window.__PDF_WORKER_SRC], { type: 'application/javascript' }));
        pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;
        doc = await pdfjsLib.getDocument({ data: bytes, isEvalSupported: false }).promise;
        return doc;
      }).catch(err => { boot = null; throw err; }).then(d => { clearInterval(watcher); return d; },
                                                        err => { clearInterval(watcher); throw err; });
      return boot;
    };

    let running = 0;
    const queue = [];
    const pump = () => {
      if (running >= 1 || !queue.length) return;
      running++;
      const next = queue.shift();
      draw(next).finally(() => { running--; pump(); });
    };

    const draw = async holder => {
      if (holder.dataset.done) return;
      holder.dataset.done = '1';
      const n = +holder.dataset.p;
      try {
        const d = await ensure();
        const page = await d.getPage(n);
        const base = page.getViewport({ scale: 1 });
        const wide = holder.clientWidth || 720;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const scale = Math.min(2.2, (wide * dpr) / base.width);
        const vp = page.getViewport({ scale });
        const c = document.createElement('canvas');
        c.width = vp.width | 0; c.height = vp.height | 0;
        /* render off-document, then mount */
        await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
        holder.appendChild(c);
        holder.style.aspectRatio = 'auto';
        if (load) load.classList.add('gone');
      } catch (err) {
        holder.dataset.done = '';
        say('The book could not open here \u2014 use the PDF');
      }
    };

    const onScroll = () => {
      const kids = body.children;
      const y = body.scrollTop + 40;
      for (let i = 0; i < kids.length; i++) {
        const el = kids[i];
        if (el.offsetTop <= y && el.offsetTop + el.offsetHeight > y) { cur = i + 1; break; }
      }
      setCount(cur);
    };

    const shut = () => {
      if (!open) return;
      open = false;
      panel.classList.remove('on');
      document.body.style.overflow = '';
      setTimeout(() => {
        panel.hidden = true;
        body.innerHTML = '';
        if (io) { io.disconnect(); io = null; }
      }, 560);
    };

    const show = lang => {
      const ar = lang === 'ar';
      open = true;
      panel.hidden = false;
      panel.dir = ar ? 'rtl' : 'ltr';
      panel.classList.remove('on');
      titleEl.textContent = ar ? 'دليل القصة' : 'The story bible';
      body.innerHTML = '';
      body.scrollTop = 0;
      if (io) io.disconnect();
      queue.length = 0;
      const frag = document.createDocumentFragment();
      for (let i = 1; i <= TOTAL; i++) {
        const d = document.createElement('div');
        d.className = 'rp';
        d.dataset.p = i;
        d.dataset.n = i;
        frag.appendChild(d);
      }
      body.appendChild(frag);
      if (load) load.classList.remove('gone');
      say('Opening the book\u2026');
      cur = want = START[ar ? 'ar' : 'en'];
      setCount(cur);
      document.body.style.overflow = 'hidden';
      requestAnimationFrame(() => panel.classList.add('on'));
      io = new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting || e.target.dataset.done) return;
        if (queue.includes(e.target)) return;
        queue.push(e.target);
        pump();
      }), { root: body, rootMargin: '800px 0px 800px 0px' });
      [...body.children].forEach(el => io.observe(el));
      requestAnimationFrame(() => goTo(want));
      body.addEventListener('scroll', onScroll, { passive: true });
      setTimeout(() => ensure().catch(() => {}), 60);
      fitRatio();
    };

    $$('[data-read]').forEach(b => b.addEventListener('click', () => show(b.dataset.read)));
    const closeBtn = $('#rClose');
    if (closeBtn) closeBtn.addEventListener('click', shut);
    addEventListener('keydown', e => { if (e.key === 'Escape' && open) shut(); });
    if (jump) jump.addEventListener('submit', e => {
      e.preventDefault();
      const n = Math.min(TOTAL, Math.max(1, parseInt(pageIn.value, 10) || 1));
      want = n;
      goTo(n);
      pageIn.value = '';
      fitRatio();
    });
  })();

  /* ── the shapes lean away from the pointer ──────────────────────
     one handler for the whole page, never one per shape: the pointer is
     written down once, and a single frame moves whichever shapes are inside
     the radius. The offset rides in a custom property, so the slow float
     keeps running underneath it and nothing else about the page is touched.
     A finger gets the same thing on tap, which never blocks a scroll. */
  (function () {
    var els = $$('.confetti span');
    if (!els.length || reduce) return;

    var REACH = 150, PUSH = 22, touchTimer = 0;
    var px = 0, py = 0, queued = false, spots = null, stale = true;

    var measure = function () {
      var sx = window.pageXOffset, sy = window.pageYOffset;
      spots = els.map(function (el) {
        var r = el.getBoundingClientRect();
        return [el, r.left + r.width / 2 + sx, r.top + r.height / 2 + sy, r.width];
      });
      stale = false;
    };

    var frame = function () {
      queued = false;
      if (stale) measure();
      var cx = px + window.pageXOffset, cy = py + window.pageYOffset;
      for (var i = 0; i < spots.length; i++) {
        var el = spots[i][0];
        var dx = cx - spots[i][1], dy = cy - spots[i][2];
        var d = Math.sqrt(dx * dx + dy * dy) || 1;
        if (d < REACH) {
          /* a small shape is only nudged a little: it lives in a narrow strip,
             and the one in the gutter has a card on either side of it */
          var cap = el.classList.contains('w--gap') ? 10 : PUSH;
          var f = (1 - d / REACH) * Math.min(cap, Math.max(10, spots[i][3]));
          el.style.setProperty('--px', (dx / d * f).toFixed(1) + 'px');
          el.style.setProperty('--py', (dy / d * f).toFixed(1) + 'px');
        } else if (el.style.getPropertyValue('--px')) {
          el.style.setProperty('--px', '0px');
          el.style.setProperty('--py', '0px');
        }
      }
    };

    var queue = function () {
      if (!queued) { queued = true; requestAnimationFrame(frame); }
    };
    var rest = function () { px = -9999; py = -9999; queue(); };

    addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      px = e.clientX; py = e.clientY; queue();
    }, { passive: true });

    /* a tap pushes the shapes around it, then they drift back. pointerdown
       does not claim the gesture, so a scroll that starts there still scrolls. */
    addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'touch') return;
      px = e.clientX; py = e.clientY; queue();
      clearTimeout(touchTimer);
      touchTimer = setTimeout(rest, 700);
    }, { passive: true });

    addEventListener('pointerout', function (e) { if (!e.relatedTarget) rest(); }, { passive: true });
    addEventListener('resize', function () { stale = true; }, { passive: true });
    addEventListener('scroll', function () { stale = true; }, { passive: true });
    addEventListener('load', function () { stale = true; });
    setTimeout(function () { stale = true; }, 1400);
  })();

})();
