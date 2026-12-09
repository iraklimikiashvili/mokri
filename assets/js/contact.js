
'use strict';
var currentLang = 'ka';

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
    var pageMetadata = {"ka":["კონტაქტი — MOKRI IT მხარდაჭერა","დაუკავშირდით MOKRI-ს IT მხარდაჭერისა და ბიზნესისთვის IT მომსახურების შესახებ. აირჩიეთ თქვენთვის მოსახერხებელი საკონტაქტო არხი."],"en":["Contact MOKRI — IT Support & Services","Contact MOKRI about IT support and business IT services. Choose your preferred contact channel."],"ru":["Контакты MOKRI — IT-поддержка и услуги","Свяжитесь с MOKRI по вопросам IT-поддержки и IT-услуг для бизнеса. Выберите удобный канал связи."]};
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

/* ——— CONTACT FORM ——— */
// Set a verified Formspree endpoint when available. Until then, prepare an email locally.
const FORMSPREE_URL = '';
const FORM_CONFIGURED = /^https:\/\/formspree\.io\/f\/[A-Za-z0-9]+$/.test(FORMSPREE_URL);

const TXT = {
  required: { ka: 'ეს ველი სავალდებულოა', en: 'This field is required', ru: 'Это поле обязательно' },
  emailBad: { ka: 'არასწორი ელ-ფოსტის ფორმატი', en: 'Invalid email format', ru: 'Неверный формат email' },
  tooLong: { ka: 'ტექსტი ძალიან გრძელია', en: 'Text is too long', ru: 'Слишком длинный текст' },
  tooShort: { ka: 'ძალიან მოკლეა', en: 'Too short', ru: 'Слишком коротко' },
  draft: { ka: 'წერილი არ გაგზავნილა. გაგზავნეთ იგი თქვენს საფოსტო პროგრამაში ან მოგვწერეთ info@mokri.ge-ზე.', en: 'No message has been sent yet. Send the draft in your mail app or email info@mokri.ge directly.', ru: 'Сообщение ещё не отправлено. Отправьте письмо в почтовой программе или напишите на info@mokri.ge.' },
  sending:  { ka: 'იგზავნება...', en: 'Sending...', ru: 'Отправка...' },
  success:  { ka: 'მადლობა! თქვენი შეტყობინება გაიგზავნა.', en: 'Thanks! Your message has been sent.', ru: 'Спасибо! Ваше сообщение отправлено.' },
  fail:     { ka: 'შეცდომა. სცადეთ ხელახლა ან დაგვიკავშირდით პირდაპირ.', en: 'Something went wrong. Please try again or contact us directly.', ru: 'Произошла ошибка. Попробуйте снова или свяжитесь с нами напрямую.' }
};
function t(key) { return TXT[key][currentLang] || TXT[key].en; }

function showError(fieldId, msg) {
  const f = document.getElementById(fieldId);
  const e = document.querySelector(`[data-error-for="${fieldId}"]`);
  if (f) { f.classList.add('error'); f.setAttribute('aria-invalid', 'true'); }
  if (e) { e.textContent = msg; e.classList.add('active'); }
}
function clearError(fieldId) {
  const f = document.getElementById(fieldId);
  const e = document.querySelector(`[data-error-for="${fieldId}"]`);
  if (f) { f.classList.remove('error'); f.removeAttribute('aria-invalid'); }
  if (e) { e.textContent = ''; e.classList.remove('active'); }
}
function clearAllErrors() { ['cf-name','cf-email','cf-phone','cf-message'].forEach(clearError); }

const contactForm = document.getElementById('contactForm');
const contactSubmit = contactForm.querySelector('.submit-btn');
if (FORM_CONFIGURED) {
  const labels = { ka: 'გაგზავნა', en: 'Send', ru: 'Отправить' };
  contactSubmit.querySelectorAll('[data-lang]').forEach(function(el) { el.textContent = labels[el.getAttribute('data-lang')]; });
  document.getElementById('formDeliveryNote').hidden = true;
}
contactForm.addEventListener('input', function(ev) {
  if (ev.target.id && ev.target.classList.contains('field')) clearError(ev.target.id);
});
contactForm.addEventListener('submit', async function(ev) {
  ev.preventDefault();
  if (this.querySelector('.submit-btn').disabled) return;
  clearAllErrors();

  const name    = document.getElementById('cf-name').value.trim();
  const email   = document.getElementById('cf-email').value.trim();
  const phone   = document.getElementById('cf-phone').value.trim();
  const message = document.getElementById('cf-message').value.trim();

  let ok = true;
  if (name.length < 2) { showError('cf-name', t('required')); ok = false; }
  if (!email)          { showError('cf-email', t('required')); ok = false; }
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showError('cf-email', t('emailBad')); ok = false; }
  if (message.length < 10) { showError('cf-message', t('tooShort')); ok = false; }
  for (const [field, value, max] of [['cf-name', name, 80], ['cf-email', email, 120], ['cf-phone', phone, 40], ['cf-message', message, 2000]]) {
    if (value.length > max) { showError(field, t('tooLong')); ok = false; }
  }
  if (!ok) { const first = this.querySelector('.field.error'); if (first) first.focus(); return; }

  const btn    = this.querySelector('.submit-btn');
  const status = document.getElementById('formStatus');
  btn.disabled = true;
  status.className = 'form-status active';
  status.textContent = t('sending');

  if (!FORM_CONFIGURED) {
    const subject = 'MOKRI IT support';
    const body = ['Name: ' + name, 'Email: ' + email, 'Phone: ' + phone, '', message].join('\r\n');
    status.className = 'form-status active';
    status.textContent = t('draft');
    btn.disabled = false;
    window.location.href = 'mailto:info@mokri.ge?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    return;
  }

  try {
    const res = await fetch(FORMSPREE_URL, {
      method: 'POST',
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'strict-origin-when-cross-origin',
      headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, phone, message })
    });
    if (res.ok) {
      status.className = 'form-status success active';
      status.textContent = t('success');
      this.reset();
    } else {
      throw new Error(`Formspree submission failed with status ${res.status}`);
    }
  } catch (err) {
    console.error('Form submission failed:', err);
    status.className = 'form-status error-msg active';
    status.textContent = t('fail');
  } finally {
    btn.disabled = false;
  }
});
contactSubmit.disabled = false;
