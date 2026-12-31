/* Hamburger menu for pages that have no page script of their own (isbn-guide.html).
   Same behaviour as the menu code in print.js. */
(function () {
  'use strict';
  var nav = document.querySelector('.cb-nav'), btn = document.getElementById('navHamburger');
  function set(open) {
    nav.classList.toggle('nav-mobile-open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
  }
  btn.addEventListener('click', function () { set(!nav.classList.contains('nav-mobile-open')); });
  document.querySelectorAll('.nav-links a').forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
})();
