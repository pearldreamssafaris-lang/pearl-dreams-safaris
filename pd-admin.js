/* Admin console add-on: logo on every photo and video the admin uploads. */
(function () {
  const LOGO_URL = "https://www.pearldreamssafari.com/pearl-dreams-logo.png";
  const realFetch = window.fetch.bind(window);
  let logoId = null;

  async function getLogo() {
    if (logoId) return logoId;
    const ref = db.collection("siteSettings").doc("branding");
    const doc = await ref.get();
    if (doc.exists && doc.data().logoId) return (logoId = doc.data().logoId);
    const fd = new FormData();
    fd.append("file", LOGO_URL);
    fd.append("upload_preset", UPLOAD_PRESET);
    const data = await (await realFetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, { method: "POST", body: fd })).json();
    if (!data.public_id) throw new Error("Logo upload failed: is pearl-dreams-logo.png on your website?");
    await ref.set({ logoId: data.public_id }, { merge: true });
    return (logoId = data.public_id);
  }

  // Only gallery photos and videos; never signatures or receipts
  const wanted = body => body instanceof FormData && [PHOTO_TAG, VIDEO_TAG].includes(body.get("tags"));
  const brand = (text, id) => {
    const data = JSON.parse(text);
    if (data.secure_url && data.resource_type !== "raw" && data.format !== "pdf") {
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
