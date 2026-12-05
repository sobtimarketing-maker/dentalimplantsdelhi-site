/* "Book an appointment" form on the home page (Dr 5 Dec 2026).
   Same file on sobtidentalcare.com, dentalimplantsdelhi.com and drparulssobti.com.
   Nothing is sent to or stored by the website: on submit it opens WhatsApp with
   the visitor's answers typed out, and the visitor presses Send.

   Where the message goes, so the front desk can tag the chat from its first line:
   - Normal visitors: clinic WhatsApp 80767 77307, first line
     "Hi, I found you on Google – appointment form, <site>" (website chats are logged as Google).
   - Visitors who came from a Google ad (gclid/gbraid/wbraid/gad_source now, or in the
     last 7 days, the same rule as ad-visitor.js): the Google-ad line 83682 22098, first line
     "Hi, I saw your Google ad. (appointment form, <site>)".

   Markup: <form data-wa-form data-site="sobtidentalcare.com" novalidate>, fields with
   data-line="Label" (empty optional fields are left out), an element with class
   wa-form-error for the message when a required field is empty. */
(function () {
  var CLINIC = '918076777307';
  var AD_LINE_NO = '918368222098';
  var KEY = 'sdc_ad_visit';
  var AD_CLICK = /[?&](gclid|gbraid|wbraid|gad_source)=/;

  function fromAd() {
    if (AD_CLICK.test(location.search)) return true;
    try {
      var t = Number(localStorage.getItem(KEY));
      return t > 0 && Date.now() - t < 7 * 864e5;
    } catch (e) {
      return false;
    }
  }

  function setup(form) {
    var err = form.querySelector('.wa-form-error');
    form.addEventListener('input', function () { if (err) err.textContent = ''; });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var fields = form.querySelectorAll('[data-line]');
      var lines = [];
      var missing = null;
      for (var i = 0; i < fields.length; i++) {
        var f = fields[i];
        var v = (f.value || '').replace(/\s+/g, ' ').trim();
        if (!v && f.required && !missing) missing = f;
        if (v) lines.push(f.getAttribute('data-line') + ': ' + v);
      }
      if (missing) {
        if (err) err.textContent = 'Please fill in: ' + missing.getAttribute('data-line').toLowerCase() + '.';
        missing.focus();
        return;
      }
      if (err) err.textContent = '';
      var site = form.getAttribute('data-site') || location.hostname.replace(/^www\./, '');
      var ad = fromAd();
      var first = ad
        ? 'Hi, I saw your Google ad. (appointment form, ' + site + ')'
        : 'Hi, I found you on Google – appointment form, ' + site;
      var text = first + '\nI would like to book an appointment.\n' + lines.join('\n');
      var url = 'https://wa.me/' + (ad ? AD_LINE_NO : CLINIC) + '?text=' + encodeURIComponent(text);
      if (window.gtag) gtag('event', 'whatsapp_click', { link_url: url, form: 'appointment' });
      var w = window.open(url, '_blank', 'noopener');
      if (!w) location.href = url;
    });
  }

  function init() {
    var forms = document.querySelectorAll('form[data-wa-form]');
    for (var i = 0; i < forms.length; i++) setup(forms[i]);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
