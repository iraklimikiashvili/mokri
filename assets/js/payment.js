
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
    var pageMetadata = {"ka":["გადახდა — MOKRI","MOKRI-ს მომსახურების გადახდის შესახებ ინფორმაცია."],"en":["Payment — MOKRI","Information about payment for MOKRI services."],"ru":["Оплата — MOKRI","Информация об оплате услуг MOKRI."]};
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

/* MOKRI checkout: server-authoritative workflow; remains locked until API is ready. */
(function () {
  const details = document.getElementById('checkout-details');
  const verification = document.getElementById('checkout-verification');
  const payment = document.getElementById('checkout-payment');
  if (!details || !verification || !payment) return;
  const get = id => document.getElementById(id);
  const fields = [get('checkout-details-fields'),get('checkout-verification-fields'),get('checkout-payment-fields')];
  const methods = Array.from(payment.querySelectorAll('input[name="method"]'));
  const notice = get('checkout-unavailable'), feedback = get('checkout-feedback'), total = get('checkout-total');
  const allowed = new Set(['bog','tbc','apple_pay','google_pay']);
  const messages = {
    unavailable:['ონლაინ გადახდა ჯერ არ არის ხელმისაწვდომი.','Online checkout is not available yet.','Онлайн-оплата пока недоступна.'],
    error:['მოთხოვნა ვერ შესრულდა. სცადეთ ხელახლა ან დაგვიკავშირდით.','Unable to complete the request. Try again or contact us.','Не удалось выполнить запрос. Попробуйте снова или свяжитесь с нами.'],
    sent:['SMS კოდი გაიგზავნა.','SMS code sent.','SMS-код отправлен.'],
    wrong:['კოდი არასწორია ან ვადა ამოიწურა.','The code is incorrect or has expired.','Код неверен или срок действия истёк.'],
    verified:['ტელეფონის ნომერი დადასტურებულია.','Phone number verified.','Номер телефона подтверждён.'],
    phone:['მიუთითეთ სწორი საერთაშორისო ტელეფონის ნომერი.','Enter a valid international phone number.','Введите корректный международный номер.'],
    waiting:['მოთხოვნა მუშავდება…','Processing request…','Обработка запроса…'],
    limited:['მეტისმეტად ბევრი მცდელობა. მოგვიანებით სცადეთ.','Too many attempts. Try again later.','Слишком много попыток. Повторите позже.'],
    expired:['სესიის ვადა ამოიწურა. დაიწყეთ თავიდან.','Session expired. Start again.','Срок действия сессии истёк. Начните заново.']
  };
  let ready = false, verificationOnly = true, stage = 0, busy = false, enabledMethods = new Set(), lastMessage = '', amount = null;
  function langIndex() { return ({ka:0,en:1,ru:2})[document.documentElement.lang] ?? 0; }
  function renderMessage() {
    feedback.textContent = lastMessage ? messages[lastMessage][langIndex()] : '';
    total.hidden = amount === null;
    if (amount !== null) total.textContent = new Intl.NumberFormat(({ka:'ka-GE',en:'en-GB',ru:'ru-RU'})[document.documentElement.lang] || 'ka-GE',{style:'currency',currency:'GEL'}).format(amount / 100);
  }
  function tell(key) { lastMessage = key; renderMessage(); }
  function render() {
    fields.forEach((f,i) => { f.disabled = !ready || busy || stage !== i; });
    methods.forEach(m => { m.disabled = !ready || !enabledMethods.has(m.value); });
    notice.hidden = ready;
    get('checkout-payment').querySelector('button[type="submit"]').disabled = verificationOnly || !enabledMethods.size;
    get('checkout-bank-unavailable').hidden = !verificationOnly;
    if (stage === 2) fields[2].disabled = !ready || busy;
    renderMessage();
  }
  async function request(path, data) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch('/api/checkout/' + path, {
        method: data === undefined ? 'GET' : 'POST',
        credentials:'same-origin', cache:'no-store', redirect:'error',
        headers: data === undefined ? {'Accept':'application/json'} : {'Accept':'application/json','Content-Type':'application/json'},
        ...(data === undefined ? {} : {body:JSON.stringify(data)}),
        signal:controller.signal
      });
      if (response.status === 429) throw Object.assign(new Error('rate limited'),{code:'limited'});
      if (response.status === 401 || response.status === 410) throw Object.assign(new Error('expired'),{code:'expired'});
      if (!response.ok || !(response.headers.get('content-type') || '').includes('application/json')) throw new Error('API unavailable');
      return await response.json();
    } finally { clearTimeout(timeout); }
  }
  async function perform(task) {
    if (!ready || busy) return;
    busy = true; tell('waiting'); render();
    try { await task(); } catch(e) { tell(e.code === 'limited' || e.code === 'expired' ? e.code : 'error'); if (e.code === 'expired') stage = 0; }
    finally { busy = false; render(); }
  }
  details.addEventListener('submit', e => {
    e.preventDefault();
    if (!ready || stage !== 0 || busy || !details.reportValidity()) return;
    const phone = get('checkout-phone').value.trim().replace(/[\s()-]/g,'');
    if (!/^\+[1-9][0-9]{7,14}$/.test(phone)) { tell('phone'); return; }
    perform(async () => {
      const data = await request('start',{
        firstName:get('checkout-first').value.trim(), lastName:get('checkout-last').value.trim(),
        email:get('checkout-email').value.trim(),phone,orderReference:get('checkout-order').value.trim()
      });
      if (data.status !== 'code_sent') throw new Error('SMS not confirmed');
      stage = 1; get('checkout-code').value = ''; amount = null; tell('sent');
    });
  });
  verification.addEventListener('submit', e => {
    e.preventDefault();
    if (!ready || stage !== 1 || busy || !verification.reportValidity()) return;
    const code = get('checkout-code').value.trim();
    if (!/^[0-9]{6}$/.test(code)) return;
    perform(async () => {
      const data = await request('verify',{code});
      if (data.status !== 'verified') { tell('wrong'); return; }
      if (!Number.isSafeInteger(data.amountTetrit) || data.amountTetrit <= 0 || data.currency !== 'GEL') throw new Error('Missing authoritative amount');
      if (!Array.isArray(data.methods)) throw new Error('Missing payment options');
      enabledMethods = new Set(data.methods.filter(x => allowed.has(x) && enabledMethods.has(x)));
      if (!enabledMethods.size && !verificationOnly) throw new Error('No payment options');
      amount = data.amountTetrit;
      get('checkout-code').value = ''; stage = 2; tell('verified');
    });
  });
  get('checkout-restart').addEventListener('click', () => {
    if (!ready || stage !== 1 || busy) return;
    perform(async () => {
      await request('cancel',{});
      stage = 0; amount = null; get('checkout-code').value = ''; tell('');
    });
  });
  payment.addEventListener('submit', e => {
    e.preventDefault();
    if (!ready || verificationOnly || stage !== 2 || busy || !payment.reportValidity()) return;
    const choice = methods.find(m => m.checked && !m.disabled);
    if (!choice || !enabledMethods.has(choice.value)) return;
    perform(async () => {
      const data = await request('pay',{method:choice.value});
      if (data.status !== 'redirect_ready') throw new Error('Checkout not created');
      // The same-origin endpoint must validate the verified session and redirect only to an approved provider.
      window.location.assign('/api/checkout/redirect');
    });
  });
  new MutationObserver(renderMessage).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  render();
  request('config').then(data => {
    if (data.ready !== true || !Array.isArray(data.methods)) return;
    enabledMethods = new Set(data.methods.filter(x => allowed.has(x)));
    verificationOnly = data.verificationOnly === true;
    ready = verificationOnly || enabledMethods.size > 0;
    render();
  }).catch(() => { ready = false; render(); });
})();
