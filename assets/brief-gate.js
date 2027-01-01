/* The Beacon Brief sign-up on the free browser tools (codes.html, print-setup.html).

   What it does: shows one short sign-up card, sends the email address to the
   craftbeacon-tools Worker (POST /join), then opens the tool. Nothing the author
   types into a tool is ever sent.

   Rules it keeps:
     - One sign-up opens every free browser tool on this device. (Safari can clear a
       site's storage after a week away. The card then shows again, and the same
       email changes nothing on the list.)
     - Leaving the list never closes a tool again.
     - Right after signing up there is a one-tap "Leave the list" button.
     - If the sign-up can't be reached, the tool opens anyway. Our problem, not theirs.
     - In the EU, the UK and nearby (window.cbSignupOptional, set by consent.js)
       the sign-up is offered and can be skipped.

   Stored on the device under cb_brief: "open", plus the leave code while there is
   one. No email address is stored. */
(function () {
  'use strict';

  var WORKER = 'https://craftbeacon-tools.conwatcher.workers.dev';
  var KEY = 'cb_brief', LEAVE_KEY = 'cb_brief_leave';
  var memory = {};   // used when the browser blocks storage

  function read(k) { try { return window.localStorage.getItem(k) || memory[k] || null; } catch (e) { return memory[k] || null; } }
  function write(k, v) {
    memory[k] = v;
    try { if (v === null) window.localStorage.removeItem(k); else window.localStorage.setItem(k, v); } catch (e) { /* this visit only */ }
  }

  // A signed-in member's address, to save them typing it. Read from this
  // browser's own sign-in; nothing is sent until they press the button.
  function memberEmail() {
    try {
      var s = JSON.parse(window.localStorage.getItem('sb-hnhpyvvfagtkcclghikh-auth-token') || 'null');
      return (s && s.user && s.user.email) || '';
    } catch (e) { return ''; }
  }

  function post(path, body) {
    return fetch(WORKER + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { return { status: r.status, data: d }; });
    });
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function track(name, tool) {
    try { if (window.gtag) window.gtag('event', name, { source: tool }); } catch (e) { /* never blocks the page */ }
  }

  /* opts: tool ('codes' | 'print'), holder (element the card goes in), onOpen (called once, when the tool opens) */
  window.cbBriefGate = function (opts) {
    var optional = !!window.cbSignupOptional;
    var open = read(KEY) === 'open';
    var holder = opts.holder;

    // The line in the page header, which reads differently where sign-up is optional.
    var line = document.querySelector('[data-brief-optional]');
    if (line && optional) line.textContent = line.getAttribute('data-brief-optional');

    function openTool() {
      write(KEY, 'open');
      if (open) return;
      open = true;
      if (opts.onOpen) opts.onOpen();
    }

    /* ── After signing up: one line and one button ── */
    function showStatus(message) {
      holder.textContent = '';
      var code = read(LEAVE_KEY);
      if (!message && !code) { holder.hidden = true; return; }
      holder.hidden = false;
      var box = el('div', 'brief-status');
      var text = el('p', null, message || 'You’re signed up for The Beacon Brief. Not for you? Leaving takes one tap, and this tool stays open.');
      text.setAttribute('role', 'status');
      text.tabIndex = -1;
      box.appendChild(text);
      if (code) {
        var leave = el('button', 'brief-btn-quiet', 'Leave the list');
        leave.type = 'button';
        leave.addEventListener('click', function () {
          leave.disabled = true;
          post('/leave', { code: code }).then(function (r) {
            if (r.status !== 200) throw new Error('leave ' + r.status);
            write(LEAVE_KEY, null);
            track('newsletter_left_now', opts.tool);
            showStatus('Done. You’re off the list, and this tool stays open.');
          }).catch(function () {
            leave.disabled = false;
            text.textContent = 'That didn’t go through. Try once more, or use the Unsubscribe link in any email from us.';
          });
        });
        box.appendChild(leave);
      }
      holder.appendChild(box);
      return text;
    }

    /* ── The sign-up card ── */
    function showCard() {
      holder.textContent = '';
      holder.hidden = false;
      var form = el('form', 'brief-card');
      form.noValidate = true;

      form.appendChild(el('h3', null, optional ? 'The Beacon Brief' : 'Free with The Beacon Brief'));
      form.appendChild(el('p', 'brief-text', optional
        ? 'This tool is free. If you’d like, sign up here for our newsletter for authors: one craft or publishing topic, every other week.'
        : 'This tool is free when you sign up for our newsletter for authors: one craft or publishing topic, every other week. You sign up once, and it opens all our free browser tools on this device.'));

      var field = el('div', 'field');
      var label = el('label', 'field-label', 'Email address');
      label.htmlFor = 'briefEmail';
      var email = el('input');
      email.type = 'text'; email.id = 'briefEmail'; email.autocomplete = 'email';
      email.inputMode = 'email'; email.autocapitalize = 'off'; email.spellcheck = false;
      email.value = memberEmail();
      field.appendChild(label); field.appendChild(email);
      form.appendChild(field);

      var checkRow = el('label', 'field-check');
      var check = el('input');
      check.type = 'checkbox'; check.id = 'briefConsent';
      checkRow.appendChild(check);
      checkRow.appendChild(el('span', null, optional
        ? 'Send me The Beacon Brief, the CraftBeacon newsletter. I can unsubscribe at any time.'
        : 'I understand that using this tool subscribes me to The Beacon Brief, the CraftBeacon newsletter, and that I can unsubscribe at any time.'));
      form.appendChild(checkRow);

      var error = el('p', 'form-error');
      error.setAttribute('role', 'alert');
      form.appendChild(error);

      var row = el('div', 'brief-actions');
      var submit = el('button', 'brief-btn', 'Sign up and continue');
      submit.type = 'submit'; submit.disabled = true;
      row.appendChild(submit);
      if (optional) {
        var skip = el('button', 'brief-btn-quiet', 'Continue without it');
        skip.type = 'button';
        skip.addEventListener('click', function () { openTool(); showStatus(); });
        row.appendChild(skip);
      }
      form.appendChild(row);

      var small = el('p', 'field-help', (optional ? '' : 'Already get it? Use the same email and nothing changes. ') +
        'Changed your mind? A button to leave appears as soon as you’ve signed up, and you keep the tool. ');
      var privacy = el('a', null, 'Privacy');
      privacy.href = 'privacy.html#newsletter';
      small.appendChild(privacy);
      form.appendChild(small);

      check.addEventListener('change', function () { submit.disabled = !check.checked; });

      function fail(message) {
        error.textContent = message;
        error.classList.add('show');
        submit.textContent = 'Sign up and continue';
        submit.disabled = !check.checked;
        email.focus();
      }

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (submit.disabled) return;
        error.classList.remove('show');
        var address = email.value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(address)) {
          return fail('That email address doesn’t look quite right. Please check it and try again.');
        }
        submit.disabled = true;
        submit.textContent = 'Signing up…';
        post('/join', { email: address, tool: opts.tool, consent: true }).then(function (r) {
          if (r.status === 400) return fail(r.data.error || 'Please check your email address and try again.');
          var message;
          if (r.status !== 200) {
            message = 'We couldn’t reach the sign-up just now, so the tool is open anyway.';
          } else if (r.data.leave) {
            write(LEAVE_KEY, r.data.leave);
            track('newsletter_signup', opts.tool);
            try { if (window.fbq) window.fbq('track', 'Lead', { content_name: 'Beacon Brief Signup', source: opts.tool }); } catch (e) { /* never blocks the page */ }
          } else {
            message = 'You’re all set. Every email from us has an Unsubscribe link.';
          }
          finish(message);
        }).catch(function () {
          finish('We couldn’t reach the sign-up just now, so the tool is open anyway.');
        });
      });

      function finish(message) {
        var text = showStatus(message);
        openTool();
        if (text) text.focus({ preventScroll: true });
      }

      holder.appendChild(form);
    }

    return {
      isOpen: function () { return open; },
      ask: function () { return showCard(); },
      status: function () { showStatus(); }
    };
  };
})();
