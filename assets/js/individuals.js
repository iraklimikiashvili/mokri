
'use strict';
var currentLang = 'ka';

/* ——— Input sanitizer ——— */
function sanitizeInput(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
    .slice(0, 2000);
}

(function() {
  var ALLOWED_LANGS = ['ka','en','ru'];

  function safeGet(key) {
    try { return localStorage.getItem(key); } catch(e) { return null; }
  }
  function safeSet(key, val) {
    try { localStorage.setItem(key, val); } catch(e) {}
  }

  function setLang(lang) {
    if (!ALLOWED_LANGS.includes(lang)) return;
    currentLang = lang;
    document.querySelectorAll('[data-lang]').forEach(function(el) {
      el.classList.toggle('active', el.getAttribute('data-lang') === lang);
    });
    document.querySelectorAll('.lang-btn').forEach(function(btn) {
      var isActive = btn.getAttribute('data-lang-set') === lang;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
    document.documentElement.lang = lang;
    var menuLabel = { ka: 'მენიუ', en: 'Menu', ru: 'Меню' };
    var menuToggle = document.getElementById('navToggle');
    if (menuToggle) menuToggle.setAttribute('aria-label', menuLabel[lang]);
    // Match the browser tab and description to the selected language.
    var pageMetadata = {"ka":["კომპიუტერის დახმარება და IT მხარდაჭერა — MOKRI","დისტანციური IT მხარდაჭერა ფიზიკური პირებისთვის: კომპიუტერის პრობლემები, პროგრამების ინსტალაცია, ვირუსების მოშორება, Wi-Fi და მონაცემთა დაცვა."],"en":["Computer Help & Remote IT Support — MOKRI","Remote IT support for individuals: computer troubleshooting, software installation, virus removal, Wi-Fi and data protection."],"ru":["Компьютерная помощь и удалённая IT-поддержка — MOKRI","Удалённая помощь частным лицам: проблемы с компьютером, установка программ, удаление вирусов, Wi-Fi и защита данных."]};
    if (pageMetadata[lang]) {
      document.title = pageMetadata[lang][0];
      document.querySelector('meta[name="description"]').setAttribute('content', pageMetadata[lang][1]);
    }
    safeSet('mokri-lang', lang);
  }

  var saved = safeGet('mokri-lang');
  if (saved && ALLOWED_LANGS.includes(saved)) setLang(saved);

  document.addEventListener('click', function(e) {
    var btn = e.target.closest('[data-lang-set]');
    if (!btn) return;
    var lang = btn.getAttribute('data-lang-set');
    if (ALLOWED_LANGS.includes(lang)) setLang(lang);
  });

  /* ——— Highlight active nav link ——— */
  (function() {
    var path = window.location.pathname.split('/').pop();
    var page = (path || 'index').replace(/\.html?$/i, '') || 'index';
    document.querySelectorAll('.header-nav-link[data-nav]').forEach(function(link) {
      if (link.getAttribute('data-nav') === page) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      }
    });
  })();

  /* ——— Mobile nav toggle ——— */
  (function() {
    var bar = document.getElementById('langBar');
    var toggle = document.getElementById('navToggle');
    var nav = document.getElementById('mainNav');
    var backdrop = document.getElementById('navBackdrop');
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
    nav.addEventListener('click', function(e) {
      if (e.target.closest('a')) closeNav();
    });
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && isOpen()) { closeNav(); toggle.focus(); }
    });
    var resizeTimer;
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
})();
