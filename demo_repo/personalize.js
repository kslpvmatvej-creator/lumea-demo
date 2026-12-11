/*
 * personalize.js: подставляет в демо-сайт данные конкретной студии из ссылки.
 * Пример: index.html?name=Brow%20Lab&city=Екатеринбург&addr=улица%20Ленина,%205&phone=79991112233
 * Название (name) подставляет сам сайт; этот файл отвечает за город, адрес и телефон.
 * Если параметров нет, ничего не делает: обычный вид демо не меняется.
 */
(function () {
  var q = new URLSearchParams(location.search);
  var city = (q.get('city') || '').trim();
  var addr = (q.get('addr') || '').trim();
  var digits = (q.get('phone') || '').replace(/\D/g, '');
  if (!city && !addr && !digits) return;

  var OLD_PHONE = '+7 (999) 120-45-67', OLD_DIGITS = '79991204567';
  var phone11 = '';
  if (digits.length === 11) phone11 = '7' + digits.slice(1);
  else if (digits.length === 10) phone11 = '7' + digits;
  var phoneFmt = phone11
    ? '+7 (' + phone11.slice(1, 4) + ') ' + phone11.slice(4, 7) + '-' + phone11.slice(7, 9) + '-' + phone11.slice(9)
    : '';
  var fullAddr = addr
    ? (city && addr.toLowerCase().indexOf(city.toLowerCase()) === -1 ? city + ', ' + addr : addr)
    : city;

  // [что искать, чем заменить, заменять даже когда новое значение пустое]
  var TEXT = [
    ['Москва, ул. Малая Бронная, 12', fullAddr, false],
    ['Вход со двора, второй этаж', '', true],
    [' на Малой Бронной', city ? ' · ' + city : '', true],
    [' в Москве', city ? ' · ' + city : '', true],
    ['Малой Бронной', city, false],
    ['Малая Бронная', city, false],
    ['Москва', city, false]
  ];

  function fixText(s) {
    var out = s;
    if (phoneFmt) out = out.split(OLD_PHONE).join(phoneFmt);
    for (var i = 0; i < TEXT.length; i++) {
      var t = TEXT[i];
      if (out.indexOf(t[0]) !== -1 && (t[2] || t[1] !== '')) out = out.split(t[0]).join(t[1]);
    }
    return out;
  }

  function apply() {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = w.nextNode())) {
      var v = n.nodeValue;
      if (!v || !v.trim()) continue;
      var nv = fixText(v);
      if (nv !== v) n.nodeValue = nv;
      // плашка «Открыто до 21:00»: часы выдуманные, у реальной студии их скрываем
      if (/^\s*(Открыто до \d{1,2}:\d{2}|Ежедневно \d{1,2}:\d{2}\s*[–-]\s*\d{1,2}:\d{2})\s*$/.test(n.nodeValue) && n.parentElement) {
        var pill = n.parentElement.closest('[class*="badge"],[class*="pill"],[class*="status"]') || n.parentElement;
        pill.style.display = 'none';
      }
    }
    var links = document.querySelectorAll('a[href]');
    for (var j = 0; j < links.length; j++) {
      var a = links[j], h = a.getAttribute('href');
      if (phone11 && h.indexOf(OLD_DIGITS) !== -1) a.setAttribute('href', h.split(OLD_DIGITS).join(phone11));
      if (fullAddr && h.indexOf('yandex.ru/maps') !== -1) a.setAttribute('href', 'https://yandex.ru/maps/?text=' + encodeURIComponent(fullAddr));
      if (fullAddr && h.indexOf('2gis.ru/search') !== -1) a.setAttribute('href', 'https://2gis.ru/search/' + encodeURIComponent(fullAddr));
      if (h.indexOf('t.me/lumea_studio') !== -1) a.style.display = 'none';   // чужой Telegram демо
    }
    // карта показывает Москву: убираем
    var frames = document.querySelectorAll('iframe[src*="map-widget"]');
    for (var k = 0; k < frames.length; k++) if (city) frames[k].remove();
    if (city && document.title.indexOf('Москве') !== -1) document.title = document.title.replace(' в Москве', ' · ' + city);
  }

  var timer = null;
  function schedule() { clearTimeout(timer); timer = setTimeout(apply, 60); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', schedule); else schedule();
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
})();
