/* Pearl Dreams Safaris: every photo and video uploaded from the website carries the logo.
   Load on any page that uploads or lists media, BEFORE or AFTER the page scripts.
   If the logo cannot be added, the upload is refused so nothing unmarked gets saved.
   Not marked: signatures, payment receipts, documents and PDFs. */
(function () {
  if (window.PD_LOGO) return;
  var LOGO_ID = 'wwi8eysywfvphx6hwgub';            // logo stored in Cloudinary account jhxsn43g
  var MARK = 'l_' + LOGO_ID + '/c_scale,fl_relative,w_0.18/fl_layer_apply,g_south_east,x_20,y_20/';
  var MAX_VIDEO = 40 * 1024 * 1024;                // larger videos cannot be marked on the fly
  var SKIP = /receipt|signature|document|docs/i;
  var realFetch = window.fetch.bind(window);

  function brandUrl(url) {
    if (!/res\.cloudinary\.com\/[^/]+\/(image|video)\/upload\//.test(url) || url.indexOf('/l_') > -1) return url;
    return url.replace('/upload/', '/upload/' + MARK);
  }
  function isUpload(url, body) {
    return /api\.cloudinary\.com\/.+\/upload$/.test(String(url)) && body instanceof FormData &&
      !SKIP.test(String(body.get('tags') || ''));
  }
  function tooBig(body) {
    var f = body.get('file');
    return f && /^video/.test(f.type) && f.size > MAX_VIDEO ?
      'This video is over 40 MB, so the logo cannot be added. Please shorten or compress it.' : '';
  }
  // Cloudinary builds the marked copy on first request (videos answer 423 until ready).
  function ready(url, triesLeft) {
    return realFetch(url, { method: 'HEAD' }).then(function (r) {
      if (r.ok) return url;
      if (r.status === 423 && triesLeft > 0)
        return new Promise(function (done) { setTimeout(done, 3000); }).then(function () { return ready(url, triesLeft - 1); });
      throw new Error('The logo could not be added (error ' + r.status + '). Nothing was saved.');
    });
  }
  function mark(text) {
    var d = JSON.parse(text);
    if (!d.secure_url || d.format === 'pdf' || (d.resource_type !== 'image' && d.resource_type !== 'video')) return Promise.resolve(text);
    return ready(brandUrl(d.secure_url), 60).then(function (u) { d.secure_url = u; return JSON.stringify(d); });
  }
  function errorBody(msg) { return JSON.stringify({ error: { message: msg } }); }

  window.fetch = function (url, opts) {
    var body = opts && opts.body;
    if (!isUpload(url, body)) return realFetch(url, opts);
    var big = tooBig(body);
    if (big) return Promise.resolve(new Response(errorBody(big), { status: 413 }));
    return realFetch(url, opts).then(function (res) {
      if (!res.ok) return res;
      return res.clone().text().then(mark).then(
        function (t) { return new Response(t, { status: res.status }); },
        function (e) { return new Response(errorBody(e.message), { status: 422 }); });
    });
  };

  var open = XMLHttpRequest.prototype.open, send = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (m, url) { this._pdUrl = url; return open.apply(this, arguments); };
  XMLHttpRequest.prototype.send = function (body) {
    var x = this, done = x.onload;
    if (!done || !isUpload(x._pdUrl, body)) return send.apply(x, arguments);
    function answer(text, status) {
      Object.defineProperty(x, 'responseText', { configurable: true, value: text });
      if (status) Object.defineProperty(x, 'status', { configurable: true, value: status });
      done.call(x);
    }
    var big = tooBig(body);
    if (big) return void setTimeout(function () { answer(errorBody(big), 413); });
    x.onload = function () {
      if (x.status >= 300) return done.call(x);
      mark(x.responseText).then(function (t) { answer(t); }, function (e) { answer(errorBody(e.message), 422); });
    };
    return send.apply(x, arguments);
  };

  window.PD_LOGO = { brand: brandUrl };
})();
