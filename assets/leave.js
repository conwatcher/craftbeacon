/* leave.html: takes the person whose code is in the address (after the #) off The Beacon Brief. */
(function () {
  'use strict';
  var title = document.getElementById('leaveTitle'), text = document.getElementById('leaveText'),
      button = document.getElementById('leaveButton');
  var code = window.location.hash.slice(1);

  function noCode() {
    title.textContent = 'This link isn’t complete';
    text.textContent = 'Please use the Unsubscribe link at the bottom of any email from us, or write to patrick@thecraftbeacon.com and we’ll take you off the list.';
    button.hidden = true;
  }
  if (!code) return noCode();

  button.addEventListener('click', function () {
    button.disabled = true;
    fetch('https://craftbeacon-tools.conwatcher.workers.dev/leave', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: code })
    }).then(function (r) {
      if (r.status === 400) return noCode();
      if (!r.ok) throw new Error('leave ' + r.status);
      try { window.localStorage.removeItem('cb_brief_leave'); } catch (e) { /* storage blocked */ }
      title.textContent = 'You’re off the list';
      text.textContent = 'No more issues from us. Our free tools are still open to you, any time.';
      button.hidden = true;
      title.focus();
    }).catch(function () {
      button.disabled = false;
      text.textContent = 'That didn’t go through. Please try once more, or use the Unsubscribe link in any email from us.';
    });
  });
})();
