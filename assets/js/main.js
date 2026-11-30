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
