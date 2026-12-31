/* Automatic "we received your request" email to the client.
   Needs an EmailJS template with the ID below, its "To email" set to {{to_email}}
   (see AUTO-REPLY-SETUP.md). Failures are only logged: the booking itself is already sent. */
window.PD_REPLY = {
  template: 'template_autoreply',
  send: function (email) {
    var t = this.template;
    // wait a moment: EmailJS refuses two sends within the same second
    setTimeout(function () {
      var load = window.emailjs ? Promise.resolve() : new Promise(function (ok, no) {
        var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js';
        s.onload = ok; s.onerror = no; document.head.appendChild(s);
      });
      load.then(function () {
        return emailjs.send('service_4osk0sn', t, { to_email: email }, { publicKey: 'Zwk70uRIy541uYbf4' });
      }).catch(function (e) { console.error('AUTO-REPLY FAILED', e); });
    }, 1200);
  }
};
