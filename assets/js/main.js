(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const body = document.body;

  /* ---- Персонализация из параметров ссылки ----
     ?name=Blik&city=Москва&addr=улица Ленина, 5&phone=79294367557
      &hours=1=10:00-21:00,2=10:00-21:00,6=10:00-20:00&tz=+03:00
     Все значения вставляются только через textContent / setAttribute. */
  const q = new URLSearchParams(location.search);
  const raw = k => (q.get(k) || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  const personalized = ['name', 'city', 'addr', 'phone', 'hours', 'tz'].some(k => q.has(k));
  const DEMO_ADDR = 'Москва, ул. Малая Бронная, 12';
  const DAY_IN = ['в понедельник', 'во вторник', 'в среду', 'в четверг', 'в пятницу', 'в субботу', 'в воскресенье'];
  const DAY_LD = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
  const hide = e => { e.hidden = true; };
  const setText = (sel, t) => $$(sel).forEach(e => (e.textContent = t));
  const setMeta = (sel, v) => { const m = $(sel); if (m) m.setAttribute('content', v); };

  const name = raw('name').slice(0, 60);
  const city = raw('city').slice(0, 60);
  const addrIn = raw('addr').slice(0, 120);

  // телефон: только цифры, 11 знаков, начинается с 7 (8XXXXXXXXXX и 10 цифр тоже принимаем)
  let digits = raw('phone').replace(/\D/g, '');
  if (digits.length === 11 && digits[0] === '8') digits = '7' + digits.slice(1);
  else if (digits.length === 10) digits = '7' + digits;
  if (!/^7\d{10}$/.test(digits)) digits = '';
  const phoneFmt = digits && `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9)}`;

  // часовой пояс: +03:00 (плюс в ссылке часто приходит пробелом)
  const tzm = /^([+-]?)\s*(\d{1,2}):?(\d{2})$/.exec(raw('tz'));
  const tzOffset = tzm && +tzm[2] <= 14 && +tzm[3] < 60 ? (tzm[1] === '-' ? -1 : 1) * (+tzm[2] * 60 + +tzm[3]) : 180;

  // часы: 1=10:00-21:00,2=...  (1 = понедельник, 7 = воскресенье)
  const pad = n => String(n).padStart(2, '0');
  const sched = {};
  raw('hours').split(',').forEach(part => {
    const m = /^\s*([1-7])\s*=\s*(\d{1,2}):(\d{2})\s*[-–]\s*(\d{1,2}):(\d{2})\s*$/.exec(part);
    if (!m) return;
    const o = +m[2] * 60 + +m[3], cl = +m[4] * 60 + +m[5];
    if (m[2] > 24 || m[4] > 24 || +m[3] > 59 || +m[5] > 59 || cl <= o) return;
    sched[m[1]] = [`${pad(m[2])}:${m[3]}`, `${pad(m[4])}:${m[5]}`];
  });
  const hasHours = Object.keys(sched).length > 0;

  // адрес: «город, адрес» без дублирования города
  const fullAddr = addrIn
    ? (city && !addrIn.toLowerCase().includes(city.toLowerCase()) ? city + ', ' + addrIn : addrIn)
    : city;
  const brand = () => name || $('[data-name]').textContent;

  if (personalized) {
    // демо-данные, которых у реальной студии нет
    $$('[data-demo]').forEach(hide);
    $$('[data-tg]').forEach(hide);

    if (name) setText('[data-name]', name);
    const ttl = brand() + ' — студия бровей и ресниц' + (city ? ', ' + city : '');
    document.title = ttl;
    setMeta('meta[property="og:title"]', ttl);
    if (city) setText('[data-city]', city);

    // телефон / WhatsApp
    if (digits) {
      setText('[data-phone]', phoneFmt);
      $$('[data-tel]').forEach(e => e.setAttribute('href', 'tel:+' + digits));
      $$('[data-wa]').forEach(e => e.setAttribute('href', 'https://wa.me/' + digits));
    } else {
      $$('[data-tel],[data-wa],[data-phone]').forEach(hide);
      body.classList.add('no-phone');
    }

    // первый экран
    const eb = $('.eyebrow'); if (eb) eb.textContent = 'Студия бровей и ресниц' + (city ? ' · ' + city : '');
    const lead = $('.lead'); if (lead) lead.textContent = 'Архитектура и окрашивание бровей, ламинирование и наращивание ресниц. Запись по времени, без очередей.';

    // блок «Мастера студии»
    setText('[data-studio-h]', 'Мастера студии');
    setText('[data-studio-p]', 'Подберём процедуру и время под вас. Работаем с одноразовыми расходниками и обработанными инструментами.');

    // адрес
    const ab = $('[data-addr]');
    if (fullAddr) ab.textContent = fullAddr;
    else { const ap = ab.closest('.addr'); if (ap) hide(ap); }
    const ml = $('[data-maplinks]'); if (ml && !fullAddr) hide(ml);

    // часы работы
    const tbl = $('[data-hours]');
    if (hasHours) {
      $$('tr[data-d]', tbl).forEach(tr => {
        const s = sched[tr.dataset.d];
        tr.dataset.o = s ? s[0] : ''; tr.dataset.c = s ? s[1] : '';
        tr.lastElementChild.textContent = s ? s[0] + '–' + s[1] : 'Выходной';
      });
    } else {
      hide(tbl);
      const note = document.createElement('p'); note.className = 'hours-note'; note.textContent = 'Часы работы уточняйте по телефону';
      tbl.after(note);
      const pill = $('[data-live]'); if (pill) hide(pill);
    }

    // SEO: meta и JSON-LD
    const b = brand();
    setMeta('meta[name="description"]', `${b} — студия бровей и ресниц${city ? ', ' + city : ''}. Архитектура и окрашивание бровей, ламинирование и наращивание ресниц. Цены, работы, адрес и телефон.`);
    setMeta('meta[property="og:description"]', 'Архитектура бровей, ламинирование и наращивание ресниц.' + (fullAddr ? ' ' + fullAddr + '.' : ''));
    const ld = $('script[type="application/ld+json"]');
    try {
      const o = JSON.parse(ld.textContent);
      if (name) o.name = name;
      if (digits) o.telephone = '+' + digits; else delete o.telephone;
      if (city) o.address.addressLocality = city; else delete o.address.addressLocality;
      if (addrIn) o.address.streetAddress = addrIn; else delete o.address.streetAddress;
      if (!city && !addrIn) delete o.address;
      if (hasHours) o.openingHours = Object.keys(sched).sort().map(d => `${DAY_LD[d - 1]} ${sched[d][0]}-${sched[d][1]}`); else delete o.openingHours;
      ld.textContent = JSON.stringify(o);
    } catch (e) { /* разметка не критична */ }
  }

  const mapQuery = (personalized ? fullAddr : DEMO_ADDR) || '';
  $('#ymap').setAttribute('href', 'https://yandex.ru/maps/?text=' + encodeURIComponent(mapQuery));
  $('#gis').setAttribute('href', 'https://2gis.ru/search/' + encodeURIComponent(mapQuery));
  $('#yr').textContent = new Date().getFullYear();

  /* ---- Шапка и меню ---- */
  const hdr = $('#hdr'), burger = $('#burger'), menu = $('#menu');
  const onScroll = () => hdr.classList.toggle('on', scrollY > 40);
  onScroll(); addEventListener('scroll', onScroll, { passive: true });
  const setMenu = open => {
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    menu.hidden = !open;
    document.documentElement.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(menu.hidden));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => e.key === 'Escape' && !menu.hidden && setMenu(false));

  /* ---- «Открыто сейчас» по часам из таблицы контактов (часовой пояс tz) ---- */
  const rows = $$('.hours tr[data-d]');
  const min = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const now = () => {
    const t = new Date(Date.now() + tzOffset * 60000);
    return { d: ((t.getUTCDay() + 6) % 7) + 1, m: t.getUTCHours() * 60 + t.getUTCMinutes() };
  };
  const live = () => {
    const el = $('[data-live]'); if (!el || el.hidden || !rows.length) return;
    const { d, m } = now();
    rows.forEach(r => r.classList.toggle('today', +r.dataset.d === d));
    const today = rows.find(r => +r.dataset.d === d);
    let text, open = false;
    if (today && today.dataset.o && m >= min(today.dataset.o) && m < min(today.dataset.c)) { open = true; text = 'Открыто до ' + today.dataset.c; }
    else {
      let next;
      for (let i = 0; i < 8 && !next; i++) {
        const dd = ((d - 1 + i) % 7) + 1, r = rows.find(x => +x.dataset.d === dd);
        if (r && r.dataset.o && (i > 0 || m < min(r.dataset.o))) next = { i, dd, t: r.dataset.o };
      }
      text = next ? 'Закрыто, откроемся ' + (next.i === 0 ? 'сегодня' : next.i === 1 ? 'завтра' : DAY_IN[next.dd - 1]) + ' в ' + next.t : 'Закрыто';
    }
    el.classList.toggle('closed', !open);
    el.lastElementChild.textContent = text;
  };
  live(); setInterval(live, 60000);

  /* ---- Золотая пыль и лёгкий параллакс на первом экране ---- */
  const cv = $('#dust'), hero = $('.hero');
  if (cv && hero && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const ctx = cv.getContext('2d'); let W = 0, H = 0, run = true, mx = 0, my = 0;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const size = () => { W = hero.clientWidth; H = hero.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener('resize', size);
    const N = innerWidth < 700 ? 34 : 70;
    const mk = (init) => ({ x: Math.random() * W, y: init ? Math.random() * H : H + 20, r: 0.6 + Math.pow(Math.random(), 2.4) * 5, v: 0.08 + Math.random() * 0.3, ph: Math.random() * 6.28, sw: 0.2 + Math.random() * 0.6, a: 0.25 + Math.random() * 0.6 });
    const ps = Array.from({ length: N }, () => mk(true));
    const draw = t => {
      if (!run) return;
      ctx.clearRect(0, 0, W, H);
      for (const p of ps) {
        p.y -= p.v; p.x += Math.sin(t / 1800 + p.ph) * p.sw * 0.4;
        if (p.y < -20) Object.assign(p, mk(false));
        const tw = 0.55 + 0.45 * Math.sin(t / 700 + p.ph), x = p.x + mx * p.r * 3, y = p.y + my * p.r * 3;
        const g = ctx.createRadialGradient(x, y, 0, x, y, p.r * 3);
        g.addColorStop(0, `rgba(240,205,150,${p.a * tw})`); g.addColorStop(0.35, `rgba(226,190,140,${p.a * tw * 0.4})`); g.addColorStop(1, 'rgba(226,190,140,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, p.r * 3, 0, 6.283); ctx.fill();
      }
      requestAnimationFrame(draw);
    };
    new IntersectionObserver(([e]) => { const was = run; run = e.isIntersecting; if (run && !was) requestAnimationFrame(draw); }).observe(hero);
    requestAnimationFrame(draw);
    const bg = $('#heroBg img');
    hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - 0.5; my = (e.clientY - r.top) / r.height - 0.5; bg.style.translate = `${-mx * 18}px ${-my * 12}px`; });
  }

  /* ---- Нижняя панель на телефоне появляется после первого экрана ---- */
  const dockSync = () => body.classList.toggle('dock-on', scrollY > innerHeight * 0.7);
  dockSync(); addEventListener('scroll', dockSync, { passive: true });

  /* ---- Подбор процедуры ---- */
  const PICK = {
    arch: ['Архитектура бровей', '2 200 ₽, 45 мин', 'Мастер размечает форму по пропорциям лица, корректирует и окрашивает. Подходит, если формы сейчас нет или она вам не нравится.'],
    lamb: ['Ламинирование бровей', '2 800 ₽, 60 мин', 'Волоски выпрямляются и закрепляются в одном направлении, брови выглядят гуще и аккуратнее без ежедневной укладки.'],
    laml: ['Ламинирование ресниц', '2 900 ₽, 60 мин', 'Свои ресницы приподнимаются и закрепляются в изгибе: взгляд открытее, а тушь нужна реже.'],
    ext: ['Наращивание 2D–3D', '3 900 ₽, 2 ч', 'Пучки из тонких ресниц дают заметную густоту. Если хочется спокойнее, возьмите 1D за 3 300 ₽.'],
    combo: ['Архитектура бровей и ламинирование ресниц', '4 700 ₽, 1 ч 45 мин', 'Две процедуры за один визит. Выходит дешевле, чем по отдельности.']
  };
  const chips = $$('[data-pick]'), res = $('#result');
  chips.forEach(b => b.addEventListener('click', () => {
    chips.forEach(c => c.setAttribute('aria-pressed', c === b));
    const [n, m, w] = PICK[b.dataset.pick];
    $('#r-name').textContent = n; $('#r-meta').textContent = m; $('#r-why').textContent = w;
    const base = ($('#r-wa').href || '').split('?')[0];
    $('#r-wa').href = base + '?text=' + encodeURIComponent(`Здравствуйте! Хочу записаться в ${brand()} на «${n}». Подскажите, пожалуйста, свободное время.`);
    res.hidden = false; res.style.animation = 'none'; res.offsetHeight; res.style.animation = '';
  }));

  /* ---- Просмотр работ ---- */
  const lb = $('#lb'), lbImg = $('img', lb), lbCap = $('p', lb);
  $$('[data-lb]').forEach(b => b.addEventListener('click', () => {
    lbImg.src = b.dataset.lb; lbImg.alt = b.dataset.cap; lbCap.textContent = b.dataset.cap; lb.showModal();
  }));
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-x')) lb.close(); });
})();
