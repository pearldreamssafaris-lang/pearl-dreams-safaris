/* Pearl Dreams Safaris: thank-you message and WhatsApp number */
(function () {
  var num = '256762584996';
  var hello = 'Hello Pearl Dreams Safaris! I would like to plan a safari.';

  document.querySelectorAll('.fab a.wa, .book-l a[href*="wa.me"]').forEach(function (a) {
    a.href = 'https://wa.me/' + num + '?text=' + encodeURIComponent(hello);
  });

  var f = document.getElementById('bookingForm');
  var m = document.getElementById('bmsg');
  var details = '';
  if (!f || !m) return;

  var fields = [['name', 'Name'], ['email', 'Email'], ['phone', 'Phone'], ['country', 'Country'],
    ['package', 'Experience'], ['destination', 'Destination'], ['date', 'Travel date'],
    ['travellers', 'Travellers'], ['notes', 'Notes']];

  document.addEventListener('submit', function (e) {
    if (e.target !== f) return;
    details = 'New safari enquiry';
    fields.forEach(function (k) {
      details += '\n' + k[1] + ': ' + f.elements[k[0]].value;
    });
  }, true);

  new MutationObserver(function () {
    if (m.textContent.indexOf('Your enquiry is in') < 0) return;
    m.textContent = 'Thank you for reaching out. Your request has been received and we are working on it. We will get back to you shortly. ';
    var a = document.createElement('a');
    a.href = 'https://wa.me/' + num + '?text=' + encodeURIComponent(details);
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = 'Also send it to us on WhatsApp';
    m.appendChild(a);
  }).observe(m, { childList: true });
})();
