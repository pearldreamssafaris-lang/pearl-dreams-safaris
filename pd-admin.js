/* Admin console add-on: logo on every photo the admin uploads. */
(function () {
  const LOGO_ID = "wwi8eysywfvphx6hwgub";   // logo already in your Cloudinary account
  const realFetch = window.fetch.bind(window);

  async function getLogo() { return LOGO_ID; }

  // Only gallery photos and videos; never signatures or receipts
  const wanted = body => body instanceof FormData && [PHOTO_TAG, VIDEO_TAG].includes(body.get("tags"));
  const brand = (text, id) => {
    const data = JSON.parse(text);
    // Photos only: Cloudinary cannot add a logo to large videos instantly (error 423),
    // so a video link with the logo built in would stop playing.
    if (data.secure_url && data.resource_type === "image" && data.format !== "pdf") {
      data.secure_url = data.secure_url.replace("/upload/",
        `/upload/l_${id.replace(/\//g, ":")}/c_scale,fl_relative,w_0.18/fl_layer_apply,g_south_east,x_20,y_20/`);
    }
    return JSON.stringify(data);
  };
  const warn = e => { console.error(e); toast("Logo not added: " + e.message); };

  window.fetch = async function (url, opts) {
    const res = await realFetch(url, opts);
    if (!res.ok || !String(url).includes("api.cloudinary.com") || !wanted(opts && opts.body)) return res;
    try { return new Response(brand(await res.clone().text(), await getLogo()), { status: res.status }); }
    catch (e) { warn(e); return res; }
  };

  const realSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function (body) {
    const done = this.onload;
    if (done && wanted(body)) {
      this.onload = async () => {
        if (this.status < 300) {
          try {
            const text = brand(this.responseText, await getLogo());
            Object.defineProperty(this, "responseText", { value: text });
          } catch (e) { warn(e); }
        }
        done.call(this);
      };
    }
    return realSend.call(this, body);
  };
})();
