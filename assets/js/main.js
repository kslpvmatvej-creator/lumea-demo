(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const body = document.body;

  /* ---- Демо-персонализация: ?name=Avana&city=Казань&phone=+7 999 000-00-00 ---- */
  const q = new URLSearchParams(location.search);
  const clean = (k, n) => (q.get(k) || '').replace(/[<>]/g, '').trim().slice(0, n);
  const name = clean('name', 34), city = clean('city', 40), phone = clean('phone', 24);
  const digits = phone.replace(/\D/g, '').replace(/^8(?=\d{10}$)/, '7');
  if (name) { $$('[data-name]').forEach(e => (e.textContent = name)); document.title = name + ' — студия бровей и ресниц'; }
  if (city) { $$('[data-city]').forEach(e => (e.textContent = city)); }
  if (phone && digits) {
    $$('[data-phone]').forEach(e => (e.textContent = phone));
    $$('[data-tel]').forEach(e => (e.href = 'tel:+' + digits));
    $$('[data-wa]').forEach(e => (e.href = 'https://wa.me/' + digits));
  }
  const brand = () => name || $('[data-name]').textContent;
  const addr = () => (city || $('[data-city]').textContent) + ', ул. Малая Бронная, 12';
  $('#ymap').href = 'https://yandex.ru/maps/?text=' + encodeURIComponent(addr());
  $('#gis').href = 'https://2gis.ru/search/' + encodeURIComponent(addr());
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

  /* ---- «Открыто сейчас» по часам из таблицы контактов ---- */
  const rows = $$('.hours tr');
  const tz = body.dataset.tz || 'Europe/Moscow';
  const min = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const now = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return { d: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) + 1, m: +p.hour * 60 + +p.minute };
  };
  const live = () => {
    const el = $('[data-live]'); if (!el || !rows.length) return;
    const { d, m } = now();
    rows.forEach(r => r.classList.toggle('today', +r.dataset.d === d));
    const today = rows.find(r => +r.dataset.d === d);
    let text, open = false;
    if (today && today.dataset.o && m >= min(today.dataset.o) && m < min(today.dataset.c)) { open = true; text = 'Открыто до ' + today.dataset.c; }
    else {
      let next;
      for (let i = 0; i < 8 && !next; i++) {
        const r = rows.find(x => +x.dataset.d === ((d - 1 + i) % 7) + 1);
        if (r && r.dataset.o && (i > 0 || m < min(r.dataset.o))) next = { i, t: r.dataset.o };
      }
      text = next ? 'Закрыто, откроемся ' + (next.i === 0 ? 'сегодня' : next.i === 1 ? 'завтра' : 'позже') + ' в ' + next.t : 'Закрыто';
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
