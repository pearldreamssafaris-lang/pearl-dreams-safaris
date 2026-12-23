(function () {
  'use strict';
  const cfg = window.TESTIMONIAL_CONFIG;
  const $ = id => document.getElementById(id);
  const app = firebase.initializeApp(cfg.firebase, 'testimonial-public');
  const auth = app.auth();
  const db = app.firestore();
  const ready = auth.setPersistence(firebase.auth.Auth.Persistence.NONE);
  const form = $('testimonial-form');
  let previewUrl = '';
  const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];
  const videoTypes = ['video/mp4', 'video/quicktime', 'video/webm'];

  function status(message, error) {
    $('form-status').textContent = message;
    $('form-status').classList.toggle('error', !!error);
  }
  function mediaKind(file) {
    if (!file) return '';
    if (imageTypes.includes(file.type) && file.size <= cfg.maxImageBytes) return 'image';
    if (videoTypes.includes(file.type) && file.size <= cfg.maxVideoBytes) return 'video';
    throw new Error('Choose a supported photo or video within the size limits.');
  }
  function clearPreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = '';
    $('preview').replaceChildren();
  }
  $('media').addEventListener('change', () => {
    clearPreview();
    const file = $('media').files[0];
    try {
      const kind = mediaKind(file);
      if (!kind) return;
      previewUrl = URL.createObjectURL(file);
      const el = document.createElement(kind === 'video' ? 'video' : 'img');
      el.className = 'testimonial-media'; el.src = previewUrl;
      if (kind === 'video') { el.controls = true; el.playsInline = true; }
      else el.alt = 'Selected photo preview';
      $('preview').append(el); status('');
    } catch (e) { $('media').value = ''; status(e.message, true); }
  });
  async function upload(file, kind) {
    const data = new FormData();
    data.append('file', file);
    data.append('upload_preset', cfg.uploadPreset);
    const response = await fetch('https://api.cloudinary.com/v1_1/' + encodeURIComponent(cfg.cloudName) + '/' + kind + '/upload', {method: 'POST', body: data});
    const result = await response.json();
    if (!response.ok || !result.secure_url) throw new Error(result.error?.message || 'Media upload failed.');
    return {url: result.secure_url, type: result.resource_type, publicId: result.public_id};
  }
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const name = $('guest-name').value.trim(), text = $('story').value.trim(), file = $('media').files[0];
    let kind;
    try { kind = mediaKind(file); } catch (err) { status(err.message, true); return; }
    if (!name || (text.length < 15 && !kind)) { status('Enter your name and a story of at least 15 characters, or attach a photo or video.', true); return; }
    $('submit').disabled = true;
    try {
      status('Connecting…');
      await ready;
      const user = auth.currentUser || (await auth.signInAnonymously()).user;
      let media = {url: '', type: '', publicId: ''};
      if (file) { status('Uploading your media…'); media = await upload(file, kind); }
      status('Sending your testimonial…');
      await db.collection('testimonials').add({
        name, country: $('country').value.trim(), trip: $('trip').value.trim(),
        rating: Number($('rating').value), text, photo: media.url, mediaType: media.type,
        mediaPublicId: media.publicId, status: 'pending', uid: user.uid, consent: true,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      form.reset(); clearPreview();
      status('Thank you. Your testimonial has been sent for admin approval.');
    } catch (err) { status('Could not send your testimonial. ' + (err.message || 'Please try again.'), true); }
    finally { $('submit').disabled = false; }
  });
  function safeMedia(url) {
    try { const u = new URL(url); return u.protocol === 'https:' && u.hostname === 'res.cloudinary.com' && u.pathname.startsWith('/' + cfg.cloudName + '/'); }
    catch (_) { return false; }
  }
  function card(t) {
    const el = document.createElement('article'); el.className = 'tcard';
    const stars = document.createElement('div'); stars.className = 'st';
    const rating = Math.max(1, Math.min(5, Math.round(Number(t.rating) || 5)));
    stars.textContent = '★'.repeat(rating) + '☆'.repeat(5 - rating); stars.setAttribute('aria-label', rating + ' out of 5 stars'); el.append(stars);
    if (safeMedia(t.photo)) {
      const isVideo = t.mediaType === 'video' || t.photo.includes('/video/upload/');
      const media = document.createElement(isVideo ? 'video' : 'img'); media.className = 'testimonial-media'; media.src = t.photo;
      if (isVideo) { media.controls = true; media.playsInline = true; media.preload = 'metadata'; }
      else { media.alt = 'Guest safari photo'; media.loading = 'lazy'; }
      el.append(media);
    }
    if (t.text) { const p = document.createElement('p'); p.textContent = t.text; el.append(p); }
    const name = document.createElement('strong'); name.textContent = t.name || 'Guest'; el.append(name);
    const detail = document.createElement('div'); detail.className = 'muted'; detail.textContent = [t.country, t.trip].filter(Boolean).join(' · '); el.append(detail);
    return el;
  }
  db.collection('testimonials').where('status', '==', 'approved').get().then(snap => {
    const rows = snap.docs.map(d => d.data()).sort((a,b) => (b.createdAt?.toMillis?.() || Number(b.createdAt) || 0) - (a.createdAt?.toMillis?.() || Number(a.createdAt) || 0));
    $('review-list').replaceChildren(...rows.map(card));
    $('reviews-status').textContent = rows.length ? '' : 'No approved testimonials yet.';
  }).catch(() => { $('reviews-status').textContent = 'Testimonials could not be loaded right now.'; });
})();
