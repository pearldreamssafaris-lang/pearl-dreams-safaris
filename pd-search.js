/* Pearl Dreams Safaris: site search. Keyword results appear at once; an open-source AI model
   then re-ranks them by meaning. Only public, visible content is searched. */
(function () {
  'use strict';
  var PAGES = ['index', 'about', 'services', 'itineraries', 'featuredtrips', 'lodge', 'destination', 'get-started',
    'gallery', 'photos', 'testimonial', 'location', 'parks-map', 'Payments', 'terms', 'privacy',
    'best-time-to-visit-uganda', 'gorilla-trekking-uganda', 'uganda-safari-cost'];
  var HIDE = 'script,style,noscript,template,svg,nav,header,footer,select,textarea,[hidden],.hidden,[aria-hidden="true"],' +
    '[style*="display:none"],[style*="display: none"],.admin-login-box,#adminLoginPanel,#adminUploadPanel';
  var STOP = /^(a|an|and|are|at|be|can|do|for|from|how|i|in|is|it|me|much|my|of|on|or|the|to|we|what|where|which|with|you|your)$/;
  var docs = [], seen = {}, building = null, worker = null, vectors = [], ready = false, failed = false, pending = {}, seq = 0;
  var box, input, list, status, timer, lastFocus;

  function clean(s) { return String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); }
  function add(title, text, url, page) {
    text = clean(text); title = clean(title) || page;
    if (text.length < 3) return;
    for (var i = 0; i < text.length; i += 420) {
      var part = text.slice(i, i + 480), key = (title + '|' + part).toLowerCase();
      if (seen[key]) continue; seen[key] = 1;
      docs.push({ title: title, text: part, url: url, page: page });
    }
  }

  function readPage(name, texts) {
    var file = name + '.html';
    return fetch(file).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (html) {
      var d = new DOMParser().parseFromString(html, 'text/html');
      var page = clean((d.title || name).split('|')[0]);
      if (name === 'index') page = 'Home';
      var parks = html.match(/var PARKS=(\[[\s\S]*?\]);/);
      if (parks) try { JSON.parse(parks[1]).forEach(function (p) { add(p.n, p.n + '. ' + p.t, file, page); }); } catch (e) { }
      d.querySelectorAll('[data-edit]').forEach(function (el) { if (texts[el.dataset.edit]) el.textContent = clean(texts[el.dataset.edit]); });
      d.querySelectorAll(HIDE).forEach(function (el) { el.remove(); });
      var head = page, buf = '';
      function flush() { if (buf.trim()) add(head, buf, file, page); buf = ''; }
      var walk = d.createTreeWalker(d.body, NodeFilter.SHOW_TEXT), n;
      while ((n = walk.nextNode())) {
        var h = n.parentElement.closest('h1,h2,h3,h4,summary');
        if (h) { var t = clean(h.textContent); if (t !== head) { flush(); head = t; buf = /[.!?]$/.test(t) ? t + ' ' : t + '. '; } continue; }
        if (n.nodeValue.trim()) buf += n.nodeValue + ' ';
      }
      flush();
    }).catch(function () { });
  }

  // content that is added by scripts or saved by the admin
  function liveContent() {
    var D = window.PD_DATA || {}, jobs = [];
    function dests(rows) {
      rows.forEach(function (d) {
        add(d.name, [d.name, d.country, d.tag, d.summary, d.about, (d.highlights || []).join(', '), (d.activities || []).join(', '),
          (d.animals || []).join(', '), d.best, d.days].filter(Boolean).join('. '), 'destination-detail.html?d=' + encodeURIComponent(d.slug), 'Destinations');
      });
    }
    (D.packages || []).forEach(function (p) {
      add(p.title, [p.title, p.dur, p.route, (p.chips || []).join(', '), p.price ? 'Price from $' + p.price : ''].filter(Boolean).join('. '), 'get-started.html', 'Trip package');
    });
    (window.PD_DEFAULT_GUIDE_VIDEOS || []).forEach(function (v) { add(v.title, v.title + '. ' + v.guideName + '. ' + v.spoken, 'gallery.html', 'Video gallery'); });
    if (!window.PD) return Promise.resolve();
    jobs.push(PD.destinations().then(dests, function () { dests(D.destinations || []); }));
    jobs.push(PD.docs('team').then(function (r) { r.forEach(function (m) { add(m.name, [m.name, m.role, m.bio].join('. '), 'about.html#team', 'Our team'); }); }));
    jobs.push(PD.testimonials().then(function (r) { r.forEach(function (t) { add('Review by ' + t.name, [t.name, t.country, t.trip, t.text].join('. '), 'testimonial.html', 'Testimonials'); }); }));
    jobs.push(PD.docs('news').then(function (r) { r.forEach(function (x) { if (x.published !== false) add(x.title, x.title + '. ' + (x.description || x.content || ''), 'admin-news.html', 'News'); }); }));
    // never let a slow or blocked database hold up the search
    return Promise.race([Promise.all(jobs.map(function (j) { return j.catch(function () { }); })),
      new Promise(function (ok) { setTimeout(ok, 6000); })]);
  }

  function build() {
    return building || (building = Promise.race([window.PD ? PD.siteText().catch(function () { return {}; }) : {},
      new Promise(function (ok) { setTimeout(ok, 2500, {}); })]).then(function (texts) {
        return Promise.all(PAGES.map(function (p) { return readPage(p, texts || {}); }).concat(liveContent()));
      }).then(startAI));
  }

  function startAI() {
    if (navigator.connection && navigator.connection.saveData) { failed = true; return; }
    try {
      worker = new Worker('pd-search-worker.js', { type: 'module' });
    } catch (e) { failed = true; return; }
    worker.onerror = function () { failed = true; render(); };
    worker.onmessage = function (e) {
      var m = e.data;
      if (m.error) { console.warn('AI search unavailable:', m.error); failed = true; return render(); }
      if (m.part) {
        m.part.forEach(function (v, i) { vectors[m.from + i] = v; });
        if (m.done) { ready = true; render(); }
      } else if (pending[m.id]) { pending[m.id](m.vectors[0]); delete pending[m.id]; }
    };
    worker.postMessage({ id: 0, type: 'index', texts: docs.map(function (d) { return d.title + '. ' + d.text; }) });
  }

  function words(q) {
    var all = q.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [], key = all.filter(function (w) { return !STOP.test(w); });
    return (key.length ? key : all).map(function (w) { return w.length > 3 ? w.replace(/s$/, '') : w; });
  }
  function keyword(d, w) {
    var t = d.title.toLowerCase(), x = d.text.toLowerCase(), s = 0;
    w.forEach(function (k) { if (t.indexOf(k) > -1) s += 2; if (x.indexOf(k) > -1) s += 1; });
    return s / (w.length * 3 || 1);
  }
  function rank(q, vec) {
    var w = words(q), used = {};
    return docs.map(function (d, i) {
      var k = keyword(d, w), ai = 0;
      if (vec && vectors[i]) for (var j = 0; j < vec.length; j++) ai += vec[j] * vectors[i][j];
      return { d: d, score: ai + 0.45 * k, ok: k > 0 || ai > 0.32 };
    }).filter(function (r) { return r.ok; }).sort(function (a, b) { return b.score - a.score; })
      .filter(function (r) { var key = r.d.url + '|' + r.d.title; if (used[key]) return false; return (used[key] = true); })
      .slice(0, 8);
  }
  function snippet(d, q) {
    var w = words(q), s = d.text.split(/(?<=[.!?])\s+/), best = 0, top = -1;
    s.forEach(function (x, i) { var n = w.filter(function (k) { return x.toLowerCase().indexOf(k) > -1; }).length; if (n > top) { top = n; best = i; } });
    var out = s.slice(best, best + 2).join(' ');
    return out.length > 190 ? out.slice(0, 190) + '…' : out;
  }

  function show(rows, q, byAI) {
    list.textContent = '';
    rows.forEach(function (r) {
      var a = document.createElement('a'); a.className = 'pds-r';
      a.href = r.d.url + (r.d.url.indexOf('#') < 0 ? '#:~:text=' + encodeURIComponent(r.d.title).replace(/-/g, '%2D') : '');
      [['small', r.d.page], ['b', r.d.title], ['span', snippet(r.d, q)]].forEach(function (p) {
        var el = document.createElement(p[0]); el.textContent = p[1]; a.appendChild(el);
      });
      a.onclick = function (e) {   // result on this page: scroll there
        if (r.d.url !== 'index.html') return;
        var hit = [].filter.call(document.querySelectorAll('main h1,main h2,main h3,main h4,main summary'), function (h) { return clean(h.textContent) === r.d.title; })[0];
        if (!hit) return;
        e.preventDefault(); close(); hit.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
      list.appendChild(a);
    });
    status.textContent = !rows.length ? 'Nothing found. Try other words.' :
      byAI ? 'AI results, matched by meaning' : failed ? 'Keyword results' : 'Keyword results · AI is getting ready…';
  }

  function render() {
    if (!box || !box.classList.contains('open')) return;
    var q = input.value.trim(), mine = ++seq;
    if (q.length < 2) { list.textContent = ''; status.textContent = 'Search trips, destinations, lodges, prices, reviews and more.'; return; }
    show(rank(q), q, false);
    if (!ready || failed) return;
    pending[mine] = function (vec) { if (mine === seq) show(rank(q, vec), q, true); };
    worker.postMessage({ id: mine, type: 'query', texts: [q] });
  }

  function open() {
    lastFocus = document.activeElement; box.classList.add('open'); document.documentElement.style.overflow = 'hidden'; input.focus();
    if (!docs.length) status.textContent = 'Loading…';
    build().then(render);
  }
  function close() { box.classList.remove('open'); document.documentElement.style.overflow = ''; if (lastFocus) lastFocus.focus(); }

  var css = '.pds-btn{display:inline-flex;align-items:center;gap:8px;cursor:pointer;font:700 .85rem Sora,system-ui,sans-serif;border-radius:999px;border:1.5px solid rgba(245,245,220,.4);background:rgba(8,16,9,.35);color:#f5f5dc;padding:10px 16px}' +
    '.pds-btn svg{width:17px;height:17px;flex:none}.pds-top{margin-left:auto;position:relative;z-index:2}@media(max-width:560px){.pds-top span{display:none}.pds-top{padding:10px}}' +
    '.pds-big{width:min(520px,100%);margin:18px 0;padding:16px 22px;font-size:1rem;background:#fbfaef;color:#0e0f0d;border:0;justify-content:flex-start}' +
    '.pds{position:fixed;inset:0;z-index:99990;display:none;background:rgba(8,16,9,.7);padding:6vh 14px}.pds.open{display:block}' +
    '.pds-c{max-width:680px;margin:auto;background:#fbfaef;color:#0e0f0d;border-radius:22px;display:flex;flex-direction:column;max-height:86vh;font-family:Manrope,system-ui,sans-serif;overflow:hidden}' +
    '.pds-h{display:flex;gap:10px;padding:16px}.pds-h input{flex:1;min-width:0;font:inherit;font-size:1.05rem;padding:13px 18px;border-radius:999px;border:2px solid #2e7d32;background:#fff;color:#0e0f0d}' +
    '.pds-h button{border:0;background:#17421b;color:#fff;border-radius:999px;padding:0 18px;cursor:pointer;font-weight:700}.pds-s{padding:0 20px 10px;font-size:.82rem;opacity:.65}' +
    '.pds-l{overflow:auto;padding:0 12px 14px}.pds-r{display:block;padding:12px 14px;border-radius:14px;text-decoration:none;color:inherit}.pds-r:hover,.pds-r:focus{background:#e6f2e6;outline:0}' +
    '.pds-r small{display:block;font-size:.72rem;font-weight:700;color:#2e7d32}.pds-r b{display:block}.pds-r span{display:block;font-size:.88rem;opacity:.75}';
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';
  function button(cls, label) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'pds-btn ' + cls; b.innerHTML = ICON + '<span></span>';
    b.lastChild.textContent = label; b.setAttribute('aria-label', 'Search this website'); b.onclick = open; return b;
  }
  function init() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var bar = document.querySelector('header.top .wrap');
    if (bar) bar.insertBefore(button('pds-top', 'Search'), document.getElementById('nav'));
    var cta = document.querySelector('.hero .cta');
    if (cta) cta.parentNode.insertBefore(button('pds-big', 'Search trips, parks, lodges, prices…'), cta);
    box = document.createElement('div'); box.className = 'pds'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Search');
    box.innerHTML = '<div class="pds-c"><div class="pds-h"><input type="search" placeholder="Ask or search, e.g. where can I see gorillas?" aria-label="Search this website" autocomplete="off"><button type="button">Close</button></div><div class="pds-s" role="status"></div><div class="pds-l"></div></div>';
    document.body.appendChild(box);
    input = box.querySelector('input'); list = box.querySelector('.pds-l'); status = box.querySelector('.pds-s');
    box.querySelector('button').onclick = close;
    box.onclick = function (e) { if (e.target === box) close(); };
    input.oninput = function () { clearTimeout(timer); timer = setTimeout(render, 220); };
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && box.classList.contains('open')) close();
      else if ((e.key === '/' || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !e.target.isContentEditable) { e.preventDefault(); open(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
