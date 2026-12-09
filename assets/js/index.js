
  'use strict';

  (function() {
    const ALLOWED_LANGS = ['ka', 'en', 'ru'];
    const STORAGE_KEY = 'mokri-lang';
    const SPLASH_KEY = 'mokri-splash-seen';
    let currentLang = 'ka';

    /* ——— Safe localStorage helpers (handle disabled / quota) ——— */
    function safeGet(storage, key) {
      try { return window[storage].getItem(key); } catch (e) { return null; }
    }
    function safeSet(storage, key, val) {
      try { window[storage].setItem(key, val); } catch (e) { /* quota / disabled */ }
    }

    /* ——— Language switcher ——— */
    function setLang(lang) {
      if (!ALLOWED_LANGS.includes(lang)) return;
      currentLang = lang;

      document.querySelectorAll('[data-lang]').forEach(function(el) {
        el.classList.toggle('active', el.getAttribute('data-lang') === lang);
      });

      document.querySelectorAll('.lang-btn').forEach(function(btn) {
        const isActive = btn.getAttribute('data-lang-set') === lang;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });

      document.documentElement.lang = lang;
    var menuLabel = { ka: 'მენიუ', en: 'Menu', ru: 'Меню' };
    var menuToggle = document.getElementById('navToggle');
    if (menuToggle) menuToggle.setAttribute('aria-label', menuLabel[lang]);
    // Match the browser tab and description to the selected language.
    var pageMetadata = {"ka":["MOKRI — IT მხარდაჭერა და IT მომსახურება თბილისში","MOKRI — IT მხარდაჭერა ფიზიკური პირებისა და ბიზნესისთვის თბილისში: დისტანციური კომპიუტერული დახმარება, სერვერები, ქსელები და კიბერუსაფრთხოება."],"en":["MOKRI — IT Support & IT Services in Tbilisi","IT support for individuals and businesses in Tbilisi: remote computer assistance, servers, networks and cybersecurity."],"ru":["MOKRI — IT-поддержка и IT-услуги в Тбилиси","IT-поддержка частных лиц и бизнеса в Тбилиси: удалённая помощь с компьютерами, серверы, сети и кибербезопасность."]};
    if (pageMetadata[lang]) {
      document.title = pageMetadata[lang][0];
      document.querySelector('meta[name="description"]').setAttribute('content', pageMetadata[lang][1]);
    }
      safeSet('localStorage', STORAGE_KEY, lang);
    }

    /* Restore saved language (before binding events to avoid flicker) */
    const saved = safeGet('localStorage', STORAGE_KEY);
    if (saved && ALLOWED_LANGS.includes(saved)) setLang(saved);

    /* Event delegation for language buttons (no inline onclick = better CSP) */
    document.addEventListener('click', function(e) {
      const btn = e.target.closest('[data-lang-set]');
      if (!btn) return;
      const lang = btn.getAttribute('data-lang-set');
      if (ALLOWED_LANGS.includes(lang)) setLang(lang);
    });

    /* ——— Highlight active nav link ——— */
    (function() {
      const path = window.location.pathname.split('/').pop();
      const page = (path || 'index').replace(/\.html?$/i, '') || 'index';
      document.querySelectorAll('.header-nav-link[data-nav]').forEach(function(link) {
        if (link.getAttribute('data-nav') === page) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      }
      });
    })();

    /* ——— Mobile nav toggle ——— */
    (function() {
      const bar = document.getElementById('langBar');
      const toggle = document.getElementById('navToggle');
      const nav = document.getElementById('mainNav');
      const backdrop = document.getElementById('navBackdrop');
      if (!bar || !toggle || !nav) return;

      function openNav() {
        bar.classList.add('is-open');
        toggle.setAttribute('aria-expanded', 'true');
        document.body.classList.add('nav-open');
      }
      function closeNav() {
        bar.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('nav-open');
      }
      function isOpen() { return bar.classList.contains('is-open'); }

      toggle.addEventListener('click', function() {
        if (isOpen()) closeNav(); else openNav();
      });
      if (backdrop) backdrop.addEventListener('click', closeNav);

      // Close on link click (mobile only)
      nav.addEventListener('click', function(e) {
        if (e.target.closest('a')) closeNav();
      });

      // Close on ESC
      document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && isOpen()) { closeNav(); toggle.focus(); }
      });

      // Close on resize back to desktop
      let resizeTimer;
      window.addEventListener('resize', function() {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function() {
          if (window.innerWidth > 1199 && isOpen()) closeNav();
        }, 100);
      });
    })();

    /* ——— Stage 5: progressive, one-time card reveals ——— */
  (function() {
    if (!('IntersectionObserver' in window)) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cards = document.querySelectorAll('.audience-card, .svc-card, .step, .why-item, .val-card, .t-card, .contact-card');
    if (!cards.length) return;
    const observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('mokri-revealed');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08 });
    cards.forEach(function(card) { observer.observe(card); });
  })();

    

    /* ——— Splash screen: dismiss after 5 seconds with countdown ——— */
    (function() {
      const splash = document.getElementById('splash');
      if (!splash) {
        document.body.classList.remove('splash-open');
        return;
      }

      // If splash already seen this session, skip immediately
      if (safeGet('sessionStorage', SPLASH_KEY)) {
        splash.remove();
        document.body.classList.remove('splash-open');
        return;
      }
      safeSet('sessionStorage', SPLASH_KEY, '1');

      let countInterval = null;
      let timer = null;
      let dismissed = false;

      function dismissSplash() {
        if (dismissed) return;
        dismissed = true;
        if (countInterval) clearInterval(countInterval);
        if (timer) clearTimeout(timer);
        splash.classList.add('splash-hide');
        document.body.classList.remove('splash-open');
        splash.addEventListener('transitionend', function onEnd() {
          splash.removeEventListener('transitionend', onEnd);
          if (splash.parentNode) splash.parentNode.removeChild(splash);
        }, { once: true });
        // Fallback in case transitionend doesn't fire
        setTimeout(function() {
          if (splash.parentNode) splash.parentNode.removeChild(splash);
        }, 1200);
        document.removeEventListener('keydown', onKey);
      }

      function onKey(e) {
        if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          dismissSplash();
        }
      }

      let remaining = 5;
      const countEl = document.getElementById('splashCountNum');
      countInterval = setInterval(function() {
        remaining -= 1;
        if (countEl) countEl.textContent = remaining > 0 ? String(remaining) : '0';
        if (remaining <= 0) clearInterval(countInterval);
      }, 1000);

      timer = setTimeout(dismissSplash, 5000);
      splash.addEventListener('click', dismissSplash);
      document.addEventListener('keydown', onKey);
    })();

    /* ——— Viewport height fix for mobile browsers ——— */
    /* Some older mobile browsers don't support 100dvh. Set a CSS var as fallback. */
    (function() {
      function setVh() {
        document.documentElement.style.setProperty('--vh', (window.innerHeight * 0.01) + 'px');
      }
      setVh();
      let vhTimer;
      window.addEventListener('resize', function() {
        clearTimeout(vhTimer);
        vhTimer = setTimeout(setVh, 100);
      });
      window.addEventListener('orientationchange', setVh);
    })();
  })();
