/* pd-media.js - Pearl Dreams Safaris (v2)
 * Makes every photo and video format upload and play on every browser/phone.
 *
 * Add this ONE line just before </body> on every page that shows or uploads media
 * (admin console, gallery page, home page, etc.), after the other scripts:
 *     <script src="pd-media.js"></script>
 *
 * What it does
 *  1. PLAYING: any Cloudinary video is delivered as H.264 + AAC MP4 (fixes "sound only, no picture"
 *     caused by iPhone HEVC/H.265 .mov/.mp4 files). If that ever fails it falls back to the original file.
 *  2. PHOTOS: HEIC/HEIF/TIFF/BMP/AVIF/etc. are delivered as JPG so every browser can show them.
 *  3. UPLOADING: file pickers accept every photo/video extension. Small files go to Cloudinary's "auto"
 *     endpoint. Big files are sent in pieces to the endpoint that matches the file (video or image).
 *  4. Works for content added later (lists, lightboxes, modals) and for pages whose code we don't edit.
 *
 * Settings (all optional, put BEFORE this script tag):
 *   <script>
 *     window.PD_MAX_IMAGE_MB = 10;    // your Cloudinary plan's photo limit (Free 10, Plus 20, Advanced 40). 0 = don't check
 *     window.PD_MAX_VIDEO_MB = 100;   // your plan's video limit (Free 100, Plus 2000, Advanced 4000). 0 = don't check
 *     window.PD_MEDIA_SKIP_UPLOADS = true;  // use on a page that already does its own chunked uploads (upload-media.html)
 *   </script>
 */
(function () {
  "use strict";

  var MAX_IMG_MB = Number(window.PD_MAX_IMAGE_MB) || 0;
  var MAX_VID_MB = Number(window.PD_MAX_VIDEO_MB) || 0;
  var SKIP_UPLOADS = window.PD_MEDIA_SKIP_UPLOADS === true || document.documentElement.hasAttribute("data-pd-own-uploader");

  var CLD = /^https?:\/\/res\.cloudinary\.com\/[^\/]+\/(image|video|raw)\/upload\//i;
  var WEB_IMG = /^(jpe?g|png|gif|webp|svg)$/i;
  var IMG_EXT = /^(jpe?g|png|gif|webp|svg|heic|heif|avif|tiff?|bmp|jfif|ico|jp2|j2k|dng|cr2|nef|arw|psd)$/i;
  var VID_EXT = /^(mp4|mov|m4v|mkv|avi|wmv|flv|3gp|3g2|mts|m2ts|webm|mpe?g|ogv|hevc|qt)$/i;

  var IMG_ACCEPT = "image/*,.jpg,.jpeg,.jfif,.png,.gif,.webp,.svg,.heic,.heif,.avif,.tif,.tiff,.bmp,.ico";
  var VID_ACCEPT = "video/*,.mp4,.mov,.qt,.m4v,.mkv,.avi,.wmv,.flv,.3gp,.3g2,.mts,.m2ts,.webm,.mpg,.mpeg,.ogv,.hevc";

  function split(u) {
    var q = u.search(/[?#]/);
    return q < 0 ? [u, ""] : [u.slice(0, q), u.slice(q)];
  }
  function extOf(b) {
    var m = String(b || "").match(/\.([a-z0-9]+)$/i);
    return m ? m[1] : "";
  }

  /* ---------- URL fixers ---------- */
  function fixImageUrl(u) {
    var m = CLD.exec(u || "");
    if (!m || m[1].toLowerCase() !== "image") return u;
    var p = split(u), b = p[0], e = extOf(b);
    if (e && IMG_EXT.test(e) && !WEB_IMG.test(e)) {
      b = b.replace(/\.[a-z0-9]+$/i, ".jpg");            // HEIC, TIFF, BMP, AVIF... -> JPG
    } else if (!e && !/[\/,]f_[a-z]+/i.test(b)) {
      b = b.replace("/upload/", "/upload/f_auto/");     // no extension: let Cloudinary pick a safe format
    }
    return b + p[1];
  }

  function fixVideoUrl(u) {
    if (!u || !CLD.test(u)) return u;
    var p = split(u), b = p[0];
    if (/vc_h264/i.test(b)) return u;                   // already converted
    b = b.replace("/image/upload/", "/video/upload/");
    if (!/\/video\/upload\//i.test(b)) return u;
    b = b.replace("/upload/", "/upload/f_mp4,vc_h264,ac_aac,q_auto/");
    b = b.replace(/\.[a-z0-9]{2,5}$/i, "") + ".mp4";
    return b + p[1];
  }

  /* ---------- element fixers ---------- */
  function onMediaError() {
    var o = this.dataset.pdOrig;
    if (o && this.dataset.pdSrc !== o) {                // fall back to the original file once
      this.dataset.pdSrc = o;
      this.setAttribute("src", o);
      if (this.tagName === "VIDEO") { try { this.load(); } catch (e) {} }
    }
  }

  function fixEl(el) {
    var tag = el.tagName, s, n;
    if (tag === "IMG") {
      s = el.getAttribute("src");
      if (!s || el.dataset.pdSrc === s) return;
      n = fixImageUrl(s);
      el.dataset.pdSrc = n;
      if (n !== s) {
        el.dataset.pdOrig = s;
        el.addEventListener("error", onMediaError, { once: true });
        el.setAttribute("src", n);
      }
    } else if (tag === "VIDEO") {
      el.setAttribute("playsinline", "");
      s = el.getAttribute("src");
      if (!s || el.dataset.pdSrc === s) return;
      n = fixVideoUrl(s);
      el.dataset.pdSrc = n;
      if (n !== s) {
        el.dataset.pdOrig = s;
        el.addEventListener("error", onMediaError, { once: true });
        el.setAttribute("src", n);
      }
    } else if (tag === "SOURCE" && el.parentNode && el.parentNode.tagName === "VIDEO") {
      s = el.getAttribute("src");
      if (!s || el.dataset.pdSrc === s) return;
      n = fixVideoUrl(s);
      el.dataset.pdSrc = n;
      if (n !== s) {
        el.dataset.pdOrig = s;
        el.setAttribute("src", n);
        el.removeAttribute("type");
        try { el.parentNode.load(); } catch (e) {}
      }
    } else if (tag === "INPUT" && el.type === "file" && !el.dataset.pdAcc) {
      var a = (el.getAttribute("accept") || "").toLowerCase(), add = [];
      if (/image/.test(a)) add.push(IMG_ACCEPT);
      if (/video/.test(a)) add.push(VID_ACCEPT);
      if (add.length) {
        el.setAttribute("accept", (a ? a + "," : "") + add.join(","));
        el.dataset.pdAcc = "1";
      }
    }
  }

  function scan(root) {
    if (!root || root.nodeType !== 1) return;
    fixEl(root);
    var list = root.querySelectorAll ? root.querySelectorAll("img,video,source,input[type=file]") : [];
    for (var i = 0; i < list.length; i++) fixEl(list[i]);
  }

  function start() {
    scan(document.documentElement);
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === "attributes") fixEl(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) scan(m.addedNodes[j]);
      }
    }).observe(document.documentElement, {
      subtree: true, childList: true, attributes: true, attributeFilter: ["src"]
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();

  /* ---------- uploads ---------- */
  var UP = /api\.cloudinary\.com\/v1_1\/[^\/]+\/(image|video)\/upload/i;

  function kindOf(file) {
    var e = extOf(file && file.name), t = (file && file.type) || "";
    if (t.indexOf("video/") === 0 || VID_EXT.test(e)) return "video";
    if (t.indexOf("image/") === 0 || IMG_EXT.test(e)) return "image";
    return "auto";
  }

  function tagBody(body) {
    try {
      if (!(body instanceof FormData)) return;
      var t = body.get("tags");
      if (t !== "pearl_photos" && t !== "pearl_videos") return;   // leave receipts/signatures alone
      var f = body.get("file");
      if (!f || !f.name) return;
      var e = extOf(f.name);
      if (VID_EXT.test(e)) body.set("tags", "pearl_videos");
      else if (IMG_EXT.test(e)) body.set("tags", "pearl_photos");
    } catch (err) {}
  }

  var xo = XMLHttpRequest.prototype.open, xs = XMLHttpRequest.prototype.send;

  var CHUNK = 6 * 1024 * 1024;   // Cloudinary needs 5 MB minimum per piece (the last one may be smaller)
  var BIG = 8 * 1024 * 1024;     // files larger than this are sent in pieces

  function def(x, name, val) {
    try { Object.defineProperty(x, name, { value: val, configurable: true }); } catch (e) {}
  }
  function fire(target, type, init) {
    try { target.dispatchEvent(new ProgressEvent(type, init || {})); } catch (e) {}
  }
  // Finish a request ourselves. dispatchEvent reaches onload=... handlers AND addEventListener listeners.
  function finish(xhr, status, text) {
    def(xhr, "readyState", 4); def(xhr, "status", status);
    def(xhr, "responseText", text); def(xhr, "response", text);
    fire(xhr, "readystatechange");
    fire(xhr, "load");
    fire(xhr, "loadend");
  }
  function fail(xhr) {
    def(xhr, "readyState", 4); def(xhr, "status", 0);
    fire(xhr, "readystatechange");
    fire(xhr, "error");
    fire(xhr, "loadend");
  }
  function reject(xhr, message) {
    var body = JSON.stringify({ error: { message: message } });
    setTimeout(function () { finish(xhr, 400, body); }, 0);
  }

  function limitMessage(file) {
    var k = kindOf(file), mb = file.size / 1048576;
    if (k === "video" && MAX_VID_MB && mb > MAX_VID_MB)
      return "This video is " + Math.round(mb) + " MB. Your Cloudinary plan allows " + MAX_VID_MB + " MB per video. Upgrade the plan or compress the video first.";
    if (k === "image" && MAX_IMG_MB && mb > MAX_IMG_MB)
      return "This photo is " + mb.toFixed(1) + " MB. Your Cloudinary plan allows " + MAX_IMG_MB + " MB per photo. Resize it or upgrade the plan.";
    return "";
  }

  // Big files go to the endpoint that matches the file, not "auto"
  function typedUrl(url, file) {
    var k = kindOf(file);
    return k === "auto" ? url : url.replace(/\/(auto|image|video)\/upload/i, "/" + k + "/upload");
  }

  function chunked(xhr, fd, file) {
    var url = typedUrl(xhr._pdUrl, file), size = file.size, start = 0, aborted = false;
    var uid = Date.now().toString(36) + Math.random().toString(36).slice(2);
    xhr.abort = function () { aborted = true; };

    function next(attempt) {
      if (aborted) return;
      var end = Math.min(start + CHUNK, size), f = new FormData();
      fd.forEach(function (v, k) { if (k !== "file") f.append(k, v); });
      f.append("file", file.slice(start, end), file.name || "upload");

      var x = new XMLHttpRequest();
      xo.call(x, "POST", url, true);
      x.setRequestHeader("X-Unique-Upload-Id", uid);
      x.setRequestHeader("Content-Range", "bytes " + start + "-" + (end - 1) + "/" + size);
      x.timeout = 300000;
      x.upload.onprogress = function (e) {
        if (e.lengthComputable) fire(xhr.upload, "progress", { lengthComputable: true, loaded: start + e.loaded, total: size });
      };
      function retry() {
        if (aborted) return;
        if (attempt < 4) setTimeout(function () { next(attempt + 1); }, 1500 * attempt);
        else fail(xhr);
      }
      x.onerror = retry;
      x.ontimeout = retry;
      x.onload = function () {
        if (x.status >= 200 && x.status < 300) {
          if (end >= size) return finish(xhr, x.status, x.responseText);   // last piece: full answer
          start = end; next(1);
        } else if (x.status >= 500) retry();
        else finish(xhr, x.status, x.responseText);                         // real Cloudinary error message
      };
      xs.call(x, f);
    }
    next(1);
  }

  if (!SKIP_UPLOADS) {
    XMLHttpRequest.prototype.open = function (method, url) {
      var a = arguments;
      if (typeof url === "string" && UP.test(url)) {
        a[1] = url.replace(/\/(image|video)\/upload/i, "/auto/upload");
        this._pdCld = true;
        this._pdUrl = a[1];
      }
      return xo.apply(this, a);
    };
    XMLHttpRequest.prototype.send = function (body) {
      if (this._pdCld) {
        tagBody(body);
        try {
          var f = body instanceof FormData ? body.get("file") : null;
          if (f && f.size) {
            var msg = limitMessage(f);
            if (msg) return reject(this, msg);
            if (f.size > BIG) return chunked(this, body, f);
          }
        } catch (e) {}
        try { if (!this.timeout || this.timeout < 900000) this.timeout = 900000; } catch (e) {}
      }
      return xs.call(this, body);
    };

    if (window.fetch) {
      var of = window.fetch;
      window.fetch = function (url, opts) {
        if (typeof url === "string" && UP.test(url)) {
          url = url.replace(/\/(image|video)\/upload/i, "/auto/upload");
          if (opts) tagBody(opts.body);
        }
        return of.call(this, url, opts);
      };
    }
  }

  window.pdMedia = { version: 2, image: fixImageUrl, video: fixVideoUrl };
})();
