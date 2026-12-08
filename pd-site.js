/* Public pages add-on: shows the hero and media saved in the admin console. */
(async function () {
  const load = src => new Promise((ok, no) => {
    const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s);
  });
  const base = "https://www.gstatic.com/firebasejs/10.14.0/firebase-";
  if (!window.firebase) await load(base + "app-compat.js");
  if (!firebase.firestore) await load(base + "firestore-compat.js");
  if (!firebase.apps.length) firebase.initializeApp({
    apiKey: "AIzaSyAm3w6yrzOWzNpqNgKpGqjwaweqJaC0sXo",
    projectId: "pearldreamssafaris-ab35b",
    appId: "1:732800395999:web:e2925b1c7ee4bd818ad76a"
  });
  const db = firebase.firestore();
  const read = async col => (await db.collection(col).get()).docs.map(d => ({ id: d.id, ...d.data() }));
  const isVideo = u => /\/video\/upload\/|\.(mp4|mov|webm)(\?|$)/i.test(u);

  // ---- Hero ----
  // Add ?herocheck to the page address to see what was found
  const report = msg => {
    if (!location.search.includes("herocheck")) return;
    const d = document.createElement("div");
    d.textContent = msg;
    d.style.cssText = "position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;background:#fff;color:#000;border:2px solid #000;padding:12px;font:14px system-ui";
    document.body.appendChild(d);
  };
  try {
    const box = document.querySelector("section.hero, .slideshow-container, #hero");
    if (!box) throw new Error("No hero area on this page.");
    const settings = await read("siteSettings");
    const s = settings.find(d => d.id === "hero") || settings.find(d => d.heroTitle || d.heroImage) || {};
    const slides = (await read("heroSlides")).filter(r => r.active !== false && r.mediaUrl)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    const media = slides.length ? slides.map(r => r.mediaUrl)
      : (s.heroVideos && s.heroVideos.length ? s.heroVideos : [s.heroImage].filter(Boolean));
    report("Hero items found: " + media.length + (slides.length ? " (from Hero slides)" : " (from Main hero settings)"));
    const h1 = box.querySelector("h1"), p = box.querySelector("p");
    if (h1 && s.heroTitle) h1.textContent = s.heroTitle;
    if (p && s.heroSubtitle) p.textContent = s.heroSubtitle;
    if (media.length) {
      // Own layer, so the page's other scripts and background cannot cover it
      box.querySelectorAll(":scope > img, :scope > video, :scope > .hero-media, :scope > .land").forEach(el => el.style.display = "none");
      if (getComputedStyle(box).position === "static") box.style.position = "relative";
      const layer = document.createElement("div"), shade = document.createElement("div");
      layer.style.cssText = "position:absolute;inset:0;z-index:0;overflow:hidden;background:#0e0f0d";
      shade.style.cssText = "position:absolute;inset:0;background:linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.15) 40%,rgba(0,0,0,.8))";
      layer.appendChild(shade);
      box.prepend(layer);
      let i = 0, el, timer;
      const show = () => {
        clearTimeout(timer);
        if (el) el.remove();
        let url = media[i++ % media.length];
        const video = isVideo(url);
        // Convert iPhone formats (MOV, HEIC) so every browser can show them
        url = video ? url.replace(/(\/video\/upload\/.*)\.mov$/i, "$1.mp4")
          : url.replace("/image/upload/", "/image/upload/f_auto,q_auto/");
        el = document.createElement(video ? "video" : "img");
        el.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover";
        if (video) {
          el.muted = el.autoplay = el.playsInline = true;
          el.setAttribute("muted", ""); el.setAttribute("playsinline", "");
          el.loop = media.length === 1; el.onended = show;
        } else if (media.length > 1) timer = setTimeout(show, 5000);
        el.onerror = () => {
          report("Could not load: " + url);
          if (media.length > 1) timer = setTimeout(show, 1000);
        };
        el.src = url;
        layer.insertBefore(el, shade);
      };
      show();
    }
  } catch (e) { console.error("Hero:", e); report("Hero error: " + e.message); }

  // ---- Gallery page: add what was uploaded in the console ----
  if (document.getElementById("photoGallery") && typeof fetchList === "function") {
    const older = fetchList;
    fetchList = async (tag, type) => {
      const field = type === "video" ? "videoUrl" : "imageUrl";
      let mine = [];
      try {
        mine = (await read(type === "video" ? "videos" : "gallery")).filter(r => !r.hidden && r[field]).map(r => {
          const url = r[field];
          const thumb = type === "video"
            ? url.replace("/upload/", "/upload/so_0/").replace(/\.\w+$/, ".jpg") : url;
          return { url, thumb, download: url.replace("/upload/", "/upload/fl_attachment/"), title: r.title || "" };
        });
      } catch (e) { console.error(e); }
      return [...mine, ...await older(tag, type)];
    };
    renderPhotos(); renderVideos();
  }
})();
