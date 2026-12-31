/* Pearl Dreams Safaris - social icons + payment methods strip (added above the footer on every public page).
   EDIT THE SIX SOCIAL LINKS HERE. Leave url as '#' until you have the real link. */
(function () {
  var SOCIAL = [
    { name: 'Facebook',  url: 'https://www.facebook.com/share/18U9PJ6kcF/?mibextid=wwXIfr' },
    { name: 'Instagram', url: 'https://www.instagram.com/pearl_dreams_safaris?evlk=MXB4dmtvNWF4MTNndA%3D%3D&utm_source=qr' },
    { name: 'TikTok',    url: 'https://www.tiktok.com/@pearldremssafaris' },
    { name: 'YouTube',   url: 'https://youtube.com/@pearldreamssafaris?si=fwEO5GNNVRMF6XxR' },
    { name: 'WhatsApp',  url: 'https://wa.me/256762584996' },
    { name: 'LinkedIn',  url: 'https://www.linkedin.com/in/pearl-dreams-safaris-832976454?utm_source=share_via&utm_content=profile&utm_medium=member_ios' }
  ];
  /* PARTNERS: list only organisations you are really registered, licensed or listed with. To remove one, delete its line. Replace a url with your own listing page if you have one. */
  var PARTNERS = [
    { name: 'Uganda Wildlife Authority', url: 'https://ugandawildlife.org/', logo: 'https://ugandawildlife.org/wp-content/uploads/2022/05/logo-whitwbg-2.svg' },
    { name: 'Uganda Tourism Board',      url: 'https://utb.go.ug/', logo: 'https://utb.go.ug/wp-content/uploads/2024/05/UTB_Logo_No_Background-300x110.webp' },
    { name: 'GetYourGuide',              url: 'https://www.getyourguide.com/', logo: '/partners/getyourguide.png' },
    { name: 'Viator',                    url: 'https://www.viator.com/', logo: 'https://cache.vtrcdn.com/orion/images/logos/logo-viator-facebook.webp' }
    ,{ name: 'Association of Uganda Tour Operators', url: 'https://ugandatouroperators.org/', logo: 'https://ugandatouroperators.org/wp-content/uploads/2022/12/autologo.png' }
    ,{ name: 'Tripadvisor',    url: 'https://www.tripadvisor.com/', logo: '/partners/tripadvisor.png' }
    ,{ name: 'SafariBookings', url: 'https://www.safaribookings.com/', logo: '/partners/safaribookings.png' }
    ,{ name: 'WeTravel',       url: 'https://www.wetravel.com/', logo: '/partners/wetravel.png' }
  ];
  var G = {
    Facebook: '<path fill="currentColor" d="M14 8h2.5V5H14c-2.2 0-4 1.8-4 4v2H8v3h2v7h3v-7h2.4l.6-3H13V9c0-.6.4-1 1-1z"/>',
    Instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.4" cy="6.6" r="1.2" fill="currentColor"/>',
    TikTok: '<path fill="currentColor" d="M16 3c.3 2.2 1.6 3.7 4 4v3c-1.5 0-2.8-.4-4-1.2V15a6 6 0 1 1-6-6v3.2a2.9 2.9 0 1 0 3 2.9V3z"/>',
    YouTube: '<rect x="2" y="5" width="20" height="14" rx="4.5" fill="currentColor"/><path d="M10 9l5.2 3L10 15z" fill="#14231a"/>',
    WhatsApp: '<path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path fill="currentColor" d="M9 8.5c.2 2.8 2.7 5.3 5.5 5.5l1.2-1.2-1.8-1-.8.7c-1-.4-1.9-1.3-2.3-2.3l.7-.8-1-1.8z"/>',
    LinkedIn: '<path fill="currentColor" d="M4 9h3.5v11H4zM5.75 3.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM10 9h3.3v1.6c.6-1 1.9-1.9 3.6-1.9 3 0 3.6 2 3.6 4.6V20H17v-6c0-1.3-.1-2.7-1.7-2.7s-1.8 1.2-1.8 2.6V20H10z"/>'
  };
  var PAY = [
    ['Visa', '<rect width="64" height="40" rx="6" fill="#fff"/><text x="32" y="27" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="19" font-weight="900" font-style="italic" fill="#1A1F71">VISA</text>'],
    ['Mastercard', '<rect width="64" height="40" rx="6" fill="#fff"/><circle cx="26" cy="20" r="11" fill="#EB001B"/><circle cx="38" cy="20" r="11" fill="#F79E1B"/><path d="M32 11.2a11 11 0 0 1 0 17.6 11 11 0 0 1 0-17.6z" fill="#FF5F00"/>'],
    ['American Express', '<rect width="64" height="40" rx="6" fill="#016FD0"/><text x="32" y="25" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="12.5" font-weight="900" letter-spacing=".5" fill="#fff">AMEX</text>'],
    ['MTN Mobile Money', '<rect width="64" height="40" rx="6" fill="#FFCC00"/><text x="32" y="21" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="14" font-weight="900" fill="#000">MTN</text><text x="32" y="33" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="10.5" font-weight="700" fill="#004F9F">MoMo</text>'],
    ['Airtel Money', '<rect width="64" height="40" rx="6" fill="#E40000"/><text x="32" y="21" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="13.5" font-weight="800" fill="#fff">airtel</text><text x="32" y="33" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="9.5" font-weight="700" fill="#fff">money</text>'],
    ['WeTravel', '<rect width="64" height="40" rx="6" fill="#fff"/><text x="32" y="25" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="12.5" font-weight="800" fill="#0B2A4A">We<tspan fill="#1FA67A">Travel</tspan></text>']
  ];
  var css = '.pdb{background:#14231a;color:#f5f0dc;padding:34px 20px;font-family:Inter,system-ui,Arial,sans-serif;border-top:1px solid rgba(255,255,255,.1)}' +
    '.pdb-in{max-width:1180px;margin:0 auto;display:flex;flex-wrap:wrap;gap:28px 56px;align-items:center;justify-content:space-between}' +
    '.pdb h4{margin:0 0 12px;font-size:.72rem;letter-spacing:.16em;text-transform:uppercase;color:#d7b45a;font-weight:700}' +
    '.pdb-row{display:flex;flex-wrap:wrap;gap:10px}' +
    '.pdb-s{width:44px;height:44px;border-radius:50%;border:1.5px solid rgba(215,180,90,.7);display:grid;place-items:center;color:#f5f0dc;transition:.2s}' +
    '.pdb-s:hover{background:#d7b45a;color:#14231a;transform:translateY(-2px)}.pdb-s svg{width:22px;height:22px}' +
    '.pdb-p{display:block;width:64px;height:40px;border-radius:6px;box-shadow:0 0 0 1px rgba(255,255,255,.18)}' +
    '.pdb-partners{flex-basis:100%}' +
    '.pdb-l{display:flex;align-items:center;justify-content:center;min-width:120px;height:56px;padding:6px 14px;background:#fff;border:1.5px solid rgba(215,180,90,.7);border-radius:6px;color:#14231a;text-decoration:none;font-size:.85rem;font-weight:600}' +
    '.pdb-l:hover{box-shadow:0 0 0 2px #d7b45a}.pdb-l img{max-height:40px;max-width:130px;object-fit:contain}' +
    '.pdb-note{margin:10px 0 0;font-size:.78rem;opacity:.65}' +
    '@media(max-width:640px){.pdb-in{flex-direction:column;align-items:flex-start}}';
  function build() {
    if (document.getElementById('pdBrand')) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var soc = SOCIAL.map(function (s) {
      var ext = /^https?:/.test(s.url);
      return '<a class="pdb-s" href="' + s.url + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + ' aria-label="Pearl Dreams Safaris on ' + s.name + '" title="' + s.name + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + G[s.name] + '</svg></a>';
    }).join('');
    var pay = PAY.map(function (p) {
      return '<svg class="pdb-p" viewBox="0 0 64 40" role="img" aria-label="' + p[0] + '"><title>' + p[0] + '</title>' + p[1] + '</svg>';
    }).join('');
    var partners = PARTNERS.map(function (p) {
      return '<a class="pdb-l" href="' + p.url + '" target="_blank" rel="noopener" title="' + p.name + '"><img src="' + p.logo + '" alt="' + p.name + '" onerror="this.replaceWith(this.alt)"></a>';
    }).join('');
    var d = document.createElement('section'); d.id = 'pdBrand'; d.className = 'pdb';
    d.innerHTML = '<div class="pdb-in"><div><h4>Follow Pearl Dreams Safaris</h4><div class="pdb-row">' + soc + '</div></div>' +
      '<div><h4>We accept</h4><div class="pdb-row">' + pay + '</div><p class="pdb-note">Secure online checkout with WeTravel.</p></div>' +
      '<div class="pdb-partners"><h4>Our partners</h4><div class="pdb-row">' + partners + '</div></div></div>';
    var f = document.querySelector('footer');
    if (f && f.parentNode) f.parentNode.insertBefore(d, f); else document.body.appendChild(d);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
