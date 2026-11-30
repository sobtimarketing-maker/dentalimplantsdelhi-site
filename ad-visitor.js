/* Visitors who arrive from a Google ad see the clinic's Google-ad line
   (83682 22098) for both calls and WhatsApp, so the front desk can count
   ad leads. Their WhatsApp message also opens with "I saw your Google ad."
   Everyone else, and every search engine, sees the usual numbers
   (call 87449 85976, WhatsApp 80767 77307).
   The only thing stored is the time of the ad visit, kept for 7 days. */
(function () {
  var KEY = 'sdc_ad_visit';
  var DAYS = 7;
  var AD_CLICK = /[?&](gclid|gbraid|wbraid|gad_source)=/;

  function fromAd() {
    var tagged = AD_CLICK.test(location.search);
    try {
      if (tagged) {
        localStorage.setItem(KEY, String(Date.now()));
        return true;
      }
      var t = Number(localStorage.getItem(KEY));
      return t > 0 && Date.now() - t < DAYS * 864e5;
    } catch (e) {
      return tagged;
    }
  }

  var SEP = '([\\s\u00a0-]?)';
  var NUM = new RegExp('(?:87449' + SEP + '85976|80767' + SEP + '77307)', 'g');
  function swapText(s) {
    return s.replace(NUM, function (m, a, b) {
      return '83682' + (a !== undefined ? a : b) + '22098';
    });
  }

  var AD_LINE = 'I%20saw%20your%20Google%20ad.';
  function swapWhatsApp(h) {
    h = h.replace('wa.me/918076777307', 'wa.me/918368222098');
    h = h.replace('I%20found%20you%20on%20Google.', AD_LINE);
    if (h.indexOf(AD_LINE) === -1) {
      if (h.indexOf('text=Hi%2C%20') !== -1) {
        h = h.replace('text=Hi%2C%20', 'text=Hi%2C%20' + AD_LINE + '%20');
      } else if (h.indexOf('text=') !== -1) {
        h = h.replace('text=', 'text=' + AD_LINE + '%20');
      } else {
        h += (h.indexOf('?') === -1 ? '?' : '&') + 'text=Hi%2C%20' + AD_LINE;
      }
    }
    return h;
  }

  function apply() {
    var links = document.querySelectorAll('a[href]');
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      var h = a.getAttribute('href');
      if (h.indexOf('tel:') === 0 && h.replace(/\D/g, '').slice(-10) === '8744985976') {
        a.setAttribute('href', 'tel:+918368222098');
      } else if (h.indexOf('wa.me/') !== -1) {
        a.setAttribute('href', swapWhatsApp(h));
      }
    }
    var labelled = document.querySelectorAll('[aria-label], [title]');
    for (var j = 0; j < labelled.length; j++) {
      var el = labelled[j];
      var names = ['aria-label', 'title'];
      for (var k = 0; k < names.length; k++) {
        var v = el.getAttribute(names[k]);
        if (v && NUM.test(v)) el.setAttribute(names[k], swapText(v));
        NUM.lastIndex = 0;
      }
    }
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode && n.parentNode.nodeName;
        return p === 'SCRIPT' || p === 'STYLE' ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    var node;
    while ((node = walker.nextNode())) {
      NUM.lastIndex = 0;
      if (NUM.test(node.nodeValue)) node.nodeValue = swapText(node.nodeValue);
    }
    NUM.lastIndex = 0;
  }

  if (!fromAd()) return;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply);
  } else {
    apply();
  }
})();
