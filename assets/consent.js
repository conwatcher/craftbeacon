/* ============================================================
   CraftBeacon — consent for Google Analytics and the Meta Pixel

   Loaded in <head>, as a plain (not async) script, BEFORE each page's
   GA and Meta code, on every public page that loads either one.
   First-party file, so it needs no new CSP origin. Not loaded by
   dashboard.html, login.html or 404.html, which load neither provider.

   Who is asked:
     Visitors whose browser time zone is in Europe (see GATED_ZONES)
     and who have no stored choice see an Accept / Decline banner.
     Until they accept, nothing is sent to Google or Meta. Everyone
     else behaves exactly as before, unless they chose Decline through
     "Cookie settings", which is then honoured on every page.

   LIMITATION: region detection is best effort and client side only.
   It reads the time zone the browser reports
   (Intl.DateTimeFormat().resolvedOptions().timeZone). A European
   visitor whose device is set to a non-European time zone, or who
   uses a VPN with a different zone, is not asked; a non-European
   visitor set to a European zone is. There is no IP lookup and no
   third-party consent service.

   How each provider is held, using the platforms' own mechanisms,
   so the pages' existing gtag() / fbq() calls need no changes:
     Google Analytics: window['ga-disable-<ID>'] = true (Google's
       documented switch: GA sends nothing while it is set) plus
       gtag('consent', 'default', {...denied}). On Accept the switch
       is cleared, consent is updated to granted and the page view
       is sent.
     Meta Pixel: fbq('consent', 'revoke') before the page's
       fbq('init'). Meta's own fbevents.js is not even downloaded
       until Accept; the page's fbq() calls wait in Meta's standard
       queue and are sent, with fbq('consent', 'grant'), on Accept.

   The choice is stored in localStorage as cb_consent = "granted" or
   "denied". window.cbOpenConsent() reopens the banner; any element
   with a data-cb-consent-open attribute (the footer's and the
   privacy page's "Cookie settings" links) does the same.
   ============================================================ */
(function () {
  'use strict';

  var GA_ID = 'G-FRZ967M5K9';
  var STORE_KEY = 'cb_consent';
  var FBEVENTS = 'https://connect.facebook.net/en_US/fbevents.js';
  var w = window, d = document;

  // Europe/* covers the EU, EEA, UK and Switzerland (and the rest of
  // Europe). Plus the EU/EEA places whose zones sit outside Europe/*:
  // Iceland, the Canaries, Madeira, the Azores, the Faroes, Svalbard,
  // Cyprus, and the EU's overseas regions (Réunion, Mayotte,
  // Martinique, Guadeloupe, French Guiana, Saint-Martin).
  var GATED_ZONES = [
    'Atlantic/Reykjavik', 'Atlantic/Canary', 'Atlantic/Madeira', 'Atlantic/Azores',
    'Atlantic/Faroe', 'Atlantic/Faeroe', 'Arctic/Longyearbyen',
    'Asia/Nicosia', 'Asia/Famagusta',
    'Indian/Reunion', 'Indian/Mayotte', 'America/Martinique', 'America/Guadeloupe',
    'America/Cayenne', 'America/Marigot'
  ];

  function timeZone() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; }
  }
  function isGatedRegion() {
    var tz = timeZone();
    return tz.indexOf('Europe/') === 0 || GATED_ZONES.indexOf(tz) !== -1;
  }
  function readChoice() {
    try {
      var v = w.localStorage.getItem(STORE_KEY);
      return (v === 'granted' || v === 'denied') ? v : null;
    } catch (e) { return null; }
  }
  function saveChoice(v) {
    try { w.localStorage.setItem(STORE_KEY, v); } catch (e) { /* storage blocked: choice lasts this page only */ }
  }

  var choice = readChoice();
  var gated = isGatedRegion();

  // Same region test, used by the free tools: where it is true, The Beacon Brief
  // sign-up is offered and not required. To require it everywhere, set this to false.
  w.cbSignupOptional = gated;
  var holding = choice === 'denied' || (choice === null && gated);

  /* ── Google Analytics ── */
  w.dataLayer = w.dataLayer || [];
  function gtag() { w.dataLayer.push(arguments); }   // same queue the page's gtag() uses
  function gaConsent(value) {
    return { analytics_storage: value, ad_storage: value, ad_user_data: value, ad_personalization: value };
  }
  if (holding) w['ga-disable-' + GA_ID] = true;      // must be set before any gtag() call
  gtag('consent', 'default', gaConsent(holding ? 'denied' : 'granted'));

  /* ── Meta Pixel ── */
  if (holding) {
    if (!w.fbq) {
      // Meta's base-code queue, without loading fbevents.js. The page's own
      // Pixel snippet sees fbq already exists and stops, so it doesn't load
      // the script either; its init/track calls queue here until Accept.
      var n = w.fbq = function () {
        if (n.callMethod) n.callMethod.apply(n, arguments); else n.queue.push(arguments);
      };
      if (!w._fbq) w._fbq = n;
      n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
    }
    w.fbq('consent', 'revoke');
  }

  function metaScriptPresent() {
    return !!d.querySelector('script[src="' + FBEVENTS + '"]');
  }
  function metaWasInitialised() {
    var q = (w.fbq && w.fbq.queue) || [];
    for (var i = 0; i < q.length; i++) if (q[i] && q[i][0] === 'init') return true;
    return !!(w.fbq && w.fbq.callMethod);           // fbevents.js already running
  }

  /* ── Applying a choice ── */
  function grant() {
    var wasHolding = holding;
    holding = false;
    w['ga-disable-' + GA_ID] = false;
    gtag('consent', 'update', gaConsent('granted'));
    // The page view was muted when the page loaded, so send it now.
    if (wasHolding && typeof w.gtag === 'function') w.gtag('event', 'page_view');

    if (w.fbq) {
      if (!w.fbq.callMethod && w.fbq.queue) {
        // fbevents.js hasn't run yet, so nothing has been sent. Tested Dec 2026:
        // Meta drops (does not hold) events tracked while consent is revoked,
        // even if 'grant' follows in the same queue. Take the queued 'revoke'
        // out so the page's PageView / Purchase / Lead go out now that the
        // visitor has accepted.
        w.fbq.queue = w.fbq.queue.filter(function (args) {
          return !(args && args[0] === 'consent' && args[1] === 'revoke');
        });
      }
      w.fbq('consent', 'grant');
      // Load Meta's script now if this page uses the Pixel and it isn't loaded.
      if (metaWasInitialised() && !metaScriptPresent()) {
        var s = d.createElement('script');
        s.async = true;
        s.src = FBEVENTS;
        d.head.appendChild(s);
      }
    }
  }

  function deny() {
    holding = true;
    w['ga-disable-' + GA_ID] = true;
    gtag('consent', 'update', gaConsent('denied'));
    if (w.fbq) w.fbq('consent', 'revoke');
    clearTrackingCookies();
  }

  // Remove GA (_ga, _ga_<ID>, _gid) and Meta (_fbp, _fbc) cookies already set
  // on this site, for anyone who declines after having accepted.
  function clearTrackingCookies() {
    var names = (d.cookie || '').split(';');
    var host = location.hostname;
    var domains = ['', host, '.' + host, '.' + host.replace(/^www\./, '')];
    for (var i = 0; i < names.length; i++) {
      var name = names[i].split('=')[0].replace(/^\s+|\s+$/g, '');
      if (!/^(_ga|_gid|_fbp|_fbc)/.test(name)) continue;
      for (var j = 0; j < domains.length; j++) {
        d.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (domains[j] ? '; domain=' + domains[j] : '');
      }
    }
  }

  /* ── Banner ── */
  var banner = null, returnFocusTo = null, cssRequested = false;

  function loadCss(done) {
    if (cssRequested) { done(); return; }
    cssRequested = true;
    var link = d.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/assets/consent.css';
    var called = false;
    function once() { if (!called) { called = true; done(); } }
    link.onload = once;
    link.onerror = once;
    setTimeout(once, 2500);                         // never wait forever for the styles
    d.head.appendChild(link);
  }

  function buildBanner() {
    var el = d.createElement('div');
    el.id = 'cb-consent';
    el.className = 'cb-consent';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-labelledby', 'cb-consent-title');
    el.setAttribute('aria-describedby', 'cb-consent-text');
    el.hidden = true;
    el.innerHTML =
      '<p class="cb-consent-title" id="cb-consent-title">Cookies on CraftBeacon</p>' +
      '<p class="cb-consent-text" id="cb-consent-text">CraftBeacon would like to use Google Analytics and ' +
        'Meta’s ad measurement to learn how visitors find and use the site. Neither one reads your ' +
        'manuscript or your coaching conversations. ' +
        '<a href="/privacy.html#cookies">Cookie details</a></p>' +
      '<p class="cb-consent-current" id="cb-consent-current" hidden></p>' +
      '<div class="cb-consent-actions">' +
        '<button type="button" class="cb-consent-btn" data-choice="granted">Accept</button>' +
        '<button type="button" class="cb-consent-btn" data-choice="denied">Decline</button>' +
      '</div>';
    el.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-choice]') : null;
      if (!btn) return;
      var v = btn.getAttribute('data-choice');
      saveChoice(v);
      choice = v;
      if (v === 'granted') grant(); else deny();
      closeBanner();
    });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeBanner();         // closes for now; asks again next page
    });
    // First in the page, so keyboard and screen-reader users reach it first.
    d.body.insertBefore(el, d.body.firstChild);
    return el;
  }

  function openBanner(fromUser) {
    if (!d.body) return;
    if (!banner) banner = buildBanner();
    var current = d.getElementById('cb-consent-current');
    if (fromUser) {
      current.textContent = 'Current setting: ' +
        (choice === 'granted' ? 'accepted' : choice === 'denied' ? 'declined' : 'not chosen yet') + '.';
      current.hidden = false;
      returnFocusTo = d.activeElement;
    } else {
      current.hidden = true;
      returnFocusTo = null;
    }
    loadCss(function () {
      banner.hidden = false;
      // Only move focus when the visitor asked for the banner; an automatic
      // banner doesn't steal focus from the page. Never traps focus.
      if (fromUser) banner.querySelector('[data-choice]').focus();
    });
  }

  function closeBanner() {
    if (!banner) return;
    banner.hidden = true;
    if (returnFocusTo && returnFocusTo.focus) returnFocusTo.focus();
    returnFocusTo = null;
  }

  w.cbOpenConsent = function () { openBanner(true); };

  function onReady() {
    // "Cookie settings" links: open the banner instead of following the link.
    // Wired here, not with onclick="", because some pages' CSP forbids inline script.
    var links = d.querySelectorAll('[data-cb-consent-open]');
    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener('click', function (e) { e.preventDefault(); openBanner(true); });
    }
    if (choice === null && gated) openBanner(false);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', onReady);
  else onReady();
})();
