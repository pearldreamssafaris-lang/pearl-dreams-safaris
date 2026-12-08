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
  try {
    const box = document.querySelector(".slideshow-container, #hero, .hero");
    if (box) {
      const settings = await read("siteSettings");
      const s = settings.find(d => d.id === "hero") || settings.find(d => d.heroTitle || d.heroImage) || {};
      const slides = (await read("heroSlides")).filter(r => r.active !== false && r.mediaUrl)
        .sort((a, b) => (a.order || 0) - (b.order || 0));
      const media = slides.length ? slides.map(r => r.mediaUrl)
        : (s.heroVideos && s.heroVideos.length ? s.heroVideos : [s.heroImage].filter(Boolean));
      const h1 = box.querySelector("h1"), p = box.querySelector("p");
      if (h1 && s.heroTitle) h1.textContent = s.heroTitle;
      if (p && s.heroSubtitle) p.textContent = s.heroSubtitle;
      if (media.length) {
        box.querySelectorAll(":scope > img, :scope > video").forEach(el => el.remove());
        if (getComputedStyle(box).position === "static") box.style.position = "relative";
        let i = 0, el;
        const show = () => {
          if (el) el.remove();
          const url = media[i++ % media.length], video = isVideo(url);
          el = document.createElement(video ? "video" : "img");
          el.src = url;
          el.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover";
          box.prepend(el);
          if (video) {
            el.muted = el.autoplay = el.playsInline = true;
            el.loop = media.length === 1; el.onended = show;
          } else if (media.length > 1) setTimeout(show, 5000);
        };
        show();
      }
    }
  } catch (e) { console.error("Hero:", e); }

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
