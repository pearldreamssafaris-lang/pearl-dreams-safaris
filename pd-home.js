/* Pearl Dreams Safaris: home page behaviour (load AFTER pd-data.js and pd-core.js). */
(function () {
  'use strict';
  if (!window.PD) return;
  var D = PD.data, $ = PD.$, $$ = PD.$$, esc = PD.esc, local = D.fallbackImages || [];

  /* 1. Hero background: a photo or a video chosen by the admin (Website Studio) */
  PD.settings().then(function (s) {
    var h = s && s.hero, box = $('#heroMedia'); if (!h || !h.url || !box) return;
    box.innerHTML = '';
    if (h.type === 'video') {
      var v = document.createElement('video'); v.muted = v.defaultMuted = v.loop = v.autoplay = v.playsInline = true;
      v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto'; if (h.poster) v.poster = PD.img(h.poster, 1600);
      v.src = PD.img(h.url); box.appendChild(v); var p = v.play && v.play(); if (p && p.catch) p.catch(function () { });
    } else { var d = document.createElement('div'); d.className = 'hm-img'; d.style.backgroundImage = 'url("' + PD.img(h.url, 2000) + '")'; box.appendChild(d); }
    $('#home').classList.add('has-media');
  }).catch(function () { });

  /* 2. Reviews sliding across the hero */
  PD.testimonials().then(function (list) {
    var box = $('#heroRev'); if (!box) return; var row = $('.hr-row', box);
    if (!list.length) { row.innerHTML = '<a class="hr-card" href="testimonial.html"><span class="st">' + PD.stars(5) + '</span><p>Travelled with us? Tell the next traveller what it was like.</p><b>Share your story &rarr;</b></a>'; return; }
    var cards = list.slice(0, 16).map(function (t) {
      return '<a class="hr-card" href="testimonial.html"><span class="st" aria-label="' + t.rating + ' out of 5">' + PD.stars(t.rating) + '</span><p>&ldquo;' + esc(t.text) + '&rdquo;</p><b>' + esc(t.name) + '</b>' + (t.country ? '<small>' + esc(t.country) + '</small>' : '') + '</a>';
    });
    PD.marquee(row, cards, { sec: 6, gap: 16 });
  }).catch(function () { });

  /* 3. Destinations: a sliding row of links, plus what the visitor looked at last */
  PD.destinations().then(function (all) {
    var n = $('#destCount'); if (n) n.textContent = all.length;
    var m = $('#destMarq');
    if (m) PD.marquee(m, all.map(function (d) { return '<a class="dchip" href="destination-detail.html?d=' + encodeURIComponent(d.slug) + '"><span translate="no">' + PD.flag(d.cc, 24) + '</span>' + esc(d.name) + '</a>'; }), { sec: 3, gap: 12 });
    var rec = PD.recentDests().map(function (s) { return all.filter(function (x) { return x.slug === s; })[0]; }).filter(Boolean).slice(0, 4), r = $('#recent');
    if (r && rec.length) { r.hidden = false; r.innerHTML = '<b>Pick up where you left off</b>' + rec.map(function (d) { return '<a class="dchip" href="destination-detail.html?d=' + encodeURIComponent(d.slug) + '"><span translate="no">' + PD.flag(d.cc, 24) + '</span>' + esc(d.name) + '</a>'; }).join(''); }
  }).catch(function () { });

  /* 4. Gallery: connected to the photos and videos the admin uploads */
  PD.media().then(function (m) {
    var g = $('#galStrip'); if (!g) return;
    var ph = m.photos.length ? m.photos : local.map(function (s) { return { src: s, title: 'Pearl Dreams Safaris moment' }; });
    var el = function (p) { return '<a class="g-it" href="photos.html"><img loading="lazy" src="' + esc(PD.img(p.src, 720)) + '" alt="' + esc(p.title || 'Pearl Dreams Safaris photo') + '"></a>'; };
    var a = ph.filter(function (_, i) { return i % 2 === 0; }), b = ph.filter(function (_, i) { return i % 2 === 1; });
    g.innerHTML = '<div class="r1"></div>' + (b.length >= 3 ? '<div class="r2"></div>' : '');
    PD.marquee($('.r1', g), a.slice(0, 14).map(el), { sec: 6, gap: 16 });
    if (b.length >= 3) PD.marquee($('.r2', g), b.slice(0, 14).map(el), { sec: 6, gap: 16, reverse: true });
    var v = $('#galVids'); if (v && m.videos.length) {
      v.hidden = false; v.innerHTML = m.videos.slice(0, 2).map(function (x) { return '<div class="vid pd-rv"><video controls muted playsinline preload="none" aria-label="' + esc(x.title || 'Safari video') + '"><source src="' + esc(x.src) + '"></video><span>' + esc(x.title || 'Safari video') + '</span></div>'; }).join(''); PD.reveal(v);
    }
  }).catch(function () { });

  /* 5. Staff sliding row (Firestore "team", edited in the Website Studio).
        Every card always shows an image: the member's photo, or a designed portrait if there is none / it fails to load. */
  var roles = [['Safari Guides', 'Know every park by heart'], ['Driver-Guides', 'Safe, calm, always on time'], ['Reservations', 'Permits, lodges and routes'], ['Guest Care', 'With you before, during and after']];
  var tints = [['#2e7d32', '#0e2a11'], ['#3d6b3f', '#10170f'], ['#1f6b3a', '#0b2a16'], ['#4c7d2a', '#17240f']];
  function portrait(i, label) {
    var t = tints[i % tints.length], id = 'pg' + i + '_' + Math.round(Math.random() * 1e6);
    return '<svg class="pt-svg" viewBox="0 0 300 315" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + esc(label || 'Team member') + '" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><linearGradient id="' + id + 'a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + t[0] + '"/><stop offset="1" stop-color="' + t[1] + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3e7cf"/><stop offset="1" stop-color="#d9c49c"/></linearGradient></defs>' +
      '<rect width="300" height="315" fill="url(#' + id + 'a)"/>' +
      '<circle cx="245" cy="60" r="70" fill="#fff" fill-opacity=".07"/><circle cx="40" cy="250" r="90" fill="#fff" fill-opacity=".05"/>' +
      '<path d="M0 262 Q75 232 150 258 T300 246 V315 H0Z" fill="#000" fill-opacity=".18"/>' +
      '<path d="M45 315 C45 238 98 214 150 214 C202 214 255 238 255 315Z" fill="url(#' + id + 'b)"/>' +
      '<path d="M128 214 L150 250 L172 214Z" fill="' + t[1] + '" fill-opacity=".55"/>' +
      '<rect x="134" y="176" width="32" height="42" rx="14" fill="#c9b289"/>' +
      '<circle cx="150" cy="140" r="52" fill="url(#' + id + 'b)"/>' +
      '</svg>';
  }
  function staffCard(name, role, photo, i) {
    var pic = photo ? '<img loading="lazy" src="' + esc(PD.img(photo, 600)) + '" alt="' + esc(name) + '" onerror="this.remove()">' : '';
    return '<article class="staff-card"><div class="ph0">' + portrait(i, name) + pic + '</div><div class="in"><b>' + esc(name) + '</b><small>' + esc(role || '') + '</small></div></article>';
  }
  function fallbackTeam() { var row = $('#teamRow'); if (row) PD.marquee(row, roles.map(function (r, i) { return staffCard(r[0], r[1], '', i); }), { sec: 5, gap: 18 }); }
  PD.docs('team').then(function (rows) {
    rows.sort(function (a, b) { return (a.order || 999) - (b.order || 999); });
    var row = $('#teamRow'); if (!row) return;
    if (!rows.length) return fallbackTeam();
    PD.marquee(row, rows.map(function (r, i) { return staffCard(r.name, r.role, r.photo, i); }), { sec: 5, gap: 18 });
  }).catch(fallbackTeam);

  /* 6. Explore the site: animated tab panels */
  var ex = $('.ex'); if (ex) {
    var tabs = $$('.ex-tabs button', ex), panels = $$('.ex-panel', ex), cur = 0, timer, touched = false;
    function go(i) {
      if (i === cur && panels[i].classList.contains('on')) return;
      panels[cur].classList.remove('on'); panels[cur].classList.add('out'); (function (p) { setTimeout(function () { p.classList.remove('out'); }, 800); })(panels[cur]);
      cur = i; panels[i].classList.add('on');
      tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
      ex.classList.remove('auto'); void ex.offsetWidth; if (!touched) ex.classList.add('auto');
    }
    function auto() { clearInterval(timer); if (PD.reduced || touched) return; ex.classList.add('auto'); timer = setInterval(function () { go((cur + 1) % tabs.length); }, 8000); }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { touched = true; clearInterval(timer); go(i); });
      t.addEventListener('keydown', function (e) { var k = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0; if (k) { e.preventDefault(); touched = true; clearInterval(timer); var n = (i + k + tabs.length) % tabs.length; go(n); tabs[n].focus(); } });
    });
    ex.addEventListener('pointermove', function (e) { var c = e.target.closest && e.target.closest('.ex-card'); if (!c) return; var r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
    ex.addEventListener('mouseenter', function () { clearInterval(timer); }); ex.addEventListener('mouseleave', auto);
    if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { auto(); io.disconnect(); } }, { threshold: .35 }); io.observe(ex); }
  }
})();
