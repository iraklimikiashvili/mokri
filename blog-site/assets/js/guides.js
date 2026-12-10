
'use strict';
(function() {
  var ALLOWED_LANGS = ['ka','en','ru'];
  var currentLang = 'ka';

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
    var pageMetadata = ({"blog":{"ka":["ბლოგი — MOKRI","ტექნოლოგიები და IT რჩევები"],"en":["Blog — MOKRI","Technology and IT tips"],"ru":["Блог — MOKRI","Технологии и IT-советы"]},"remote-access":{"ka":["დისტანციური წვდომა — MOKRI","RustDesk-ის ინსტრუქცია Windows და macOS"],"en":["Remote access — MOKRI","RustDesk setup for Windows and macOS"],"ru":["Удалённый доступ — MOKRI","Настройка RustDesk для Windows и macOS"]}})[location.pathname.includes('remote-access') ? 'remote-access' : 'blog'];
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

(function(){
  const bar=document.querySelector('.guide-tabs'); if(!bar)return;
  const tabs=Array.from(bar.querySelectorAll('button'));
  const panels=tabs.map(t=>document.getElementById(t.getAttribute('aria-controls')));
  if(panels.some(p=>!p))return;
  bar.hidden=false; bar.setAttribute('role','tablist'); bar.setAttribute('aria-label','Windows / macOS');
  function activate(i,focus){tabs.forEach((t,j)=>{t.setAttribute('role','tab');t.setAttribute('aria-selected',String(i===j));t.tabIndex=i===j?0:-1;panels[j].setAttribute('role','tabpanel');panels[j].hidden=i!==j;});if(focus)tabs[i].focus();}
  tabs.forEach((t,i)=>{t.addEventListener('click',()=>activate(i,false));t.addEventListener('keydown',e=>{let next;if(e.key==='ArrowRight'||e.key==='ArrowLeft')next=(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;else if(e.key==='Home')next=0;else if(e.key==='End')next=tabs.length-1;else return;e.preventDefault();activate(next,true);});});
  activate(/Mac/i.test(navigator.platform)?1:0,false);
})();
