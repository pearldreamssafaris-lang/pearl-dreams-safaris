/* Pearl Dreams Safaris: shared engine (load AFTER pd-data.js).
   Firebase helpers, 50-language switcher, visitor memory, page transitions,
   editable text/images for the admin, media + testimonial loaders. */
(function () {
  'use strict';
  var D = window.PD_DATA || {};
  var PD = window.PD = { data: D };
  var CFG = {
    firebase: {
      apiKey: "AIzaSyAm3w6yrzOWzNpqNgKpGqjwaweqJaC0sXo",
      authDomain: "pearldreamssafaris-ab35b.firebaseapp.com",
      databaseURL: "https://pearldreamssafaris-ab35b-default-rtdb.firebaseio.com",
      projectId: "pearldreamssafaris-ab35b",
      storageBucket: "pearldreamssafaris-ab35b.appspot.com",
      messagingSenderId: "732800395999",
      appId: "1:732800395999:web:e2925b1c7ee4bd818ad76a"
    },
    cloud: "jhxsn43g", preset: "Pearl_Gallery", photoTag: "pearl_photos",
    admins: ["pearldreamssafari@gmail.com", "pearldreamssafaris@gmail.com"]
  };
  PD.cfg = CFG;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  PD.$ = $; PD.$$ = $$;
  PD.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  PD.reduced = reduced;

  /* ---------- tiny storage (never throws) ---------- */
  function lsGet(k) { try { return JSON.parse(localStorage.getItem('pd_' + k)); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem('pd_' + k, JSON.stringify(v)); } catch (e) { } }
  PD.store = { get: lsGet, set: lsSet };

  /* ---------- injected component styles ---------- */
  var css = '' +
    'html.pd-js .pd-rv{opacity:0;transform:translateY(34px);transition:opacity .9s cubic-bezier(.2,.7,.2,1),transform .9s cubic-bezier(.2,.7,.2,1)}' +
    'html.pd-js .pd-rv[data-rv=left]{transform:translateX(-46px)}html.pd-js .pd-rv[data-rv=right]{transform:translateX(46px)}html.pd-js .pd-rv[data-rv=zoom]{transform:scale(.92)}' +
    'html.pd-js .pd-rv.pd-in{opacity:1;transform:none}' +
    '.pd-curtain{position:fixed;inset:0;z-index:99999;background:#17421b;display:grid;place-items:center;pointer-events:none;transform:translateY(-100%);transition:transform .55s cubic-bezier(.77,0,.18,1)}' +
    '.pd-curtain.pd-cover{transform:translateY(0);pointer-events:all}.pd-curtain.pd-start{transform:translateY(0);transition:none}' +
    '.pd-curtain img{width:120px;height:120px;object-fit:contain;animation:pdpulse 1s ease-in-out infinite alternate}@keyframes pdpulse{to{transform:scale(1.12);opacity:.7}}' +
    '.pd-marq{overflow:hidden;position:relative;-webkit-mask-image:linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent);mask-image:linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent)}' +
    '.pd-track{display:flex;gap:var(--pd-gap,18px);width:max-content;animation:pdmarq var(--pd-dur,40s) linear infinite}.pd-marq:hover .pd-track,.pd-marq:focus-within .pd-track{animation-play-state:paused}' +
    '.pd-marq.rev .pd-track{animation-direction:reverse}@keyframes pdmarq{to{transform:translateX(calc(-50% - var(--pd-gap,18px)/2))}}' +
    '@media(prefers-reduced-motion:reduce){.pd-track{animation:none}.pd-marq{overflow-x:auto}html.pd-js .pd-rv{opacity:1;transform:none;transition:none}.pd-curtain{display:none}}' +
    /* language */
    '.pd-langbtn{display:inline-flex;align-items:center;gap:8px;background:rgba(245,245,220,.12);border:1px solid rgba(245,245,220,.3);color:inherit;border-radius:999px;padding:8px 14px 8px 10px;font:600 .82rem/1 Sora,system-ui,sans-serif;cursor:pointer;transition:background .25s,border-color .25s}.pd-langbtn:hover{background:rgba(245,245,220,.24)}' +
    '.pd-langbtn img{width:22px;height:16px;object-fit:cover;border-radius:3px}.pd-langbtn svg{width:15px;height:15px}' +
    '.pd-lp{position:fixed;inset:0;z-index:99990;display:none;align-items:center;justify-content:center;background:rgba(8,16,9,.66);backdrop-filter:blur(6px);padding:18px}.pd-lp.open{display:flex;animation:pdfade .25s}' +
    '@keyframes pdfade{from{opacity:0}}@keyframes pdup{from{opacity:0;transform:translateY(24px) scale(.97)}}' +
    '.pd-lpc{background:#fbfaef;color:#0e0f0d;border-radius:24px;width:min(880px,100%);max-height:88vh;display:flex;flex-direction:column;box-shadow:0 40px 100px rgba(0,0,0,.45);animation:pdup .35s cubic-bezier(.2,.7,.2,1);font-family:Manrope,system-ui,sans-serif}' +
    '.pd-lph{display:flex;gap:12px;align-items:center;padding:20px 24px;border-bottom:1px solid rgba(14,15,13,.12)}.pd-lph h3{font:800 1.25rem Sora,sans-serif;margin-right:auto}' +
    '.pd-lph input{flex:1;max-width:260px;padding:11px 16px;border-radius:999px;border:1.5px solid rgba(14,15,13,.2);background:#fff;font:inherit;font-size:.95rem}.pd-lph button{border:0;background:#17421b;color:#fff;width:38px;height:38px;border-radius:50%;font-size:1.2rem;cursor:pointer}' +
    '.pd-lpg{overflow:auto;padding:16px 20px 24px;display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px}' +
    '.pd-lpg button{display:flex;align-items:center;gap:10px;padding:11px 13px;border-radius:14px;border:1.5px solid transparent;background:#fff;cursor:pointer;text-align:left;font:inherit;color:inherit;transition:transform .2s,border-color .2s,background .2s}.pd-lpg button:hover{transform:translateY(-2px);border-color:#2e7d32}' +
    '.pd-lpg button.on{background:#e6f2e6;border-color:#2e7d32}.pd-lpg img{width:28px;height:20px;object-fit:cover;border-radius:3px;flex:none}.pd-lpg b{display:block;font-size:.92rem;line-height:1.2}.pd-lpg small{opacity:.6;font-size:.76rem}' +
    /* toast */
    '.pd-toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,30px);z-index:99980;background:#0e0f0d;color:#f5f5dc;border:1px solid rgba(245,245,220,.2);border-radius:18px;padding:16px 20px;max-width:min(560px,92vw);box-shadow:0 20px 60px rgba(0,0,0,.4);opacity:0;transition:.5s cubic-bezier(.2,.7,.2,1);font:500 .94rem/1.5 Manrope,system-ui,sans-serif}' +
    '.pd-toast.show{opacity:1;transform:translate(-50%,0)}.pd-toast .pd-ta{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.pd-toast button{border:1.5px solid rgba(245,245,220,.4);background:transparent;color:inherit;border-radius:999px;padding:8px 16px;font:700 .82rem Sora,sans-serif;cursor:pointer}.pd-toast button.pri{background:#7cc47f;border-color:#7cc47f;color:#0e0f0d}' +
    /* hide Google bar */
    '.goog-te-banner-frame,.skiptranslate>iframe,#goog-gt-tt,.goog-tooltip{display:none!important}body{top:0!important}.goog-text-highlight{background:none!important;box-shadow:none!important}#pd-gt{display:none}font{background:none!important}' +
    /* edit mode */
    '.pd-pencil{position:fixed;right:18px;bottom:18px;z-index:99970;background:#2e7d32;color:#fff;border:0;border-radius:999px;padding:13px 20px;font:700 .86rem Sora,sans-serif;box-shadow:0 12px 34px rgba(0,0,0,.35);cursor:pointer}' +
    '.pd-bar{position:fixed;left:0;right:0;top:0;z-index:99995;background:#0e0f0d;color:#f5f5dc;display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 16px;font:600 .84rem Sora,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.4)}.pd-bar span{margin-right:auto}.pd-bar button,.pd-bar a{border:0;border-radius:999px;padding:9px 16px;font:700 .8rem Sora,sans-serif;cursor:pointer;text-decoration:none;background:#2a2d28;color:#f5f5dc}.pd-bar .pri{background:#7cc47f;color:#0e0f0d}' +
    'body.pd-editing{padding-top:56px}body.pd-editing [data-edit]{outline:2px dashed rgba(124,196,127,.9);outline-offset:4px;cursor:text;min-height:1em}body.pd-editing [data-edit]:focus{outline-style:solid;background:rgba(124,196,127,.12)}body.pd-editing [data-edit-img]{outline:3px dashed #ffb300;outline-offset:-3px;cursor:pointer}' +
    '.pd-login{position:fixed;inset:0;z-index:99996;background:rgba(8,16,9,.8);display:grid;place-items:center;padding:20px}.pd-login form{background:#fbfaef;color:#0e0f0d;border-radius:22px;padding:28px;width:min(380px,100%);display:grid;gap:12px;font-family:Manrope,sans-serif}.pd-login input{padding:13px 14px;border-radius:12px;border:1.5px solid rgba(14,15,13,.25);font:inherit}.pd-login button{padding:13px;border:0;border-radius:999px;background:#2e7d32;color:#fff;font:700 .95rem Sora,sans-serif;cursor:pointer}';
  var st = document.createElement('style'); st.id = 'pd-core-css'; st.textContent = css; document.head.appendChild(st);
  document.documentElement.classList.add('pd-js');

  /* ---------- Firebase ---------- */
  var V = 'https://www.gstatic.com/firebasejs/10.12.2/', fbp = null;
  PD.fb = function () {
    if (fbp) return fbp;
    var BVON = !!(window.BV && BV.enabled);
    fbp = Promise.all([import(V + 'firebase-app.js'), import(V + 'firebase-firestore.js'), import(V + 'firebase-auth.js')]).then(function (m) {
      var app = null;
      return (BVON && BV.firebase ? BV.firebase().then(function (x) { app = x.app; }, function () { }) : Promise.resolve()).then(function () {
        if (!app) app = m[0].getApps().length ? m[0].getApp() : m[0].initializeApp(CFG.firebase);
        return { app: app, db: m[1].getFirestore(app), f: m[1], auth: m[2].getAuth(app), a: m[2] };
      });
    }).catch(function (e) { fbp = null; throw e; });
    return fbp;
  };
  /* a signed-in session (Worker session when configured, otherwise anonymous sign-in) for visitor writes */
  PD.ensureAuth = function () {
    return PD.fb().then(function (x) {
      if (x.auth.currentUser) return x.auth.currentUser;
      if (window.BV && BV.enabled && BV.session) return BV.session().then(function () { return x.auth.currentUser; });
      return x.a.signInAnonymously(x.auth).then(function (c) { return c.user; });
    });
  };
  PD.docs = function (col, opts) {
    return PD.fb().then(function (x) {
      var q = x.f.collection(x.db, col);
      if (opts && opts.where) q = x.f.query(q, x.f.where(opts.where[0], opts.where[1], opts.where[2]));
      return x.f.getDocs(q);
    }).then(function (snap) { var a = []; snap.forEach(function (d) { var o = d.data(); o.id = d.id; a.push(o); }); return a; });
  };
  var cache = {};
  PD.once = function (key, fn) { return cache[key] || (cache[key] = fn().catch(function (e) { delete cache[key]; throw e; })); };
  PD.tsms = function (v) { return typeof v === 'number' ? v : (v && v.seconds ? v.seconds * 1000 : (v && v.toMillis ? v.toMillis() : 0)); };

  /* ---------- Cloudinary ---------- */
  PD.img = function (url, w) {
    if (!url || url.indexOf('res.cloudinary.com') < 0 || url.indexOf('/upload/') < 0 || /\/upload\/[^/]*(f_auto|w_)/.test(url)) return url;
    return url.replace('/upload/', '/upload/f_auto,q_auto' + (w ? ',w_' + w : '') + '/');
  };
  function shrink(file, max) {
    return new Promise(function (res) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return res(file);
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, max / Math.max(img.width, img.height)); if (s === 1 && file.size < 1.5e6) { URL.revokeObjectURL(u); return res(file); }
        var c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (b) { URL.revokeObjectURL(u); res(b || file); }, 'image/jpeg', .86);
      };
      img.onerror = function () { URL.revokeObjectURL(u); res(file); }; img.src = u;
    });
  }
  /* upload a photo or video to Cloudinary; resolves with the secure URL */
  PD.upload = function (file, o) {
    o = o || {}; var kind = o.resource || (/^video/.test(file.type) ? 'video' : 'image');
    return (kind === 'image' ? shrink(file, o.max || 1800) : Promise.resolve(file)).then(function (f) {
      return new Promise(function (res, rej) {
        var fd = new FormData(); fd.append('file', f); fd.append('upload_preset', CFG.preset); if (o.tag) fd.append('tags', o.tag);
        var x = new XMLHttpRequest(); x.open('POST', 'https://api.cloudinary.com/v1_1/' + CFG.cloud + '/' + kind + '/upload');
        if (o.onProgress && x.upload) x.upload.onprogress = function (e) { if (e.lengthComputable) o.onProgress(e.loaded / e.total); };
        x.onload = function () { try { var j = JSON.parse(x.responseText); if (j.secure_url) res(j.secure_url); else rej(new Error((j.error && j.error.message) || 'Upload failed')); } catch (e) { rej(new Error('Upload failed')); } };
        x.onerror = function () { rej(new Error('Network error while uploading')); }; x.send(fd);
      });
    });
  };

  /* ---------- toast ---------- */
  PD.toast = function (html, actions, ms) {
    var old = $('.pd-toast'); if (old) old.remove();
    var t = document.createElement('div'); t.className = 'pd-toast'; t.setAttribute('role', 'status'); t.innerHTML = '<div>' + html + '</div>';
    if (actions && actions.length) { var a = document.createElement('div'); a.className = 'pd-ta'; actions.forEach(function (x) { var b = document.createElement('button'); b.type = 'button'; b.textContent = x.t; if (x.pri) b.className = 'pri'; b.onclick = function () { t.classList.remove('show'); setTimeout(function () { t.remove(); }, 500); x.f && x.f(); }; a.appendChild(b); }); t.appendChild(a); }
    document.body.appendChild(t); requestAnimationFrame(function () { requestAnimationFrame(function () { t.classList.add('show'); }); });
    if (ms !== 0) setTimeout(function () { t.classList.remove('show'); setTimeout(function () { t.remove(); }, 600); }, ms || (actions && actions.length ? 14000 : 4200));
  };

  /* ---------- sliding rows ---------- */
  PD.marquee = function (el, items, opt) {
    opt = opt || {}; el.classList.add('pd-marq'); if (opt.reverse) el.classList.add('rev');
    var tr = document.createElement('div'); tr.className = 'pd-track';
    var once = items.join(''); var reps = Math.max(1, Math.ceil(6 / Math.max(items.length, 1)));
    tr.innerHTML = new Array(reps + 1).join(once) + new Array(reps + 1).join(once);
    el.textContent = ''; el.appendChild(tr);
    tr.style.setProperty('--pd-dur', Math.max(18, (opt.sec || 7) * items.length * reps) + 's');
    if (opt.gap) tr.style.setProperty('--pd-gap', opt.gap + 'px');
  };

  /* ---------- reveal + counters ---------- */
  PD.reveal = function (root) {
    var els = $$('.pd-rv:not(.pd-in)', root);
    if (!('IntersectionObserver' in window) || reduced) return els.forEach(function (e) { e.classList.add('pd-in'); });
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('pd-in'); io.unobserve(e.target); } }); }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (e, i) { e.style.transitionDelay = (i % 4) * 80 + 'ms'; io.observe(e); });
  };
  PD.counters = function (root) {
    $$('[data-count]', root).forEach(function (el) {
      if (el._c) return; el._c = 1; var to = +el.dataset.count, plus = el.dataset.plus || '';
      function run() { var t0 = null; (function f(t) { t0 = t0 || t; var p = Math.min((t - t0) / 1600, 1); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + (p === 1 ? plus : ''); if (p < 1) requestAnimationFrame(f); })(performance.now()); }
      if ('IntersectionObserver' in window) { var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { run(); o.disconnect(); } }, { threshold: .5 }); o.observe(el); } else el.textContent = to + plus;
    });
  };
  PD.flag = function (cc, w) { w = w || 40; if ({ ug: 1, rw: 1, ke: 1, tz: 1 }[cc]) return '<img translate="no" class="pd-flag" src="flags/' + cc + '.svg" width="' + Math.round(w * .75) + '" height="' + Math.round(w * .5) + '" alt="' + ({ ug: 'Uganda', rw: 'Rwanda', ke: 'Kenya', tz: 'Tanzania' })[cc] + ' flag" style="object-fit:cover;border-radius:3px;display:inline-block;vertical-align:middle;box-shadow:0 0 0 1px rgba(0,0,0,.15)">'; return '<img translate="no" class="pd-flag" src="https://flagcdn.com/w' + w + '/' + cc + '.png" srcset="https://flagcdn.com/w' + (w * 2) + '/' + cc + '.png 2x" width="' + Math.round(w * .75) + '" height="' + Math.round(w * .5625) + '" alt="" loading="lazy" style="object-fit:cover;border-radius:3px;display:inline-block;vertical-align:middle">'; };

  /* ---------- page transitions ---------- */
  var curtain;
  function initCurtain() {
    if (reduced) return;
    curtain = document.createElement('div'); curtain.className = 'pd-curtain pd-start'; curtain.setAttribute('aria-hidden', 'true');
    curtain.innerHTML = '<img src="pearl-dreams-logo.png" alt="">'; document.body.appendChild(curtain);
    requestAnimationFrame(function () { requestAnimationFrame(function () { curtain.classList.remove('pd-start'); }); });
    addEventListener('pageshow', function (e) { if (e.persisted) curtain.classList.remove('pd-cover'); });
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (document.body.classList.contains('pd-editing')) return;
      if (a.target && a.target !== '_self' || a.hasAttribute('download')) return;
      var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
      if (u.origin !== location.origin || !/\.html$|\/$/.test(u.pathname) && u.pathname !== location.pathname) return;
      if (u.pathname === location.pathname && u.search === location.search) return;
      e.preventDefault(); curtain.classList.add('pd-cover'); setTimeout(function () { location.href = u.href; }, 520);
    });
  }

  /* ---------- languages (50) via Google Website Translator ---------- */
  var LANGS = D.languages || [], gtLoaded = false;
  function cookie(n, v, d) { var h = location.hostname, base = n + '=' + v + ';path=/' + (d ? ';max-age=' + d : ';max-age=0'); document.cookie = base; document.cookie = base + ';domain=' + h; var p = h.split('.'); if (p.length > 2) document.cookie = base + ';domain=.' + p.slice(-2).join('.'); }
  function loadGT() {
    if (gtLoaded) return; gtLoaded = true;
    var c = document.createElement('div'); c.id = 'pd-gt'; document.body.appendChild(c);
    window.pdGT = function () { new google.translate.TranslateElement({ pageLanguage: 'en', includedLanguages: LANGS.map(function (l) { return l.code; }).join(','), autoDisplay: false }, 'pd-gt'); };
    var s = document.createElement('script'); s.src = 'https://translate.google.com/translate_a/element.js?cb=pdGT'; s.async = true; document.head.appendChild(s);
  }
  function langInfo(c) { for (var i = 0; i < LANGS.length; i++) if (LANGS[i].code === c) return LANGS[i]; return LANGS[0] || { code: 'en', flag: 'gb', native: 'English' }; }
  var RTL = ['ar', 'he', 'fa', 'ur'];
  PD.lang = function () { return lsGet('lang') || 'en'; };
  PD.setLang = function (code) {
    lsSet('lang', code); var was = (document.cookie.match(/googtrans=\/en\/([\w-]+)/) || [])[1] || 'en';
    if (code === 'en') { cookie('googtrans', '', 0); document.documentElement.dir = 'ltr'; if (was !== 'en') return location.reload(); }
    else {
      cookie('googtrans', '/en/' + code, 31536000); document.documentElement.dir = RTL.indexOf(code) > -1 ? 'rtl' : 'ltr';
      var combo = $('.goog-te-combo'); if (combo) { combo.value = code; combo.dispatchEvent(new Event('change')); } else if (was !== code) return location.reload(); else loadGT();
    }
    paintLangBtns();
  };
  function paintLangBtns() { var l = langInfo(PD.lang()); $$('.pd-langbtn').forEach(function (b) { b.innerHTML = '<img translate="no" src="https://flagcdn.com/w40/' + l.flag + '.png" alt=""><span translate="no">' + PD.esc(l.native) + '</span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'; }); }
  var lp;
  function openLang() {
    if (!lp) {
      lp = document.createElement('div'); lp.className = 'pd-lp'; lp.translate = false;
      lp.innerHTML = '<div class="pd-lpc" role="dialog" aria-modal="true" aria-label="Choose language"><div class="pd-lph"><h3>Choose your language</h3><input type="search" placeholder="Search 50 languages" aria-label="Search languages"><button type="button" aria-label="Close">&times;</button></div><div class="pd-lpg"></div></div>';
      document.body.appendChild(lp);
      var g = $('.pd-lpg', lp), inp = $('input', lp);
      function paint(q) { g.innerHTML = LANGS.filter(function (l) { return !q || (l.name + ' ' + l.native).toLowerCase().indexOf(q) > -1; }).map(function (l) { return '<button type="button" data-c="' + l.code + '" class="' + (l.code === PD.lang() ? 'on' : '') + '">' + '<img src="https://flagcdn.com/w40/' + l.flag + '.png" alt=""><span><b>' + PD.esc(l.native) + '</b><small>' + PD.esc(l.name) + '</small></span></button>'; }).join(''); }
      paint(''); inp.oninput = function () { paint(inp.value.trim().toLowerCase()); };
      g.onclick = function (e) { var b = e.target.closest('button[data-c]'); if (!b) return; lp.classList.remove('open'); PD.setLang(b.dataset.c); };
      $('.pd-lph button', lp).onclick = function () { lp.classList.remove('open'); };
      lp.onclick = function (e) { if (e.target === lp) lp.classList.remove('open'); };
      addEventListener('keydown', function (e) { if (e.key === 'Escape') lp.classList.remove('open'); });
    }
    lp.classList.add('open'); var i = $('input', lp); i.value = ''; i.oninput(); setTimeout(function () { i.focus(); }, 60);
  }
  function initLang() {
    $$('[data-pd-lang]').forEach(function (h) { var b = document.createElement('button'); b.type = 'button'; b.className = 'pd-langbtn'; b.setAttribute('aria-label', 'Change language'); b.onclick = openLang; h.appendChild(b); });
    paintLangBtns(); var c = PD.lang();
    if (c !== 'en') { document.documentElement.dir = RTL.indexOf(c) > -1 ? 'rtl' : 'ltr'; if (!/googtrans=\/en\/[\w-]+/.test(document.cookie)) cookie('googtrans', '/en/' + c, 31536000); loadGT(); }
    $$('.brand,.pd-brand,[data-no-translate]').forEach(function (e) { e.setAttribute('translate', 'no'); });
  }

  /* ---------- visitor memory ---------- */
  var prof = lsGet('profile') || { visits: 0, first: Date.now(), pages: [], dests: [], contact: {} };
  PD.profile = prof; function save() { lsSet('profile', prof); }
  PD.remember = function (k, v) { prof[k] = v; save(); };
  PD.recentDests = function () { return (prof.dests || []).slice(); };
  PD.noteDest = function (slug) { prof.dests = [slug].concat((prof.dests || []).filter(function (s) { return s !== slug; })).slice(0, 8); save(); };
  PD.forget = function () { try { Object.keys(localStorage).filter(function (k) { return k.indexOf('pd_') === 0; }).forEach(function (k) { localStorage.removeItem(k); }); sessionStorage.clear(); } catch (e) { } cookie('googtrans', '', 0); PD.toast('Your saved preferences and history on this device have been cleared.'); setTimeout(function () { location.reload(); }, 900); };
  var CF = { name: /name/i, email: /mail/i, phone: /tel|phone|whats/i, country: /country/i };
  function fieldKind(el) {
    if (el.type === 'password' || el.type === 'hidden' || el.type === 'file' || el.type === 'checkbox' || el.type === 'radio' || el.name === 'website' || el.dataset.noMemory != null) return null;
    var s = (el.autocomplete || '') + ' ' + (el.name || '') + ' ' + (el.id || '') + ' ' + (el.type || '');
    if (/review|message|notes|comment|text/i.test(el.id + el.name) && el.tagName === 'TEXTAREA') return null;
    if (/country/i.test(s)) return 'country'; if (/e-?mail/i.test(s)) return 'email'; if (/tel|phone|whats/i.test(s)) return 'phone'; if (/(^|[^a-z])name/i.test(s) && !/company|user/i.test(s)) return 'name'; return null;
  }
  function initMemory() {
    var first = !sessionStorage.getItem('pd_sess'); var last = prof.pages && prof.pages[0];
    if (first) { prof.visits = (prof.visits || 0) + 1; prof.lastVisit = prof.thisVisit || Date.now(); prof.thisVisit = Date.now(); sessionStorage.setItem('pd_sess', '1'); }
    var here = location.pathname.split('/').pop() || 'index.html', title = (document.title || '').split('|')[0].trim();
    if (!/admin|payment-result/i.test(here)) { prof.pages = [{ p: here + location.search + location.hash, t: title, ts: Date.now() }].concat((prof.pages || []).filter(function (x) { return x.p.split(/[?#]/)[0] !== here; })).slice(0, 12); }
    prof.lang = PD.lang(); save();
    $$('input,select,textarea').forEach(function (el) {
      var k = fieldKind(el); if (!k) return;
      if (!el.value && prof.contact && prof.contact[k]) el.value = prof.contact[k];
      el.addEventListener('change', function () { var v = (el.value || '').trim(); if (!v) return; prof.contact = prof.contact || {}; prof.contact[k] = v; if (k === 'name') prof.name = v.split(' ')[0]; save(); });
    });
    $$('[data-pd-forget]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); PD.forget(); }); });
    /* greetings: language suggestion (first visit) or welcome back */
    if (first) setTimeout(function () {
      var asked = lsGet('langAsked'), nav = (navigator.language || 'en'), full = nav.replace('_', '-'), base = nav.split('-')[0];
      var match = LANGS.filter(function (l) { return l.code.toLowerCase() === full.toLowerCase(); })[0] || LANGS.filter(function (l) { return l.code === base; })[0];
      if (!asked && PD.lang() === 'en' && match && match.code !== 'en') { lsSet('langAsked', 1); PD.toast('<span translate="no">' + PD.flag(match.flag, 24) + '</span> View this site in <b translate="no">' + PD.esc(match.native) + '</b>?', [{ t: 'Yes, translate', pri: 1, f: function () { PD.setLang(match.code); } }, { t: 'Keep English' }]); }
      else if (prof.visits > 1 && last && /^(index\.html)?$/.test(here) && last.p.split(/[?#]/)[0] !== 'index.html') {
        var nm = prof.name ? ', ' + PD.esc(prof.name) : '';
        PD.toast('Welcome back' + nm + '! Last time you were looking at <b>' + PD.esc(last.t || last.p) + '</b>.', [{ t: 'Continue there', pri: 1, f: function () { location.href = last.p; } }, { t: 'Stay here' }, { t: 'Forget me', f: PD.forget }]);
      }
    }, 1600);
  }

  /* ---------- editable site text / images ---------- */
  var sanitize = function (h) {
    var t = document.createElement('template'); t.innerHTML = h;
    (function walk(n) { [].slice.call(n.childNodes).forEach(function (c) { if (c.nodeType === 1) { var tag = c.tagName.toLowerCase(); if (['b', 'strong', 'i', 'em', 'br', 'span', 'a', 'u'].indexOf(tag) < 0) { c.replaceWith(document.createTextNode(c.textContent)); return; } [].slice.call(c.attributes).forEach(function (a) { if (!(tag === 'a' && a.name === 'href' && !/^\s*javascript:/i.test(a.value))) c.removeAttribute(a.name); }); walk(c); } }); })(t.content);
    return t.innerHTML;
  };
  PD.siteText = function () { return PD.once('text', function () { return PD.fb().then(function (x) { return x.f.getDoc(x.f.doc(x.db, 'siteContent', 'text')); }).then(function (s) { return s.exists() ? s.data() : {}; }); }); };
  PD.settings = function () { return PD.once('settings', function () { return PD.fb().then(function (x) { return x.f.getDoc(x.f.doc(x.db, 'siteContent', 'settings')); }).then(function (s) { return s.exists() ? s.data() : {}; }); }); };
  function applyText() {
    if (!$('[data-edit],[data-edit-img]')) return Promise.resolve();
    return PD.siteText().then(function (t) {
      $$('[data-edit]').forEach(function (el) { var v = t[el.dataset.edit]; if (typeof v === 'string' && v) el.innerHTML = sanitize(v); });
      $$('[data-edit-img]').forEach(function (el) { var v = t[el.dataset.editImg]; if (typeof v === 'string' && /^https?:/.test(v)) { if (el.tagName === 'IMG') el.src = PD.img(v, 1600); else el.style.backgroundImage = 'url("' + PD.img(v, 1600) + '")'; } });
    }).catch(function () { });
  }
  function isAdmin(u) { return u && u.email && CFG.admins.indexOf(u.email.toLowerCase()) > -1; }
  function initAdminBar() {
    var want = /[?&]edit=1/.test(location.search) || lsGet('admin');
    if (!want) return;
    PD.fb().then(function (x) {
      x.a.onAuthStateChanged(x.auth, function (u) {
        if (isAdmin(u)) { lsSet('admin', 1); if (/[?&]edit=1/.test(location.search)) startEdit(x); else showPencil(); }
        else if (/[?&]edit=1/.test(location.search)) showLogin(x);
      });
    });
  }
  function showPencil() {
    if ($('.pd-pencil') || !$('[data-edit],[data-edit-img]')) return;
    var b = document.createElement('button'); b.className = 'pd-pencil'; b.textContent = '\u270E Edit this page'; b.onclick = function () { location.href = location.pathname + '?edit=1' + location.hash; }; document.body.appendChild(b);
  }
  function showLogin(x) {
    if ($('.pd-login')) return;
    var w = document.createElement('div'); w.className = 'pd-login'; w.innerHTML = '<form><h3 style="font:800 1.2rem Sora,sans-serif">Admin sign-in</h3><input type="email" placeholder="Admin email" required autocomplete="username"><input type="password" placeholder="Password" required autocomplete="current-password"><button>Sign in &amp; edit</button><small class="e" style="color:#b3261e"></small></form>';
    document.body.appendChild(w);
    w.firstChild.onsubmit = function (e) { e.preventDefault(); var i = $$('input', w); x.a.signInWithEmailAndPassword(x.auth, i[0].value.trim(), i[1].value).then(function () { w.remove(); }, function (er) { $('.e', w).textContent = er.message; }); };
  }
  function startEdit(x) {
    if (document.body.classList.contains('pd-editing')) return; document.body.classList.add('pd-editing');
    var dirty = {}, bar = document.createElement('div'); bar.className = 'pd-bar';
    bar.innerHTML = '<span>Editing mode: click any dashed text to type, click a dashed photo to replace it.</span><button class="pri" data-s>Save changes</button><a href="admin-site.html">Website Studio</a><button data-x>Exit</button>'; document.body.appendChild(bar);
    $$('[data-edit]').forEach(function (el) {
      el.contentEditable = 'true'; el.spellcheck = true;
      el.addEventListener('input', function () { dirty[el.dataset.edit] = sanitize(el.innerHTML); });
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' && el.dataset.multi == null) e.preventDefault(); });
      el.addEventListener('paste', function (e) { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text')); });
    });
    $$('[data-edit-img]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation(); var f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*';
        f.onchange = function () { if (!f.files[0]) return; PD.toast('Uploading photo to Cloudinary\u2026', null, 0); PD.upload(f.files[0], { max: 2200 }).then(function (u) { dirty[el.dataset.editImg] = u; if (el.tagName === 'IMG') el.src = u; else el.style.backgroundImage = 'url("' + u + '")'; PD.toast('Photo ready. Press Save changes.'); }, function (er) { PD.toast('Upload failed: ' + PD.esc(er.message)); }); };
        f.click();
      }, true);
    });
    document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href]'); if (a && document.body.classList.contains('pd-editing') && !a.closest('.pd-bar')) e.preventDefault(); }, true);
    $('[data-x]', bar).onclick = function () { location.href = location.pathname + location.hash; };
    $('[data-s]', bar).onclick = function () {
      if (!Object.keys(dirty).length) return PD.toast('Nothing changed yet.');
      var payload = JSON.parse(JSON.stringify(dirty)); payload._updated = Date.now();
      x.f.setDoc(x.f.doc(x.db, 'siteContent', 'text'), payload, { merge: true }).then(function () { dirty = {}; PD.toast('Saved. Visitors see this immediately.'); }, function (er) { PD.toast('Could not save: ' + PD.esc(er.message) + '. Check the Firestore rules in README-CHANGES.md.'); });
    };
  }

  /* ---------- content loaders ---------- */
  PD.destinations = function () {
    return PD.once('dests', function () {
      var base = (D.destinations || []).map(function (d, i) { var o = Object.assign({}, d); o.img = ''; o.fallback = (D.destPhotos || {})[d.slug] || 'scenes/savannah.svg'; return o; });
      return PD.docs('destinations').then(function (rows) {
        var by = {}; base.forEach(function (d) { by[d.slug] = d; });
        rows.forEach(function (r) { var slug = r.slug || r.id; if (r.deleted) { delete by[slug]; return; } var cur = by[slug] || { slug: slug, cc: r.cc || 'ug', fallback: (D.destPhotos || {})[slug] || 'scenes/savannah.svg', highlights: [], activities: [], animals: [] }; ['name', 'tag', 'summary', 'about', 'best', 'days', 'cc', 'country', 'img', 'order'].forEach(function (k) { if (r[k] !== undefined && r[k] !== '') cur[k] = r[k]; }); if (Array.isArray(r.highlights) && r.highlights.length) cur.highlights = r.highlights; if (Array.isArray(r.activities) && r.activities.length) cur.activities = r.activities; if (Array.isArray(r.animals) && r.animals.length) cur.animals = r.animals; if (r.wild) cur.wild = r.wild; if (!cur.country) cur.country = ({ ug: 'Uganda', rw: 'Rwanda', ke: 'Kenya', tz: 'Tanzania' })[cur.cc] || ''; cur.slug = slug; by[slug] = cur; });
        return Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return (a.order || 999) - (b.order || 999); });
      }, function () { return base; });
    });
  };
  PD.media = function () {
    return PD.once('media', function () {
      var photos = [], videos = [], seen = {};
      function add(arr, src, title, link) { if (!src) return; if (window.PD_LOGO) src = PD_LOGO.brand(src); var key = src.split('?')[0].split('/').pop().replace(/\.\w+$/, ''); if (seen[key]) return; seen[key] = 1; arr.push({ src: src, title: title || '', link: link }); }
      var jobs = ['gallery', 'photos'].map(function (c) { return PD.docs(c).then(function (rows) { rows.sort(function (a, b) { return PD.tsms(b.createdAt) - PD.tsms(a.createdAt); }).forEach(function (r) { if (!r.hidden) add(photos, r.imageUrl || r.url || r.photoUrl || r.src, r.title, c === 'gallery' ? 'photos.html' : 'photos.html'); }); }, function () { }); });
      jobs.push(PD.docs('videos').then(function (rows) { rows.sort(function (a, b) { return PD.tsms(b.createdAt) - PD.tsms(a.createdAt); }).forEach(function (r) { if (!r.hidden) add(videos, r.videoUrl || r.url, r.title, 'gallery.html'); }); }, function () { }));
      jobs.push(fetch('https://res.cloudinary.com/' + CFG.cloud + '/image/list/' + CFG.photoTag + '.json').then(function (r) { return r.ok ? r.json() : { resources: [] }; }).then(function (j) { (j.resources || []).forEach(function (r) { add(photos, 'https://res.cloudinary.com/' + CFG.cloud + '/image/upload/v' + r.version + '/' + r.public_id + '.' + r.format, '', 'photos.html'); }); }).catch(function () { }));
      return Promise.all(jobs).then(function () { return { photos: photos, videos: videos }; });
    });
  };
  PD.testimonials = function () {
    return PD.once('testi', function () {
      var out = [];
      var a = PD.docs('testimonials', { where: ['status', '==', 'approved'] }).then(function (rows) { rows.forEach(function (r) { var media = r.photo || '', video = r.mediaType === 'video' || media.indexOf('/video/upload/') !== -1; if (r.text || media) out.push({ id: r.id, name: r.name || 'Guest', country: r.country || '', trip: r.trip || '', rating: Math.max(1, Math.min(5, parseInt(r.rating, 10) || 5)), text: r.text || (video ? 'Video testimonial' : 'Photo testimonial'), photo: video ? '' : media, mediaType: video ? 'video' : (media ? 'image' : ''), ts: PD.tsms(r.createdAt), featured: !!r.featured }); }); }, function () { });
      var b = PD.docs('reviews').then(function (rows) { rows.forEach(function (r) { var t = String(r.comment || r.text || '').trim(); if (t && r.name && !r.hidden) out.push({ id: 'r' + r.id, name: r.name, country: '', trip: '', rating: Math.max(1, Math.min(5, parseInt(r.rating, 10) || 5)), text: t, photo: '', ts: PD.tsms(r.createdAt) }); }); }, function () { });
      return Promise.all([a, b]).then(function () { return out.sort(function (x, y) { return (y.featured ? 1 : 0) - (x.featured ? 1 : 0) || y.ts - x.ts; }); });
    });
  };
  PD.initials = function (n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(function (s) { return s[0]; }).join('').toUpperCase(); };
  PD.stars = function (n) { return '\u2605'.repeat(n) + '\u2606'.repeat(5 - n); };

  /* ---------- boot ---------- */
  function boot() {
    initCurtain(); initLang(); initMemory(); PD.reveal(); PD.counters();
    applyText().then(function () { PD.reveal(); }); initAdminBar();
    var y = $('#yr'); if (y) y.textContent = new Date().getFullYear();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
