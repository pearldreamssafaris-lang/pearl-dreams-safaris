/* Pearl Dreams gallery add-on. Load right after the page's main <script>. */
const fresh = { image: [], video: [] };   // uploads from this visit
const LOGO_KEY = "pd_logo";
let logoId = "";
try { logoId = localStorage.getItem(LOGO_KEY) || ""; } catch (e) {}

// Build a Cloudinary URL, with the logo bottom-right if the item has one
function buildUrl(type, r, logo, extra = "") {
  const mark = logo
    ? `l_${logo.replace(/\//g, ":")}/c_scale,fl_relative,w_0.2/fl_layer_apply,g_south_east,x_20,y_20/`
    : "";
  const ver = r.version ? `v${r.version}/` : "";
  return `https://res.cloudinary.com/${CLOUD_NAME}/${type}/upload/${extra}${mark}${ver}${r.public_id}.${r.format}`;
}

function toItem(type, r, logo) {
  if (type === "video") r = { ...r, format: "mp4" };   // plays on all phones
  return {
    id: r.public_id,
    url: buildUrl(type, r, logo),
    download: buildUrl(type, r, logo, "fl_attachment/"),
    thumb: type === "video"
      ? buildUrl(type, { ...r, format: "jpg" }, logo, "so_0,c_fill,w_400,h_400/")
      : buildUrl(type, r, logo, "c_fill,w_400,h_400,q_auto/"),
    title: r.public_id,
    addedAt: new Date(r.created_at).getTime()
  };
}

fetchList = async function (tag, type) {
  let items = [];
  try {
    const res = await fetch(`https://res.cloudinary.com/${CLOUD_NAME}/${type}/list/${tag}.json?_=${Date.now()}`);
    if (res.ok) {
      const data = await res.json();
      items = (data.resources || []).map(r =>
        toItem(type, { format: type === "video" ? "mp4" : "jpg", ...r }, r.context?.custom?.logo));
    } else if (res.status !== 404) {
      setStatus("Gallery list blocked (error " + res.status + "). Allow 'Resource list' in Cloudinary Security settings.", "error");
    }
  } catch (err) { console.error(err); }
  const known = new Set(items.map(i => i.id));
  return [...fresh[type].filter(i => !known.has(i.id)), ...items]
    .sort((a, b) => b.addedAt - a.addedAt);
};

createItem = function (item, type) {
  const el = document.createElement("div");
  el.className = "gallery-item" + (type === "video" ? " video-item" : "");
  el.innerHTML = `<img src="${item.thumb}" alt="Safari ${type}" loading="lazy">
    ${type === "video" ? '<div class="video-badge">▶ Video</div>' : ""}`;
  el.addEventListener("click", () => openViewer(type, item.url));
  return el;
};

// ---------- Upload with optional logo ----------
async function send(file, type, extra) {
  const form = new FormData();
  form.append("file", file);
  form.append("upload_preset", UPLOAD_PRESET);
  for (const [k, v] of Object.entries(extra)) form.append(k, v);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${type}/upload`, { method: "POST", body: form });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || "Upload failed");
  return data;
}

uploadBox.insertAdjacentHTML("beforeend", `
  <div style="margin-top:18px;color:#bbb">
    <label><input type="checkbox" id="useLogo" ${logoId ? "checked" : ""}> Put logo on new uploads</label><br>
    <label>Choose logo (PNG): <input type="file" id="logoInput" accept="image/png"></label>
  </div>`);

document.getElementById("logoInput").addEventListener("change", async e => {
  const file = e.target.files[0];
  if (!file) return;
  setStatus("Uploading logo…");
  try {
    logoId = (await send(file, "image", {})).public_id;
    try { localStorage.setItem(LOGO_KEY, logoId); } catch (x) {}
    document.getElementById("useLogo").checked = true;
    setStatus("Logo saved. It goes on your next uploads.", "success");
  } catch (err) { setStatus("Logo error: " + err.message, "error"); }
});

uploadFile = async function (file) {
  const type = file.type.startsWith("video/") ? "video" : "image";
  const logo = document.getElementById("useLogo").checked ? logoId : "";
  const extra = { tags: type === "video" ? VIDEO_TAG : PHOTO_TAG };
  if (logo) extra.context = "logo=" + logo;
  uploadBtn.disabled = true;
  setStatus("Uploading " + file.name + "…");
  try {
    const data = await send(file, type, extra);
    fresh[type].unshift(toItem(type, data, logo));
    await (type === "video" ? renderVideos() : renderPhotos());
    setStatus("Uploaded successfully!", "success");
  } catch (err) {
    setStatus("Error: " + err.message, "error");
  } finally {
    uploadBtn.disabled = false;
    fileInput.value = "";
  }
};

// ---------- Viewer: zoom, download, swipe ----------
const bar = document.createElement("div");
bar.style.cssText = "display:flex;gap:12px;margin-top:12px";
const btnStyle = "background:#c9b98a;color:#111;border:0;border-radius:30px;padding:10px 22px;font:600 15px system-ui;text-decoration:none;cursor:pointer";
bar.innerHTML = `<button id="zoomBtn" style="${btnStyle}">Zoom in</button>
  <a id="downloadBtn" style="${btnStyle}">Download</a>`;
lightbox.appendChild(bar);
const zoomBtn = document.getElementById("zoomBtn");
[prevBtn, nextBtn, closeBtn].forEach(b => b.style.zIndex = 5);
let zoomed = false;

function setZoom(on) {
  const img = lightboxMedia.querySelector("img");
  zoomed = on && !!img;
  lightboxMedia.style.cssText = zoomed ? "overflow:auto;width:92vw;height:72vh" : "";
  if (img) img.style.cssText = zoomed ? "width:250%;max-width:none;max-height:none;cursor:zoom-out" : "cursor:zoom-in";
  zoomBtn.textContent = zoomed ? "Zoom out" : "Zoom in";
}
zoomBtn.addEventListener("click", () => setZoom(!zoomed));
lightboxMedia.addEventListener("click", e => { if (e.target.tagName === "IMG") setZoom(!zoomed); });

const originalShow = showCurrent;
showCurrent = function () {
  originalShow();
  const item = currentList[currentIndex];
  if (!item) return;
  document.getElementById("downloadBtn").href = item.download;
  zoomBtn.style.display = currentType === "video" ? "none" : "";
  setZoom(false);
};

let startX = null;
lightbox.addEventListener("touchstart", e => {
  startX = e.touches.length === 1 ? e.touches[0].clientX : null;
}, { passive: true });
lightbox.addEventListener("touchend", e => {
  if (startX === null || zoomed) return;
  const dx = e.changedTouches[0].clientX - startX;
  if (Math.abs(dx) > 60) dx < 0 ? nextItem() : prevItem();
});

renderPhotos();
renderVideos();
