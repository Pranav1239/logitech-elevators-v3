/* Mobile sidebar navigation: replaces Webflow's dropdown menu below 992px. */
(function () {
  var BREAKPOINT = 991;
  var PHONE = '+919148155617';

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html) n.innerHTML = html;
    return n;
  }

  function build() {
    var overlay = el('div', 'msb-overlay');
    var side = el('aside', 'msb');
    side.id = 'mobile-sidebar';
    side.setAttribute('aria-label', 'Site navigation');
    side.setAttribute('aria-hidden', 'true');
    side.setAttribute('role', 'dialog');
    side.setAttribute('aria-modal', 'true');

    // Header: logo + close
    var head = el('div', 'msb-head');
    var brand = document.querySelector('.w-nav-brand img');
    if (brand) {
      var a = el('a', 'msb-logo');
      a.href = '/';
      var img = brand.cloneNode();
      img.removeAttribute('loading');
      a.appendChild(img);
      head.appendChild(a);
    }
    var close = el('button', 'msb-close', '<span></span><span></span>');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close menu');
    head.appendChild(close);
    side.appendChild(head);

    // Page links from the main nav
    var nav = el('nav', 'msb-nav');
    document.querySelectorAll('.w-nav-menu a').forEach(function (src) {
      var a = el('a', 'msb-link');
      a.href = src.getAttribute('href');
      a.textContent = src.textContent.trim();
      if (src.classList.contains('w--current')) {
        a.classList.add('is-current');
        a.setAttribute('aria-current', 'page');
      }
      nav.appendChild(a);
    });
    side.appendChild(nav);

    // In-page section shortcuts (home page bar under the hero)
    var sections = document.querySelectorAll('.home-two-about-link-wrapper a');
    if (sections.length) {
      side.appendChild(el('div', 'msb-label', 'On this page'));
      var chips = el('div', 'msb-chips');
      sections.forEach(function (src) {
        var a = el('a', 'msb-chip');
        a.href = src.getAttribute('href');
        a.textContent = src.textContent.trim();
        chips.appendChild(a);
      });
      side.appendChild(chips);
    }

    // Contact actions + socials
    var foot = el('div', 'msb-foot');
    foot.innerHTML =
      '<a class="msb-cta msb-cta-call" href="tel:' + PHONE + '">Call +91 91481 55617</a>' +
      '<a class="msb-cta msb-cta-wa" href="https://wa.me/919148155617" target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>' +
      '<a class="msb-mail" href="mailto:sales@logitechelevators.com">sales@logitechelevators.com</a>';
    var social = document.querySelector('.footer-social');
    if (social) foot.appendChild(social.cloneNode(true));
    side.appendChild(foot);

    document.body.appendChild(overlay);
    document.body.appendChild(side);

    var lastFocus = null;
    function open() {
      lastFocus = document.activeElement;
      document.documentElement.classList.add('msb-open');
      side.setAttribute('aria-hidden', 'false');
      setTimeout(function () { close.focus(); }, 50);
    }
    function shut() {
      document.documentElement.classList.remove('msb-open');
      side.setAttribute('aria-hidden', 'true');
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    // Intercept the Webflow hamburger before Webflow's own handler runs.
    document.addEventListener('click', function (e) {
      if (window.innerWidth > BREAKPOINT) return;
      if (!e.target.closest('.w-nav-button')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      open();
    }, true);

    overlay.addEventListener('click', shut);
    close.addEventListener('click', shut);
    side.addEventListener('click', function (e) {
      if (e.target.closest('a')) shut();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.documentElement.classList.contains('msb-open')) shut();
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > BREAKPOINT) shut();
    });

    // Make the hamburger announce itself properly
    document.querySelectorAll('.responsive-menu-button.w-nav-button').forEach(function (b) {
      b.setAttribute('aria-controls', 'mobile-sidebar');
      b.setAttribute('aria-label', 'Open menu');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();

/* Enquiry popup: opens on arrival, then again 40 seconds after each close, until
   an enquiry is sent. Not shown on the contact, thank-you or privacy pages. */
(function () {
  var KEY = 'le_enquiry';       // 'sent', or the time the popup was last open
  var FIRST_DELAY = 1500;
  var REPEAT_DELAY = 40000;

  function load() { try { return sessionStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) { try { sessionStorage.setItem(KEY, v); } catch (e) {} }

  function init() {
    if (/\/(contact|thank-you|privacy-policy)(\.html)?\/?$/.test(location.pathname) || load() === 'sent') return;
    if (typeof HTMLDialogElement === 'undefined') return;

    var d = document.createElement('dialog');
    d.className = 'enq';
    d.setAttribute('aria-labelledby', 'enq-title');
    d.innerHTML =
      '<button type="button" class="enq-close" aria-label="Close enquiry form">&times;</button>' +
      '<div class="enq-body"><h2 id="enq-title" tabindex="-1" autofocus>Get a free consultation</h2>' +
      '<p class="enq-lead">Tell us what you need and our elevator team will call you back.</p>' +
      '<form method="post" action="/enquiry.php">' +
      '<input type="text" name="website" class="hp-field" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<label for="enq-name">Name</label><input id="enq-name" name="name" type="text" maxlength="100" autocomplete="name" required>' +
      '<label for="enq-phone">Phone</label><input id="enq-phone" name="phone" type="tel" maxlength="20" autocomplete="tel" required pattern="\\+?[0-9\\s\\-\\(\\)]{7,20}" title="Enter a valid phone number">' +
      '<label for="enq-type">Requirement</label><select id="enq-type" name="subject" required>' +
      '<option value="" disabled selected>Select requirement</option>' +
      '<option value="Survey">Free site survey</option>' +
      '<option value="Installation">New elevator installation</option>' +
      '<option value="AMC">Maintenance and AMC</option>' +
      '<option value="Modernization">Elevator modernization</option>' +
      '<option value="Emergency">Breakdown / support</option></select>' +
      '<label for="enq-msg">Message (optional)</label><textarea id="enq-msg" name="message" rows="2" maxlength="2000"></textarea>' +
      '<p class="enq-error" role="alert"></p>' +
      '<button type="submit" class="enq-submit">Request a call back</button>' +
      '<p class="enq-note">We use these details only to respond to you. <a href="/privacy-policy">Privacy Policy</a></p>' +
      '</form></div>';
    document.body.appendChild(d);

    var form = d.querySelector('form');
    var error = d.querySelector('.enq-error');
    var submit = d.querySelector('.enq-submit');

    d.querySelector('.enq-close').addEventListener('click', function () { d.close(); });
    // Only a press that starts on the backdrop closes it.
    d.addEventListener('pointerdown', function (e) { if (e.target === d) d.close(); });
    var sent = false;
    d.addEventListener('close', function () {
      document.documentElement.classList.remove('enq-open');
      if (sent) return;
      save(String(Date.now()));
      setTimeout(open, REPEAT_DELAY);
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      error.textContent = '';
      submit.disabled = true;
      submit.textContent = 'Sending...';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'X-Requested-With': 'fetch' } })
        .then(function (r) { return r.json(); })
        .then(function (r) {
          if (!r.ok) throw new Error(r.message);
          sent = true;
          save('sent');
          var done = document.createElement('div');
          done.className = 'enq-done';
          done.setAttribute('role', 'status');
          done.innerHTML = '<h2 id="enq-title">Enquiry sent</h2><p>Thank you. Our team will contact you shortly.</p>';
          d.querySelector('.enq-body').replaceChildren(done);
        })
        .catch(function (err) {
          var known = err instanceof Error && !(err instanceof TypeError) && !(err instanceof SyntaxError);
          error.textContent = known ? err.message : 'We could not send your enquiry. Please call us on +91 91481 55617.';
          submit.disabled = false;
          submit.textContent = 'Request a call back';
        });
    });

    function open() {
      // Wait if the visitor is already using the mobile menu.
      if (document.documentElement.classList.contains('msb-open')) { setTimeout(open, 2000); return; }
      if (d.open) return;
      save(String(Date.now()));
      document.documentElement.classList.add('enq-open');
      d.showModal();
    }
    // Moving to another page continues the same 40 second wait.
    var last = Number(load());
    setTimeout(open, last ? Math.max(FIRST_DELAY, last + REPEAT_DELAY - Date.now()) : FIRST_DELAY);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
