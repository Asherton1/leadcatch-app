;(function (win, doc) {
  'use strict';

  var scriptEl = doc.currentScript;
  if (!scriptEl) {
    var all = doc.querySelectorAll('script[src]');
    for (var i = all.length - 1; i >= 0; i--) {
      if (all[i].src && all[i].src.indexOf('track.js') !== -1) {
        scriptEl = all[i];
        break;
      }
    }
  }
  if (!scriptEl) return;

  // Re-evaluated on EVERY send (not just at script load) so that Next.js
  // client-side route changes can't bypass the guard. Staff on /login,
  // /admin, /dashboard etc. should never be captured as leads.
  var EXCLUDED_PATHS = [
    '/login', '/signup', '/admin', '/dashboard',
    '/settings', '/get-started', '/start-trial',
    '/forgot-password', '/auth', '/reset-password',
    '/checkout', '/billing', '/account'
  ];

  // Excluded on EVERY site, clients' included, unlike the list above. A page
  // that takes card details puts any third-party script on it inside the
  // merchant's PCI DSS scope (6.4.3 and 11.6.1), so we stay off it entirely.
  var PAYMENT_PATHS = [
    '/checkout', '/cart', '/billing', '/payment', '/pay', '/order-pay'
  ];

  function isExcludedPath() {
    try {
      var hostname = win.location.hostname || '';
      var pathname = (win.location.pathname || '').toLowerCase().replace(/\/+$/, '') || '/';
      for (var q = 0; q < PAYMENT_PATHS.length; q++) {
        if (pathname === PAYMENT_PATHS[q] || pathname.indexOf(PAYMENT_PATHS[q] + '/') === 0) return true;
      }
      var isOwnSite = /(^|\.)userecapture\.com$/i.test(hostname);
      if (!isOwnSite) return false;
      for (var p = 0; p < EXCLUDED_PATHS.length; p++) {
        if (pathname === EXCLUDED_PATHS[p] || pathname.indexOf(EXCLUDED_PATHS[p] + '/') === 0) {
          return true;
        }
      }
      return false;
    } catch (e) { return false; }
  }

  // Field types we never want to capture or transmit, even if the customer's
  // form includes them. Defense in depth — guard might fail, customer sites
  // might have password fields, etc.
  var SENSITIVE_FIELD_TYPES = ['password'];
  var SENSITIVE_FIELD_RE = /password|passwd|pwd|secret|ssn|credit[\-_\s]?card|cvv|cvc/i;

  // Card-specific. Used to refuse an entire form rather than a single field,
  // because being present on a payment form is the problem, not what we store.
  var PAYMENT_FIELD_RE = /credit[\-_\s]?card|card[\-_\s]?number|cardnumber|cc[\-_\s]?num|cvv|cvc|card[\-_\s]?expiry|exp[\-_\s]?(month|year)/i;

  function isSensitiveField(el) {
    if (!el) return false;
    if (SENSITIVE_FIELD_TYPES.indexOf((el.type || '').toLowerCase()) !== -1) return true;
    var hay = ((el.name || '') + ' ' + (el.id || '') + ' ' + (el.placeholder || '') + ' ' + (el.getAttribute('autocomplete') || ''));
    return SENSITIVE_FIELD_RE.test(hay);
  }

  // Bail at init if currently on excluded path. (Still re-checked per-send below.)
  if (isExcludedPath()) return;

  var scriptUrl, apiKey, baseUrl;
  try {
    scriptUrl = new URL(scriptEl.src);
    apiKey    = scriptUrl.searchParams.get('key');
    baseUrl   = scriptUrl.origin;
    // Canonicalise the host. userecapture.com 307s to www.userecapture.com,
    // and a CORS preflight is not allowed to follow a redirect, so a POST
    // built from a non-www script src dies with ERR_INVALID_REDIRECT before
    // it is ever sent. The <script> tag itself follows the 307 happily, so
    // the install looks perfectly healthy. visitor-ping and intercept are
    // hardcoded to www, which is why a non-www install reports visitors and
    // never captures a single lead.
    if (scriptUrl.hostname.toLowerCase() === 'userecapture.com') {
      baseUrl = 'https://www.userecapture.com';
    }
  } catch (e) { return; }

  if (!apiKey) {
    console.warn('[ReCapture] No API key found. Add ?key=YOUR_KEY to the script src.');
    return;
  }

  // ============================================================
  // VISITOR TRACKING — heartbeat + journey events
  // ============================================================
  var VISITOR_ENDPOINT = 'https://www.userecapture.com/api/visitor-ping';
  var VISITOR_EVENT_ENDPOINT = 'https://www.userecapture.com/api/visitor-event';

  var visitorSessionId = null;
  try {
    visitorSessionId = win.sessionStorage.getItem('_rc_visitor_session');
    if (!visitorSessionId) {
      visitorSessionId = 'vs_' + Date.now() + '_' + Math.random().toString(36).substring(2, 10);
      win.sessionStorage.setItem('_rc_visitor_session', visitorSessionId);
    }
  } catch (e) {
    visitorSessionId = 'vs_' + Date.now() + '_' + Math.random().toString(36).substring(2, 10);
  }

  function parseUtmParams() {
    try {
      var params = new URLSearchParams(win.location.search);
      return {
        utm_source: params.get('utm_source'),
        utm_medium: params.get('utm_medium'),
        utm_campaign: params.get('utm_campaign'),
        utm_content: params.get('utm_content'),
        utm_term: params.get('utm_term'),
        gclid: params.get('gclid'),
        fbclid: params.get('fbclid')
      };
    } catch (e) { return {}; }
  }

  var lastActivityAt = Date.now();
  function markActive() { lastActivityAt = Date.now(); }
  doc.addEventListener('mousemove', markActive, { passive: true });
  doc.addEventListener('keydown',  markActive, { passive: true });
  doc.addEventListener('scroll',    markActive, { passive: true });
  doc.addEventListener('touchstart', markActive, { passive: true });

  // After this long with no mouse, key, scroll or touch, stop pinging at all.
  // A background tab keeps setInterval alive indefinitely, so abandoned tabs
  // were pinging every 20 seconds for thirteen days, filling the live visitor
  // panel with people long gone and burning database writes the whole time.
  var IDLE_STOP_MS = 30 * 60 * 1000;

  function sendVisitorPing() {
    if (isExcludedPath()) return;
    if (Date.now() - lastActivityAt > IDLE_STOP_MS) return;
    try {
      var utm = parseUtmParams();
      var isActive = (Date.now() - lastActivityAt) < 60000;
      var payload = JSON.stringify({
        api_key: apiKey,
        session_id: visitorSessionId,
        page_url: win.location.href,
        referrer: doc.referrer || null,
        utm_source: utm.utm_source,
        utm_medium: utm.utm_medium,
        utm_campaign: utm.utm_campaign,
        utm_content: utm.utm_content,
        utm_term: utm.utm_term,
        gclid: utm.gclid,
        fbclid: utm.fbclid,
        is_active: isActive
      });
      fetch(VISITOR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
        mode: 'cors'
      }).then(function (r) {
        return r && r.ok ? r.json() : null;
      }).then(function (j) {
        // Per-client settings ride back on a request we already make.
        if (j && j.predict) {
          PREDICT.enabled = !!j.predict.enabled;
          PREDICT.copy = j.predict.copy || null;
        }
      }).catch(function () { /* silent */ });
    } catch (e) { /* silent */ }
  }

  function sendVisitorEvent(eventType, metadata) {
    if (isExcludedPath()) return;
    try {
      var payload = JSON.stringify({
        api_key: apiKey,
        session_id: visitorSessionId,
        event_type: eventType,
        page_url: win.location.href,
        metadata: metadata || {}
      });
      fetch(VISITOR_EVENT_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
        mode: 'cors'
      }).catch(function () { /* silent */ });
    } catch (e) { /* silent */ }
  }

  // Initial ping + page-view event on script load
  sendVisitorPing();
  sendVisitorEvent('page_view', { title: doc.title, path: win.location.pathname });

  // Heartbeat every 20 seconds
  win.setInterval(sendVisitorPing, 20000);

  // Detect SPA navigation (Next.js, React apps) via History API
  var lastUrl = win.location.href;
  function checkUrlChange() {
    if (win.location.href !== lastUrl) {
      lastUrl = win.location.href;
      sendVisitorPing();
      sendVisitorEvent('page_view', { title: doc.title, path: win.location.pathname });
    }
  }
  var pushState = win.history.pushState;
  var replaceState = win.history.replaceState;
  win.history.pushState = function () { pushState.apply(this, arguments); checkUrlChange(); };
  win.history.replaceState = function () { replaceState.apply(this, arguments); checkUrlChange(); };
  win.addEventListener('popstate', checkUrlChange);
  win.setInterval(checkUrlChange, 3000);

  // Fire on page unload — use sendBeacon which is guaranteed to send even during unload
  function sendOfflineBeacon() {
    try {
      var payload = JSON.stringify({
        api_key: apiKey,
        session_id: visitorSessionId,
        page_url: win.location.href,
        is_active: false,
        mark_offline: true
      });
      if (win.navigator && win.navigator.sendBeacon) {
        var blob = new Blob([payload], { type: 'application/json' });
        win.navigator.sendBeacon(VISITOR_ENDPOINT, blob);
      }
    } catch (e) { /* silent */ }
  }
  win.addEventListener('beforeunload', sendOfflineBeacon);
  win.addEventListener('pagehide', sendOfflineBeacon);

  // Expose for internal use — form_started event fires when user first touches a form
  win.__rcSendVisitorEvent = sendVisitorEvent;

  // ── Leak Map ──────────────────────────────────────────────────────────────
  // A form abandon is only one way an inquiry escapes. On mobile the commonest
  // is a tap on the phone number at a time nobody is there to answer. These
  // carry intent but no identity, so they are intelligence only: they never
  // create a contactable lead and never trigger an outbound message.
  (function () {
    var seen = {};

    function once(key, fn) {
      if (seen[key]) return;
      seen[key] = true;
      fn();
      setTimeout(function () { seen[key] = false; }, 30000);
    }

    doc.addEventListener('click', function (e) {
      try {
        var el = e.target && e.target.closest ? e.target.closest('a[href^="tel:"], a[href^="sms:"], a[href^="mailto:"]') : null;
        if (!el) return;
        var href = el.getAttribute('href') || '';
        var kind = href.indexOf('tel:') === 0 ? 'tel_tap'
                 : href.indexOf('sms:') === 0 ? 'sms_tap'
                 : 'mailto_tap';
        once(kind, function () {
          sendVisitorEvent(kind, {
            // the destination, never anything about the visitor
            target: href.replace(/^(tel|sms|mailto):/, '').slice(0, 40),
            label: (el.textContent || '').trim().slice(0, 60),
            hour: new Date().getHours()
          });
        });
      } catch (err) { /* never break the page for a diagnostic */ }
    }, true);

    // Booking widgets render in an iframe. A blur on the window while an
    // embedded scheduler is on the page is the only reliable signal that
    // somebody interacted with it.
    var BOOKING = 'iframe[src*="calendly"], iframe[src*="cal.com"], iframe[src*="acuity"], iframe[src*="squarespace-scheduling"], iframe[src*="zenoti"], iframe[src*="mindbody"], iframe[src*="boulevard"]';
    var bookingOpened = false;

    win.addEventListener('blur', function () {
      try {
        if (!doc.querySelector(BOOKING)) return;
        if (doc.activeElement && doc.activeElement.tagName === 'IFRAME') {
          bookingOpened = true;
          once('booking_opened', function () {
            sendVisitorEvent('booking_opened', { hour: new Date().getHours() });
          });
        }
      } catch (err) {}
    });

    // If they engaged with the scheduler and then left the page without a form
    // submit, that is a booking they started and did not finish.
    win.addEventListener('pagehide', function () {
      try {
        if (!bookingOpened) return;
        sendVisitorEvent('booking_abandoned', { hour: new Date().getHours() });
      } catch (err) {}
    });
  })();


  // --- EU Geo-Block ---
  // GDPR exposure is real and complex. Until we can afford a full EU compliance
  // review, we don't track EU/UK/Swiss visitors at all. Detection uses a free
  // IP geolocation service. If the call fails, we default to NOT tracking
  // (fail-closed) to be safe.
  var EU_COUNTRIES = [
    'AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE',
    'IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE',
    'GB','UK','CH','IS','LI','NO'  // also block UK, Switzerland, EEA
  ];

  var euBlocked = null; // null = unknown, true = blocked, false = allowed
  var euCheckPromise = null;

  // Timezone is available synchronously and needs no network. Used when the
  // IP lookup fails so we fail closed rather than capturing by default.
  function timezoneLooksEU() {
    try {
      var tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || '');
      if (!tz) return true; // no signal at all -> refuse
      if (tz.indexOf('Europe/') === 0) return true;
      if (tz === 'Atlantic/Reykjavik' || tz === 'Atlantic/Canary' ||
          tz === 'Atlantic/Madeira' || tz === 'Atlantic/Azores' ||
          tz === 'Atlantic/Faroe') return true;
      return false;
    } catch (e) {
      return true; // Intl unavailable -> refuse
    }
  }

  function checkEUStatus() {
    if (euCheckPromise) return euCheckPromise;
    euCheckPromise = new Promise(function (resolve) {
      try {
        var xhr = new XMLHttpRequest();
        xhr.open('GET', 'https://ipapi.co/country/', true);
        xhr.timeout = 6000;
        xhr.onload = function () {
          if (xhr.status === 200) {
            var country = (xhr.responseText || '').trim().toUpperCase();
            euBlocked = EU_COUNTRIES.indexOf(country) !== -1;
          } else {
            // Lookup unavailable. Fall back to the browser timezone rather than
            // capturing by default.
            euBlocked = timezoneLooksEU();
          }
          resolve(euBlocked);
        };
        xhr.onerror = xhr.ontimeout = function () {
          euBlocked = timezoneLooksEU();
          resolve(euBlocked);
        };
        xhr.send();
      } catch (e) {
        euBlocked = timezoneLooksEU();
        resolve(euBlocked);
      }
    });
    return euCheckPromise;
  }

  // --- Cookie Consent Detection ---
  // If a recognized consent platform is present and the user has rejected
  // tracking, we don't capture data. If no platform is detected, we default
  // to tracking (US visitors only -- EU already blocked above).
  function hasTrackingConsent() {
    try {
      // OneTrust
      if (win.OneTrust && typeof win.OneTrust.IsAlertBoxClosed === 'function') {
        if (!win.OneTrust.IsAlertBoxClosed()) return false; // banner still up
        var groups = '';
        try { groups = (win.OnetrustActiveGroups || ''); } catch(e) {}
        // C0004 = targeting/marketing in OneTrust convention
        return groups.indexOf('C0004') !== -1 || groups.indexOf('C0003') !== -1;
      }
      // Cookiebot
      if (win.Cookiebot && win.Cookiebot.consent) {
        return !!(win.Cookiebot.consent.marketing || win.Cookiebot.consent.statistics);
      }
      // CookieYes. Current builds expose getCkyConsent(); older ones exposed
      // cookieYesCategoryStatus(). Try the current API first, fall back after.
      // We accept advertisement or analytics, matching the Cookiebot branch
      // above. Not functional: capturing contact details to follow up and to
      // feed ad platforms is not a functional cookie by any reading.
      if (typeof win.getCkyConsent === 'function') {
        try {
          var cky = win.getCkyConsent();
          if (cky && cky.categories) {
            // Under an opt-in regime an unanswered banner is not consent.
            if (cky.isUserActionCompleted === false) return false;
            return !!(cky.categories.advertisement || cky.categories.analytics);
          }
        } catch (e) {}
      }
      if (typeof win.cookieYesCategoryStatus === 'function') {
        try {
          return !!(win.cookieYesCategoryStatus('advertisement') ||
                    win.cookieYesCategoryStatus('analytics'));
        } catch (e) {}
      }
      // No consent platform detected -> default to allowed (US visitors)
      return true;
    } catch (e) {
      return true; // on error, don't block US visitors
    }
  }

  // Combined gate -- check before EVERY send
  // Resolve the geo check once, on load, and cache it. Waiting on a promise at
  // send time means nothing ever sends on mobile: iOS suspends the page the
  // moment it is hidden, so the callback never runs.
  var euBlocked = null;
  checkEUStatus().then(function (blocked) {
    euBlocked = !!blocked;
  }).catch(function () {
    // If the lookup fails we cannot prove they are outside the EU, so we do not send.
    euBlocked = true;
  });

  function complianceAllows(callback) {
    // Still resolving. Fail closed rather than guess at someone's location.
    if (euBlocked === null) { callback(false); return; }
    if (euBlocked) { callback(false); return; }
    if (!hasTrackingConsent()) { callback(false); return; }
    callback(true);
  }

  // On userecapture.com itself, post same-origin. Everywhere else post to
  // baseUrl, which has been canonicalised to www above.
  var TRACK_URL = (function () {
    try {
      var h = win.location.hostname || '';
      if (/(^|\.)userecapture\.com$/i.test(h)) return win.location.origin + '/api/track';
    } catch (e) {}
    return baseUrl + '/api/track';
  })();
  var HEARTBEAT_MS   = 15000;
  var FIELD_SELECTOR = 'input:not([type=hidden]):not([type=submit]):not([type=button])' +
                       ':not([type=reset]):not([type=image]):not([type=checkbox]):not([type=radio]),' +
                       'textarea,select';

  // --- Helpers ---

  function isLoggedInAdmin() {
    try {
      // Demo pages live on our own domain, so the dashboard auth cookie would
      // otherwise block capture on every demo we run. Always capture there.
      var dp = win.location.pathname || '';
      if (dp.indexOf('/demo-') === 0) return false;
      var cookies = doc.cookie || '';
      // Supabase auth cookie => visitor is logged in to the dashboard (staff/owner)
      return /sb-[\w-]+-auth-token/.test(cookies);
    } catch (e) { return false; }
  }

  // A field no human sees. Bots that fill every input will fill this one.
  var HP_NAME = 'rc_hp_' + Math.random().toString(36).slice(2, 8);
  function plantHoneypot(form) {
    try {
      if (!form || form.querySelector('[data-rc-hp]')) return;
      var wrap = doc.createElement('div');
      wrap.setAttribute('aria-hidden', 'true');
      wrap.style.cssText = 'position:absolute!important;left:-9999px!important;top:-9999px!important;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none;';
      var input = doc.createElement('input');
      input.type = 'text';
      input.name = HP_NAME;
      input.tabIndex = -1;
      // Browsers ignore autocomplete="off" on text inputs and will autofill a
      // hidden field, which flags real people as bots. These three together stop it.
      input.autocomplete = 'new-password';
      input.setAttribute('aria-hidden', 'true');
      input.setAttribute('data-form-type', 'other');
      input.readOnly = true;
      setTimeout(function () { try { input.readOnly = false; } catch (e) {} }, 500);
      input.setAttribute('data-rc-hp', '1');
      wrap.appendChild(input);
      form.appendChild(wrap);
    } catch (e) { /* never break the host page */ }
  }
  function readHoneypot(form) {
    try {
      var el = form && form.querySelector('[data-rc-hp]');
      return el ? el.value : '';
    } catch (e) { return ''; }
  }

  function isValidEmail(s) {
    return typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(s.trim());
  }

  function isValidPhone(s) {
    if (typeof s !== 'string') return false;
    var digits = s.replace(/\D/g, '');
    return digits.length >= 7;
  }

  function genId() {
    try { return crypto.randomUUID(); } catch (e) {}
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  function deviceType() {
    return /Mobile|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'mobile' : 'desktop';
  }

  // Never a person's name, however the word "name" shows up in the label.
  // WooCommerce puts "House number and street name" in the placeholder on
  // billing_address_1, which matched /\bname\b/ and wrote a street address into
  // the name column on a live client account. "Company name (optional)" did the
  // same thing to billing_company.
  var NOT_A_NAME_RE = /address|street|city|town|state|province|country|zip|postal|postcode|county|suite|apt|company|business|organi[sz]ation|user[\-_\s]?name|file[\-_\s]?name|card/i;

  var CLASSIFY = [
    { key: 'email', type: 'email', re: /e[\-_]?mail/i },
    { key: 'phone', type: 'tel',   re: /phone|mobile|cell|tel(?:ephone)?/i },
    { key: 'name',  type: null,    re: /\bname\b|full[\-_\s]?name|first[\-_\s]?name|last[\-_\s]?name/i, not: NOT_A_NAME_RE },
  ];

  // The human wording of a field, for when the markup gives us nothing.
  // Page builders name fields form_fields[field_364cccd] or input_7 and put
  // the only readable words in a <label> or an aria-label. Without this the
  // classifier returns 'other' for every field, named.email stays null, and
  // send() refuses for want of a contact field: a live install that reports
  // visitors and captures nothing, with no error anywhere.
  function labelTextFor(el) {
    try {
      var lab = null;
      if (el.id) {
        var byFor = doc.querySelector('label[for="' + (win.CSS && CSS.escape ? CSS.escape(el.id) : el.id) + '"]');
        if (byFor) lab = byFor.textContent;
      }
      if (!lab && el.closest) {
        var wrap = el.closest('label');
        if (wrap) lab = wrap.textContent;
      }
      if (!lab) lab = el.getAttribute('aria-label');
      if (!lab) {
        var ref = el.getAttribute('aria-labelledby');
        if (ref) {
          var t = doc.getElementById(ref);
          if (t) lab = t.textContent;
        }
      }
      // A long label is prose, not a field name. Cap it so a paragraph of
      // help text cannot drag a field into the wrong class.
      return lab ? String(lab).replace(/\s+/g, ' ').trim().slice(0, 60) : '';
    } catch (e) { return ''; }
  }

  function classifyAgainst(hay) {
    for (var i = 0; i < CLASSIFY.length; i++) {
      var c = CLASSIFY[i];
      if (c.not && c.not.test(hay)) continue;
      if (c.re.test(hay)) return c.key;
    }
    return 'other';
  }

  function classifyField(el) {
    var hay = [
      el.type || '',
      el.name || '',
      el.id   || '',
      el.placeholder || '',
      el.getAttribute('autocomplete') || '',
    ].join(' ');

    // The input type is the strongest signal there is and needs no guessing.
    for (var i = 0; i < CLASSIFY.length; i++) {
      var c = CLASSIFY[i];
      if (c.type && el.type === c.type) return c.key;
    }

    var byAttrs = classifyAgainst(hay);
    if (byAttrs !== 'other') return byAttrs;

    // Fallback only, and only for <input>. A <textarea> labelled "Tell us
    // about your case, and include your email" would otherwise classify as
    // email and store the whole free-text answer, which breaks the promise
    // that free text is never stored, transmitted or forwarded.
    if ((el.tagName || '').toUpperCase() !== 'INPUT') return 'other';

    var label = labelTextFor(el);
    if (!label) return 'other';
    return classifyAgainst(hay + ' ' + label);
  }

  function sendBeacon(url, data) {
    var payload = JSON.stringify(data);
    // sendBeacon survives page unload on iOS where fetch is killed mid-flight.
    try {
      if (navigator.sendBeacon) {
        var blob = new Blob([payload], { type: 'application/json' });
        if (navigator.sendBeacon(url, blob)) return;
      }
    } catch (e) {}
    // Fallback: keepalive fetch, then sync XHR as a last resort
    try {
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
        mode: 'cors'
      }).catch(function () {});
    } catch (e) {
      try {
        var xhr = new XMLHttpRequest();
        xhr.open('POST', url, false);
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.send(payload);
      } catch (e2) {}
    }
  }

  function sendFetch(url, data) {
    try {
      fetch(url, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(data),
      }).catch(function () {});
    } catch (e) {}
  }

  // --- Div-based ("formless") form support ---
  //
  // Every discovery path below used to be querySelectorAll('form'), so a form
  // built as a bare <div> of inputs -- the default in React, Next and Webflow --
  // was invisible to ReCapture and captured nothing at all.

  var VIRTUAL_MAX_FIELDS = 15;   // above this we have climbed into page chrome
  var VIRTUAL_MAX_HOPS   = 10;

  // A div-based form never fires 'submit', so this text is the only thing that
  // tells a finished submission from an abandonment. Miss it and the person
  // who just converted is filed as abandoned and chased with a recovery email.
  // "Free Consultation" and "Request Appointment" are the two that cost real
  // credibility on service-business forms, so the list stays generous.
  var SUBMIT_TEXT_RE = /\b(submit|send|request|book|schedule|apply|subscribe|continue|next|confirm|claim|reserve|get started|get a quote|get my|sign up|contact us|consult|consultation|appointment|estimate|quote|register|enroll|enrol|download|let'?s talk|talk to|speak (?:to|with)|call me|text me|get in touch|check availability|find out)\b/i;
  var NOT_SUBMIT_RE  = /\b(cancel|clear|reset|back|previous|close|dismiss|remove|delete|log ?in|sign ?in|forgot)\b/i;

  function looksLikeSubmit(btn) {
    try {
      var label = ((btn.innerText || btn.textContent || '') + ' ' +
                   (btn.getAttribute && (btn.getAttribute('aria-label') || btn.value || '') || ''))
                  .replace(/\s+/g, ' ').trim();
      if (NOT_SUBMIT_RE.test(label)) return false;   // negatives always win
      // Deliberately NOT treating a bare <button> with no type as a submit.
      // Inside a real <form> the HTML default makes that true, but in a div
      // every nav toggle and accordion is also a typeless <button>: on this
      // very site "Pricing+" and "Resources+" matched. Marking a lead
      // submitted because someone opened a menu would silently cancel their
      // recovery email, which is worse than missing the submit.
      if (btn.getAttribute && btn.getAttribute('type') === 'submit') return true;
      return SUBMIT_TEXT_RE.test(label);
    } catch (e) { return false; }
  }

  function fieldCount(node) {
    try { return node.querySelectorAll(FIELD_SELECTOR).length; } catch (e) { return 0; }
  }

  // Climb from the field and keep the TIGHTEST wrapper that holds the whole
  // cluster. Stop before a parent drags in unrelated inputs (a newsletter box
  // in the footer, a search bar in the header), so two separate widgets never
  // collapse into one lead.
  function virtualContainerFor(el) {
    var node = el.parentElement;
    var best = null, bestCount = 0, hops = 0;
    while (node && node !== doc.body && node !== doc.documentElement && hops < VIRTUAL_MAX_HOPS) {
      var count = fieldCount(node);
      if (count > VIRTUAL_MAX_FIELDS) break;
      // A parent that drags in further inputs once we already hold a cluster is
      // a page wrapper, not this form. Stop before a footer newsletter box and
      // a contact form collapse into a single lead.
      if (bestCount >= 2 && count > bestCount) break;
      // Keep the SMALLEST element at which the field count last grew: that is
      // the tightest node holding the whole cluster. Climbing past it only
      // widens the net (on this site it reached the full page wrapper).
      if (count > bestCount) { best = node; bestCount = count; }
      node = node.parentElement; hops++;
    }
    return best;
  }

  function initVirtualForm(el) {
    try {
      // Already covered by a real form or an existing virtual container.
      for (var i = 0; i < trackers.length; i++) {
        if (trackers[i] && trackers[i].form && trackers[i].form.contains(el)) return;
      }
      var container = virtualContainerFor(el);
      if (!container || container._rcTracked) return;
      if (takesPayment(container)) return;   // same card-field refusal as real forms
      container._rcTracked = true;
      rcdbg('registering div-based form', container.tagName, container.className || '');
      trackers.push(new FormTracker(container, true));
    } catch (e) { /* never break the host page */ }
  }

  // --- FormTracker ---

  var pageSession = genId();
  var trackerCount = 0;

  function FormTracker(form, isVirtual) {
    this.form      = form;
    this.isVirtual = !!isVirtual;
    // Honeypot is injected into real <form> elements only. A div-based form is
    // usually React-managed, and appending a node into a React-owned container
    // can be torn out on the next render or break reconciliation outright. Bot
    // scoring still runs server side, so a virtual form loses the honeypot
    // signal and nothing else. Never risk the host page for a signal.
    if (!this.isVirtual) plantHoneypot(form);
    this.sessionId = pageSession + (trackerCount > 0 ? '_' + trackerCount : '');
    this.startTime = null;
    this.touched   = false;
    this.submitted = false;
    this.named     = { name: null, email: null, phone: null };
    this.lastField      = null;
    this.lastFieldIndex = -1;
    this.filledFields   = [];
    this.nameParts = { first: null, last: null, full: null };
    this.formData  = {};
    trackerCount++;
    this._attach();
  }

  FormTracker.prototype._getFields = function () {
    return Array.from(this.form.querySelectorAll(FIELD_SELECTOR));
  };

  FormTracker.prototype._attach = function () {
    var self = this;

    function onInput(e) {
      if (!e.isTrusted) return; // ignore programmatic events: React state writes, JS-dispatched events, demo animations
      var el = e.target;
      if (!el || !el.matches || !el.matches(FIELD_SELECTOR)) return;
      if (isSensitiveField(el)) return; // never capture passwords, SSN, CVV, etc.
      if (el.closest('[data-recapture="ignore"]')) return; // opt-out for demo/mockup forms
      var val = (el.value || '').trim();

      // Breakpoint: remember the last field they engaged with, even if they typed
      // very little. This is what tells us where a form loses people.
      try {
        var fname = el.name || el.id || (el.getAttribute && el.getAttribute('placeholder')) || null;
        if (fname) {
          self.lastField = fname;
          var fieldsNow = self._getFields();
          self.lastFieldIndex = fieldsNow.indexOf(el);
          if (val.length >= 2 && self.filledFields.indexOf(fname) === -1) {
            self.filledFields.push(fname);
          }
        }
      } catch (e) { /* never break capture for diagnostics */ }

      if (val.length < 2) return; // require real content, not single chars or whitespace
      if (!self.touched) {
        self.touched   = true;
        self.startTime = Date.now();
        // Fire form_started event for visitor journey tracking
        try {
          if (win.__rcSendVisitorEvent) {
            win.__rcSendVisitorEvent('form_started', {
              form_id: self.form.id || null,
              form_name: self.form.name || null,
              page: win.location.pathname
            });
          }
        } catch (e) { /* silent */ }
      }
      var key = el.name || el.id || el.getAttribute('data-name') || el.type;
      // PRIVACY: only store fields we classify as contact info (name/email/phone).
      // Free-text fields (e.g. "describe your legal matter" / symptom boxes) are
      // intentionally NOT stored, transmitted, or forwarded anywhere.
      var type = classifyField(el);
      if (key && type !== 'other') self.formData[key] = val;
      if (type !== 'other' && val) {
        if (type === 'name') {
          // Forms often split first and last. Keep both instead of overwriting.
          // This has to read the label and the placeholder for the same reason
          // classifyField does. On a hashed Elementor form the last-name input
          // is form_fields[field_364cccd]: neither first nor last matched, so
          // both inputs fell through to nameParts.full and the surname
          // overwrote the given name. The lead arrived called "Carter".
          var hay = (
            (el.name || '') + ' ' +
            (el.id || '') + ' ' +
            (el.getAttribute('autocomplete') || '') + ' ' +
            (el.placeholder || '') + ' ' +
            labelTextFor(el)
          ).toLowerCase();
          var isFirst = /first|given|fname/.test(hay);
          var isLast  = /last|family|surname|lname/.test(hay);
          if (isFirst) {
            self.nameParts.first = val;
          } else if (isLast) {
            self.nameParts.last = val;
          } else {
            self.nameParts.full = val;
          }
          // First plus last wins over a loose "full" match. A later field that
          // looks name-ish must never overwrite a name we already assembled
          // correctly from dedicated first and last inputs.
          var assembled = [self.nameParts.first, self.nameParts.last].filter(Boolean).join(' ');
          self.named.name = assembled || self.nameParts.full || val;
        } else {
          self.named[type] = val;
        }
      }
    }

    this.form.addEventListener('input',  onInput);
    this.form.addEventListener('change', onInput);

    this.form.addEventListener('submit', function () {
      self.submitted = true;
      self.send(false);
    });

    // A div-based form never fires 'submit'. Without this, every completed
    // div-form submission would be recorded as an abandonment and the client
    // would be chased for a lead they already have. Detect the submit click.
    if (this.isVirtual) {
      this.form.addEventListener('click', function (e) {
        if (!e.isTrusted) return;
        try {
          var btn = e.target && e.target.closest
            ? e.target.closest('button,[type=submit],[role=button],a[href="#"]')
            : null;
          if (!btn) return;
          if (!looksLikeSubmit(btn)) return;
          self.submitted = true;
          self.send(false);
        } catch (err) { /* never break the host page */ }
      }, true);
    }
  };

  FormTracker.prototype.payload = function () {
    var fields    = this._getFields();
    var completed = fields.filter(function (f) { return (f.value || '').trim().length >= 2; }).length;
    // Skip own-domain emails (autofilled staff/dogfood addresses)
    var ownDomain = win.location.hostname.replace(/^www\./, '').toLowerCase();
    if (this.named.email && this.named.email.toLowerCase().split('@')[1] === ownDomain) {
      this.named.email = null;
    }
    return {
      api_key:          apiKey,
      session_id:       this.sessionId,
      visitor_session_id: (typeof visitorSessionId !== 'undefined' ? visitorSessionId : null),
      hp:               (function () { try { return readHoneypot(this && this.form); } catch (e) { return ''; } }).call(this),
      name:             this.named.name,
      email:            this.named.email,
      phone:            this.named.phone,
      fields_completed: completed,

      // Breakpoint diagnostics. Field names and positions only, never values.
      bp: (function () {
        try {
          var real = fields.filter(function (f) {
            // never report our own honeypot as one of their fields
            return !(f.hasAttribute && f.hasAttribute('data-rc-hp'));
          });
          var order = real.map(function (f) {
            return f.name || f.id || (f.getAttribute && f.getAttribute('placeholder')) || null;
          }).filter(Boolean);

          // The human wording of each field, so a follow-up message can ask the
          // question the way the form asked it rather than saying "matterType".
          var labels = real.map(function (f) {
            try {
              var lab = null;
              if (f.id) {
                var el = doc.querySelector('label[for="' + f.id + '"]');
                if (el) lab = el.textContent;
              }
              if (!lab && f.closest) {
                var wrap = f.closest('label');
                if (wrap) lab = wrap.textContent;
              }
              if (!lab) lab = f.getAttribute('aria-label') || f.getAttribute('placeholder');
              return lab ? String(lab).replace(/\s+/g, ' ').trim().slice(0, 60) : null;
            } catch (e) { return null; }
          });
          return {
            field_order: order,
            field_labels: labels,
            filled_fields: (this.filledFields || []).slice(0, 40),
            last_field: this.lastField || null,
            last_field_index: typeof this.lastFieldIndex === 'number' ? this.lastFieldIndex : -1,
            form_id: this.form.id || this.form.getAttribute('name') || null,
            submitted: !!this.submitted,
          };
        } catch (e) { return null; }
      }).call(this),
      total_fields:     fields.length,
      time_on_form:     this.startTime ? Math.round((Date.now() - this.startTime) / 1000) : 0,
      device_type:      deviceType(),
      form_data:        this.formData,
    };
  };

  var RC_DEBUG = false;
  try { RC_DEBUG = /[?&]rcdebug=1/.test(win.location.search) || !!win.__RC_DEBUG; } catch (e) {}
  function rcdbg() {
    if (!RC_DEBUG) return;
    try { console.log.apply(console, ['[RC]'].concat([].slice.call(arguments))); } catch (e) {}
  }

  FormTracker.prototype.send = function (useBeacon) {
    if (!this.touched) { rcdbg('skip: form never touched'); return; }
    if (isExcludedPath()) { rcdbg('skip: excluded path'); return; }
    if (isLoggedInAdmin()) { rcdbg('skip: dashboard auth cookie present'); return; } // staff/owner is logged in to dashboard — skip tracking on marketing pages
    var now = Date.now();
    if (this._lastSendAt && (now - this._lastSendAt) < 5000) { rcdbg('skip: throttled, last send', now - this._lastSendAt, 'ms ago'); return; }
    this._lastSendAt = now;
    var data = this.payload();
    // Validate captured contact fields — reject junk (partial emails, short phone digits)
    if (!isValidEmail(data.email)) data.email = null;
    if (!isValidPhone(data.phone)) data.phone = null;
    // Require at least one CONTACTABLE field to fire an alert (name alone isn't actionable)
    if (!data.email && !data.phone) { rcdbg('skip: no valid email or phone. raw named =', JSON.stringify(this.named)); return; }
    rcdbg('SENDING to', TRACK_URL, '| email:', data.email, '| phone:', data.phone);
    if (useBeacon) {
      sendBeacon(TRACK_URL, data);
    } else {
      sendFetch(TRACK_URL, data);
    }
  };

  // --- Registry ---

  var trackers = [];
  try {
    if (RC_DEBUG) {
      win.__rc = {
        trackers: trackers,
        euBlocked: function () { return euBlocked; },
        consent: function () { return hasTrackingConsent(); },
        trackUrl: TRACK_URL
      };
      rcdbg('debug mode on. endpoint =', TRACK_URL);
    }
  } catch (e) {}

  function takesPayment(form) {
    try {
      var els = form.querySelectorAll('input,select,textarea');
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        var hay = ((el.name || '') + ' ' + (el.id || '') + ' ' +
                   (el.placeholder || '') + ' ' + (el.getAttribute('autocomplete') || ''));
        if (PAYMENT_FIELD_RE.test(hay)) return true;
      }
    } catch (e) {}
    return false;
  }

  function initForm(form) {
    if (form._rcTracked) return;
    form._rcTracked = true;
    // Path matching is not enough. A checkout can live at any URL, so refuse any
    // form carrying card fields wherever it sits.
    if (takesPayment(form)) return;
    trackers.push(new FormTracker(form));
  }

  function sendAll(useBeacon) {
    complianceAllows(function (allowed) {
      if (!allowed) { rcdbg('BLOCKED by compliance gate. euBlocked =', euBlocked, '| consent =', hasTrackingConsent()); return; }
      rcdbg('compliance gate passed, trying', trackers.length, 'tracker(s)');
      trackers.forEach(function (t) { t.send(useBeacon); });
    });
  }

  // --- Init existing forms ---

  doc.querySelectorAll('form').forEach(initForm);

  // Re-scan repeatedly: SPA frameworks (Next.js/React) may hydrate forms after
  // this script runs, and MutationObserver misses in-place hydration.
  function rescanForms() {
    try { doc.querySelectorAll('form').forEach(initForm); } catch (e) {}
  }
  if (doc.readyState !== 'complete') {
    win.addEventListener('load', rescanForms);
  }
  setTimeout(rescanForms, 300);
  setTimeout(rescanForms, 1000);
  setTimeout(rescanForms, 2500);
  win.setInterval(rescanForms, 5000);

  if (win.MutationObserver) {
    var observer = new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        m.addedNodes.forEach(function (node) {
          if (node.nodeType !== 1) return;
          if (node.tagName === 'FORM') { initForm(node); return; }
          if (node.querySelectorAll) {
            node.querySelectorAll('form').forEach(initForm);
          }
        });
      });
    });
    observer.observe(doc.body || doc.documentElement, { childList: true, subtree: true });
  }

  // Document-level fallback: if a form was never registered (SPA hydration
  // timing, shadow DOM, late render), register it the moment a user types in it.
  doc.addEventListener('input', function (e) {
    try {
      var el = e.target;
      if (!el || !el.matches || !el.matches(FIELD_SELECTOR)) return;
      var f = el.form || (el.closest && el.closest('form'));
      if (f) {
        if (!f._rcTracked) initForm(f);
        return;
      }
      // No <form> ancestor at all: a div-based form. Register it lazily, on the
      // first real keystroke, so we never guess at inert markup.
      initVirtualForm(el);
    } catch (err) {}
  }, true);

  // --- Exit-intent detection ---
  // Fires when mouse moves toward top of viewport (toward browser chrome)
  // Captures lead data BEFORE tab is closed -- desktop only
  var exitIntentFired = false;
  doc.addEventListener('mousemove', function (e) {
    if (exitIntentFired) return;
    if (isExcludedPath()) return;
    if (e.clientY < 20) {
      exitIntentFired = true;
      sendAll(false);
      setTimeout(function () { exitIntentFired = false; }, 3000);
    }
  });

  // --- Abandon detection ---

  // beforeunload: user navigates away or closes tab
  win.addEventListener('beforeunload', function () { sendAll(true); });

  // visibilitychange: tab hidden -- critical for mobile
  doc.addEventListener('visibilitychange', function () {
    if (doc.visibilityState === 'hidden') sendAll(true);
  });

  // iOS fires pagehide reliably where beforeunload does not
  win.addEventListener('pagehide', function () { sendAll(true); });

  // Heartbeat -- saves data even if unload events fail
  setInterval(function () { sendAll(false); }, HEARTBEAT_MS);

  // ---------------------------------------------------------------------------
  // Predict and intercept
  // Watches the signals that precede abandonment and offers an easier path
  // before the person leaves. Renders in a shadow root so nothing of ours can
  // touch the host page and nothing of theirs can touch us.
  // ---------------------------------------------------------------------------

  var PREDICT = { enabled: false, copy: null };
  var pageLoadedAt = Date.now();
  var INTERCEPT_ENDPOINT = 'https://www.userecapture.com/api/intercept';

  var interceptShown = false;      // once per session, full stop
  var interceptHost = null;
  var idleTimer = null;

  function predictState() {
    // Pull the live numbers off whichever tracked form has the most progress.
    var best = null;
    for (var i = 0; i < trackers.length; i++) {
      var t = trackers[i];
      if (!t || t.submitted) continue;
      var done = 0, total = 0, lastLabel = null;
      try {
        var fields = t._getFields ? t._getFields() : [];
        for (var j = 0; j < fields.length; j++) {
          var f = fields[j];
          if (!f || f.type === 'hidden') continue;
          total++;
          var v = (f.value || '').trim();
          if (v) { done++; lastLabel = f.name || f.id || null; }
        }
      } catch (e) { continue; }
      if (!best || done > best.done) {
        best = { done: done, total: total, lastLabel: lastLabel, tracker: t };
      }
    }
    return best;
  }

  function canIntercept() {
    if (!PREDICT.enabled) return false;
    // The same gate the capture path uses. Without it an EU visitor could be
    // shown the card, hand over a phone number, be told someone will be in
    // touch, and have that number silently discarded by complianceAllows.
    var complianceOk = false;
    try { complianceAllows(function (allowed) { complianceOk = allowed; }); }
    catch (e) { complianceOk = false; }
    if (!complianceOk) return false;
    if (interceptShown) return false;
    if (isExcludedPath()) return false;
    if (isLoggedInAdmin && isLoggedInAdmin()) return false;
    var st = predictState();
    if (!st) return false;
    if (st.done < 2) return false;                       // not invested yet
    if (Date.now() - pageLoadedAt < 8000) return false;  // just arrived
    return st;
  }

  function sendInterceptEvent(event, reason, st) {
    try {
      fetch(INTERCEPT_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        mode: 'cors',
        body: JSON.stringify({
          api_key: apiKey,
          session_id: (st && st.tracker && st.tracker.sessionId) || null,
          visitor_session_id: visitorSessionId,
          event: event,
          trigger_reason: reason || null,
          field_at: (st && st.lastLabel) || null,
          fields_completed: (st && st.done) || null,
          device_type: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'mobile' : 'desktop',
          page_url: win.location.href
        })
      }).catch(function () {});
    } catch (e) {}
  }

  function closeIntercept(engaged, reason, st) {
    // Send first, then tear down. Ordering it the other way left the send
    // happening after the element it belongs to was already gone.
    sendInterceptEvent(engaged ? 'engaged' : 'dismissed', reason, st);
    if (interceptHost && interceptHost.parentNode) {
      interceptHost.parentNode.removeChild(interceptHost);
    }
    interceptHost = null;
  }

  function showIntercept(reason) {
    var st = canIntercept();
    if (!st) return;
    interceptShown = true;

    var copy = PREDICT.copy || {};
    var head = copy.headline || 'Short on time?';
    var bodyText = copy.body || 'Leave your number and we will pick this up from here.';
    var cta = copy.cta || 'Send it';
    var thanks = copy.thanks || 'Got it. Someone will be in touch shortly.';

    interceptHost = doc.createElement('div');
    interceptHost.setAttribute('data-rc-intercept', '');
    interceptHost.style.cssText = 'all:initial;position:fixed;z-index:2147483000;';
    var root = interceptHost.attachShadow ? interceptHost.attachShadow({ mode: 'closed' }) : null;
    if (!root) { interceptShown = false; interceptHost = null; return; }

    var wrap = doc.createElement('div');
    wrap.innerHTML =
      '<style>' +
      ':host,*{box-sizing:border-box}' +
      '.s{position:fixed;right:20px;bottom:20px;width:302px;max-width:calc(100vw - 32px);' +
        'padding:2px;border-radius:13px;overflow:hidden;isolation:isolate;' +
        'background:rgba(255,255,255,0.10);' +
        'box-shadow:0 12px 40px rgba(0,0,0,0.45),0 0 20px rgba(255,107,53,0.20);' +
        'animation:in .3s cubic-bezier(.34,1.26,.52,1) both,halo 1.7s ease-in-out infinite}' +
      '@media(max-width:520px){.s{left:16px;right:16px;bottom:16px;width:auto}}' +
      '.s::before{content:"";position:absolute;inset:0;z-index:0;background:#ff6b35;' +
        'animation:throb 1.7s ease-in-out infinite}' +
      '.c{position:relative;z-index:1;background:#121212;color:#fff;border-radius:11px;' +
        'padding:16px 16px 14px;' +
        'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}' +
      '@keyframes in{from{opacity:0;transform:translateY(16px) scale(.96)}to{opacity:1;transform:none}}' +
      '@keyframes throb{0%,100%{opacity:.3}50%{opacity:1}}' +
      '@keyframes halo{0%,100%{box-shadow:0 12px 40px rgba(0,0,0,.45),0 0 8px 0 rgba(255,107,53,.12)}50%{box-shadow:0 12px 40px rgba(0,0,0,.45),0 0 32px 7px rgba(255,107,53,.55)}}' +
      '@media(prefers-reduced-motion:reduce){.s{animation:none}.s::before{animation:none;background:#ff6b35;opacity:.5}}' +
      '.h{font-size:15px;font-weight:650;letter-spacing:-.01em;margin:0 22px 4px 0}' +
      '.b{font-size:13px;line-height:1.5;color:#a0a0a0;margin:0 0 12px}' +
      '.r{display:flex;gap:8px}' +
      'input{flex:1;min-width:0;height:38px;padding:0 10px;font-size:14px;font-family:inherit;' +
        'color:#fff;background:#1c1c1c;border:1px solid rgba(255,255,255,0.14);border-radius:8px;outline:none}' +
      'input:focus{border-color:#ff6b35}' +
      'button.s2{height:38px;padding:0 14px;font-size:13px;font-weight:650;font-family:inherit;' +
        'color:#fff;background:#ff6b35;border:0;border-radius:8px;cursor:pointer;white-space:nowrap}' +
      'button.x{position:absolute;top:10px;right:10px;width:24px;height:24px;padding:0;line-height:1;' +
        'font-size:16px;color:#777;background:none;border:0;cursor:pointer;font-family:inherit;z-index:2}' +
      'button.x:hover{color:#fff}' +
      '.ok{font-size:13px;line-height:1.5;color:#a0a0a0;margin:0}' +
      '</style>' +
      '<div class="s"><div class="c" role="dialog" aria-label="Finish your enquiry">' +
        '<button class="x" aria-label="Close">\u00d7</button>' +
        '<p class="h"></p>' +
        '<p class="b"></p>' +
        '<div class="r">' +
          '<input type="tel" inputmode="tel" autocomplete="tel" placeholder="Your phone number" aria-label="Your phone number">' +
          '<button class="s2"></button>' +
        '</div>' +
      '</div></div>';
    root.appendChild(wrap);

    // textContent, never innerHTML, so client copy cannot inject markup
    var card = root.querySelector('.c');
    root.querySelector('.h').textContent = head;
    root.querySelector('.b').textContent = bodyText;
    root.querySelector('.s2').textContent = cta;

    doc.body.appendChild(interceptHost);
    sendInterceptEvent('shown', reason, st);

    root.querySelector('.x').addEventListener('click', function () {
      closeIntercept(false, reason, st);
    });

    root.querySelector('.s2').addEventListener('click', function () {
      var val = (root.querySelector('input').value || '').trim();
      if (val.replace(/\D/g, '').length < 7) {
        root.querySelector('input').focus();
        return;
      }
      // Put it on the host form so it captures exactly like anything they typed.
      try {
        var f = st.tracker && (st.tracker.form || st.tracker.el || st.tracker.formEl);
        if (f) {
          var tel = f.querySelector('input[type=tel], input[name*=phone i], input[id*=phone i]');
          if (tel && !(tel.value || '').trim()) {
            tel.value = val;
            tel.dispatchEvent(new Event('input', { bubbles: true }));
            tel.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
      } catch (e) {}
      try { sendAll(false); } catch (e) {}
      card.innerHTML = '';
      var p = doc.createElement('p');
      p.className = 'ok';
      p.textContent = thanks;
      card.appendChild(p);
      sendInterceptEvent('engaged', reason, st);
      setTimeout(function () {
        if (interceptHost && interceptHost.parentNode) {
          interceptHost.parentNode.removeChild(interceptHost);
          interceptHost = null;
        }
      }, 3200);
    });
  }

  // Idle inside a form is the main trigger. Reset on every keystroke.
  doc.addEventListener('input', function (e) {
    try {
      var el = e.target;
      if (!el || !el.form) return;
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(function () { showIntercept('idle'); }, 12000);
    } catch (err) {}
  }, true);


  // Predictive exit: fire on upward velocity, not on arrival at the top edge.
  // By the time the cursor is 20px from the chrome the decision is already made,
  // so we watch how fast they are heading up there instead.
  var exY = null, exT = 0, exArmed = true;
  doc.addEventListener('mousemove', function (e) {
    if (!exArmed) return;
    var now = Date.now();
    if (exY !== null && now > exT) {
      var vy = (e.clientY - exY) / (now - exT);   // px per ms; negative is upward
      if (vy < -0.35 && e.clientY < 180) {
        exArmed = false;
        setTimeout(function () { exArmed = true; }, 4000);
        try { showIntercept('exit_intent'); } catch (err) {}
      }
    }
    exY = e.clientY; exT = now;
  }, { passive: true });

  // --- Public API ---
  win.ReCapture = {
    flush:    function () { sendAll(false); },
    trackers: trackers,
  };

}(window, document));
