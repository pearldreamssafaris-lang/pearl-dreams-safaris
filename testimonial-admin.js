(function () {
  'use strict';
  const root = document.getElementById('testimonial-moderation');
  if (!root) return;
  const list = root.querySelector('[data-list]');
  const message = root.querySelector('[data-message]');
  const filter = root.querySelector('[data-filter]');
  const cfg = window.TESTIMONIAL_CONFIG;
  let rows = [], unsubscribe = null;
  const adminEmails = ['pearldreamssafaris@gmail.com', 'pearldreamssafari@gmail.com'];
  function notify(text) { message.textContent = text; }
  function authorized(user) { return !!(user && user.email && adminEmails.includes(user.email.toLowerCase())); }
  function safeMedia(url) {
    try { const u = new URL(url); return u.protocol === 'https:' && u.hostname === 'res.cloudinary.com' && u.pathname.startsWith('/' + cfg.cloudName + '/'); }
    catch (_) { return false; }
  }
  function element(tag, text, cls) { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }
  function render() {
    list.replaceChildren();
    const visible = rows.filter(r => filter.value === 'all' || r.status === filter.value);
    notify(rows.filter(r => r.status === 'pending').length + ' awaiting approval');
    if (!visible.length) { list.append(element('p', 'No testimonials in this view.', 'ad-sub')); return; }
    visible.forEach(r => {
      const card = element('article', '', 'ad-row');
      const body = element('div', '', 'ad-row-main');
      body.append(element('strong', (r.name || 'Guest') + ' · ' + (r.status || 'pending')));
      body.append(element('div', [r.country, r.trip, r.rating ? r.rating + ' / 5 stars' : ''].filter(Boolean).join(' · '), 'ad-tile-d'));
      if (r.text) body.append(element('p', r.text, 'ad-text'));
      if (safeMedia(r.photo)) {
        const video = r.mediaType === 'video' || r.photo.includes('/video/upload/');
        const media = document.createElement(video ? 'video' : 'img');
        media.src = r.photo; media.style.cssText = 'display:block;max-width:100%;max-height:280px;margin:10px 0;border-radius:8px';
        if (video) { media.controls = true; media.preload = 'metadata'; media.playsInline = true; } else media.alt = 'Guest photo';
        body.append(media);
      }
      const actions = element('div', '', 'ad-row-a');
      function action(label, status, cls) {
        const button = element('button', label, 'btn btn-sm ' + cls); button.type = 'button';
        button.addEventListener('click', async () => {
          button.disabled = true;
          try {
            if (!authorized(firebase.auth().currentUser)) throw new Error('Sign in with the authorized admin account.');
            await firebase.firestore().collection('testimonials').doc(r.id).update({status, moderatedAt: firebase.firestore.FieldValue.serverTimestamp(), moderatedBy: firebase.auth().currentUser.uid});
            notify('Testimonial ' + status + '.');
          } catch (e) { notify('Could not update: ' + e.message); }
          finally { button.disabled = false; }
        });
        actions.append(button);
      }
      if (r.status !== 'approved') action('Approve', 'approved', 'btn-primary');
      if (r.status !== 'rejected') action('Reject', 'rejected', 'btn-danger');
      if (r.status !== 'pending') action('Return to pending', 'pending', 'btn-outline');
      const del = element('button', 'Delete', 'btn btn-sm btn-danger'); del.type = 'button';
      del.addEventListener('click', async () => {
        if (!confirm('Delete this testimonial permanently? It will disappear from the website.')) return;
        del.disabled = true;
        try { await firebase.firestore().collection('testimonials').doc(r.id).delete(); notify('Testimonial deleted.'); }
        catch (e) { notify('Could not delete: ' + e.message); del.disabled = false; }
      });
      actions.append(del);
      card.append(body, actions); list.append(card);
    });
  }
  filter.addEventListener('change', render);
  firebase.auth().onAuthStateChanged(user => {
    if (unsubscribe) { unsubscribe(); unsubscribe = null; }
    rows = []; list.replaceChildren();
    if (!authorized(user)) { notify('Sign in with the authorized admin account to review submissions.'); return; }
    notify('Loading submissions…');
    unsubscribe = firebase.firestore().collection('testimonials').limit(500).onSnapshot(snap => {
      rows = snap.docs.map(d => {
        const r = d.data();
        const s = String(r.status || 'pending').trim().toLowerCase();
        const status = s === 'approved' ? 'approved' : (s === 'rejected' || s === 'hidden' ? 'rejected' : 'pending');
        return {...r, status, id: d.id};
      }).sort((a,b) => (b.createdAt?.toMillis?.() || Number(b.createdAt) || 0) - (a.createdAt?.toMillis?.() || Number(a.createdAt) || 0));
      render();
    }, e => notify('Could not load testimonials from Firestore: ' + e.message + '. Check the published rules and signed-in admin account.'));
  });
})();
