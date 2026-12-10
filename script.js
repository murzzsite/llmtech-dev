const LEAD_ENDPOINT = 'https://lead-relay.leestygpt.workers.dev/lead/6GWQ542VYW';
// Бот-разбор задачи. После переноса на другой аккаунт ссылку поменять здесь и в index.html.
const BOT_LINK = 'https://t.me/trip_wire_super_bot?start=db32fa9ea54e';

(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  $$('[data-bot]').forEach(a => { a.href = BOT_LINK; });

  /* ===== шапка и меню ===== */
  const header = $('.header'), burger = $('.burger'), mnav = $('#mnav');
  const menu = open => { burger.setAttribute('aria-expanded', open); mnav.hidden = !open; };
  burger.addEventListener('click', () => menu(burger.getAttribute('aria-expanded') !== 'true'));
  mnav.addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });

  /* ===== СХЕМА ПРОЕКТОВ: блоки можно двигать, по связям бежит запрос ===== */
  const SCHEMES = {
    calls: { url: 'rechevaya-analitika-zvonkov', nodes: [
      ['code', 'Телефония центра', 'Записи с десятка телефонов. У телефонии нет открытого API, поэтому для выгрузки написан собственный парсер.'],
      ['code', 'Парсер записей', 'Сам забирает разговоры из телефонии центра, около 36 000 минут в месяц.'],
      ['ai', 'Речь в текст', 'Собственная модель, дообученная на медицинских терминах: не путает названия препаратов, процедур и диагнозов.'],
      ['ai', 'Разбор разговора', 'Оценка по стандартам центра, этапы, тема и результат обращения, возражения и рекомендации.'],
      ['code', 'Отчёты', 'Веб-интерфейс с фильтрами и прослушиванием записей, выгрузки собираются автоматически.'],
      ['human', 'Руководитель', 'Видит динамику качества по сотрудникам и может вручную поправить оценку.']
    ] },
    docs: { url: 'cnc-rag', nodes: [
      ['human', 'Инженер', 'Задаёт вопрос по-русски, даже если документация на английском.'],
      ['code', 'Веб и API', 'Показывает ответ, источники и ход поиска. Другие системы подключаются через API.'],
      ['code', 'Поиск по базе', 'Более ста мануалов. Понимает точные обозначения: номера алармов и параметров, разъёмы, артикулы.'],
      ['ai', 'Чтение чертежей', 'Находит ответы не только в тексте, но и на чертежах, схемах и скриншотах экранов.'],
      ['ai', 'Ответ со ссылкой', 'Указывает файл, страницу и рисунок. Если ответа в документации нет, так и говорит.'],
      ['code', 'Проверка качества', 'После каждого изменения прогоняется набор вопросов с эталонными ответами.']
    ] },
    bot: { url: 'bratishka-telegram-bot', nodes: [
      ['human', 'Клиент в Telegram или ВК', 'Пишет или говорит голосом, в свободной форме.'],
      ['ai', 'Голос в текст', 'Голосовые сообщения превращаются в текст и обрабатываются как обычные.'],
      ['ai', 'Выбор действия', 'Понимает вопрос и решает, что нужно: найти ответ, показать прайс или принять отзыв.'],
      ['code', 'Прайс и филиалы', 'Цены и адреса берутся из справочников, а не придумываются.'],
      ['code', 'Запись онлайн', 'Подсказывает филиал, мастеров на сегодня и даёт ссылку на онлайн-запись.'],
      ['human', 'Менеджер', 'Получает сложные обращения с деталями, его ответ приходит клиенту в тот же диалог.']
    ] },
    drone: { url: 'dron-postamat', nodes: [
      ['human', 'Клиент', 'Забирает посылку из автоматического постамата.'],
      ['code', 'Экран постамата', 'Прототип интерфейса для встроенного планшета.'],
      ['code', 'ПО постамата', 'Работает на встроенном компьютере и управляет всей логикой.'],
      ['code', 'Внешние сервисы', 'Пилот завода дронов «Транспорт будущего» и сервиса доставки «Самокат».'],
      ['code', 'PLC-контроллеры', 'Управление механикой постамата.'],
      ['code', 'Приём с дрона', 'Постамат не только выдаёт посылки, но и принимает их с дрона.']
    ] }
  };

  const stage = $('#stage'), box = $('#nodes'), wire = $('#wire'), packet = $('#packet');
  const info = $('#info'), count = $('#count'), link = $('#caseLink');
  // змейка: две колонки, три ряда
  const SLOT = [[0, 0], [1, 0], [1, 1], [0, 1], [0, 2], [1, 2]];
  let scheme = 'calls', els = [], pos = [], len = 0, t = 0, active = -1, hold = 0;

  const home = i => {
    const W = stage.clientWidth, H = stage.clientHeight, w = els[i].offsetWidth, h = els[i].offsetHeight;
    const [c, r] = SLOT[i];
    const side = Math.max(6, W * .03);
    const zig = r === 1 ? Math.min(14, W * .025) : 0;
    return { x: c ? W - w - side - zig : side + zig, y: 14 + r * ((H - h - 28) / 2) };
  };
  const place = () => {
    els.forEach((el, i) => { el.style.transform = `translate3d(${pos[i].x}px,${pos[i].y}px,0)`; });
    const c = els.map((el, i) => [pos[i].x + el.offsetWidth / 2, pos[i].y + el.offsetHeight / 2]);
    wire.setAttribute('d', 'M' + c.map(p => p.map(n => n.toFixed(1)).join(' ')).join(' L'));
    len = wire.getTotalLength();
  };
  const select = i => {
    if (i === active) return;
    active = i;
    els.forEach((el, k) => { el.classList.toggle('is-on', k === i); el.setAttribute('aria-pressed', k === i); });
    info.textContent = SCHEMES[scheme].nodes[i][2];
  };
  const springBack = i => {
    const from = { ...pos[i] }, to = home(i);
    if (reduce) { pos[i] = to; place(); return; }
    const M = window.Motion;
    const sx = M.S(from.x, [170, 14]), sy = M.S(from.y, [170, 14]);
    sx.t = to.x; sy.t = to.y;
    const el = els[i];
    M.run({
      frame: dt => { M.step(sx, dt); M.step(sy, dt); },
      render: () => { if (els[i] !== el || el.dataset.drag) return; pos[i] = { x: sx.x, y: sy.x }; place(); },
      done: () => els[i] !== el || !!el.dataset.drag || (M.rest(sx) && M.rest(sy))
    });
  };
  const drag = (el, i) => {
    let start = null, moved = false;
    el.addEventListener('pointerdown', e => {
      start = { x: e.clientX - pos[i].x, y: e.clientY - pos[i].y, cx: e.clientX, cy: e.clientY };
      moved = false; el.dataset.drag = '1'; el.setPointerCapture(e.pointerId);
      hold = performance.now() + 9000; select(i);
    });
    el.addEventListener('pointermove', e => {
      if (!start) return;
      if (Math.hypot(e.clientX - start.cx, e.clientY - start.cy) > 4) moved = true;
      if (!moved) return;
      pos[i] = { x: clamp(e.clientX - start.x, 0, stage.clientWidth - el.offsetWidth), y: clamp(e.clientY - start.y, 0, stage.clientHeight - el.offsetHeight) };
      place();
    });
    const end = () => { if (!start) return; start = null; delete el.dataset.drag; hold = performance.now() + 9000; if (moved) springBack(i); };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('click', () => { hold = performance.now() + 9000; select(i); });
  };
  const build = key => {
    const prev = pos.slice();
    scheme = key;
    const s = SCHEMES[key];
    box.textContent = '';
    els = s.nodes.map(([kind, title], i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'node k-' + kind; b.textContent = title;
      box.appendChild(b); drag(b, i);
      return b;
    });
    pos = els.map((_, i) => prev[i] || home(i));
    place();
    els.forEach((_, i) => springBack(i));
    const ai = s.nodes.filter(n => n[0] === 'ai').length;
    count.textContent = ai ? `ИИ в ${ai} блоках из ${s.nodes.length}` : 'Здесь ИИ нет совсем';
    link.href = 'https://llmtech.ru/portfolio/' + s.url;
    active = -1; t = 0; select(0);
  };
  $$('.tabs button').forEach(b => b.addEventListener('click', () => {
    $$('.tabs button').forEach(x => x.setAttribute('aria-pressed', x === b));
    hold = 0; build(b.dataset.s);
  }));

  let visible = true, last = 0;
  const tick = now => {
    const dt = Math.min(60, now - last || 16); last = now;
    if (visible && len) {
      if (now > hold) t = (t + dt / 15000) % 1;
      const p = wire.getPointAtLength(t * len);
      packet.setAttribute('cx', p.x); packet.setAttribute('cy', p.y);
      if (now > hold) select(Math.min(5, Math.round(t * 5)));
    }
    requestAnimationFrame(tick);
  };
  build('calls');
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(stage);
  if (!reduce) requestAnimationFrame(tick);
  let rw = stage.clientWidth;
  const relayout = () => { rw = stage.clientWidth; pos = els.map((_, i) => home(i)); place(); };
  addEventListener('resize', () => { if (stage.clientWidth !== rw) relayout(); });
  document.fonts?.ready.then(relayout);

  /* ===== СЦЕНА: слои проекта в объёме ===== */
  const sec = $('#layers'), world = $('#world');
  const items = $$('.lay li'), plates = $$('.plate');
  const flat = () => matchMedia('(prefers-reduced-motion: reduce), (max-height: 540px)').matches;
  let cur = 4;
  const setLayer = l => {
    cur = l;
    items.forEach(li => li.classList.toggle('is-on', +li.dataset.l === l));
    plates.forEach(p => p.classList.toggle('is-on', +p.dataset.l === l));
  };
  const drawLayers = () => {
    const size = world.offsetWidth;
    let p = .5, open = 1;
    if (!flat()) {
      const r = sec.getBoundingClientRect();
      p = clamp((68 - r.top) / Math.max(1, r.height - innerHeight + 68));
      open = clamp(.25 + p / .16 * .75);
      const l = 4 - Math.min(4, Math.floor(clamp((p - .06) / .9) * 5));
      if (l !== cur) setLayer(l);
    }
    const gap = size * (.07 + .2 * open);
    plates.forEach(pl => {
      const l = +pl.dataset.l;
      // слои выше выбранного отъезжают, чтобы его было видно
      const lift = l > cur ? size * .16 : 0;
      pl.style.setProperty('--z', (l * gap + lift * open).toFixed(1) + 'px');
    });
    world.style.setProperty('--shift', (gap * 1.75).toFixed(1) + 'px');
    world.style.setProperty('--rz', (-52 + 16 * p).toFixed(2) + 'deg');
  };
  items.forEach(li => $('button', li).addEventListener('click', () => {
    const l = +li.dataset.l;
    if (flat()) { setLayer(l); drawLayers(); return; }
    const p = .06 + .9 * ((4 - l) + .5) / 5;
    scrollTo({ top: sec.offsetTop - 68 + p * (sec.offsetHeight - innerHeight + 68), behavior: 'smooth' });
  }));
  setLayer(4);

  /* ===== проверка задачи ===== */
  const why = $$('#why input'), pre = $$('#pre input'), meter = $$('.meter span'), verdict = $('#verdict');
  const judge = () => {
    const w = why.filter(i => i.checked).length, p = pre.filter(i => i.checked).length;
    [...why, ...pre].forEach((inp, i) => meter[i].classList.toggle('is-on', inp.checked));
    let msg;
    if (!w && !p) msg = 'Пока ничего не отмечено. С этим тоже можно прийти: на консультации разберёмся, нужен ли здесь проект.';
    else if (w < 2) msg = p === 3
      ? 'К запуску условия есть, но сначала стоит убедиться, что проект окупит усилия, и описать сценарий.'
      : 'Начать стоит с разбора процесса: понять объём, цену ошибки и описать основной сценарий с исключениями.';
    else msg = p === 3
      ? 'Задачу можно обсуждать предметно: основание есть и условия запуска проверены.'
      : `Проект выглядит оправданным. До запуска осталось закрыть условий: ${3 - p}. Они проверяются независимо от остального.`;
    verdict.textContent = msg;
  };
  [...why, ...pre].forEach(i => i.addEventListener('change', judge));

  const form = $('#leadForm');
  const scrollToEl = el => scrollTo({ top: el.getBoundingClientRect().top + scrollY - 68, behavior: reduce ? 'auto' : 'smooth' });
  $('#takeChecks').addEventListener('click', () => {
    const on = [...why, ...pre].filter(i => i.checked).map(i => i.value);
    const area = form.elements.message;
    if (on.length && (!area.value || area.value.startsWith('Уже есть: '))) area.value = 'Уже есть: ' + on.join('; ') + '.\nЗадача: ';
    scrollToEl($('#form'));
  });

  /* ===== маршрут и цифры ===== */
  const route = $('#route'), steps = $$('li', route);
  const drawRoute = () => {
    const r = route.getBoundingClientRect();
    const p = reduce ? 1 : clamp((innerHeight * .85 - r.top) / (innerHeight * .45 + (innerWidth <= 900 ? r.height * .7 : 0)));
    route.style.setProperty('--p', p.toFixed(3));
    steps.forEach((li, i) => li.classList.toggle('is-on', p >= i / steps.length + .02));
  };

  const nf = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  if (!reduce) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target, to = +el.dataset.count, t0 = performance.now();
      const step = now => {
        const k = clamp((now - t0) / 1100);
        el.textContent = nf(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }), { threshold: 1 });
    $$('[data-count]').forEach(el => io.observe(el));
  }

  let queued = false;
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      header.classList.toggle('is-scrolled', scrollY > 8);
      drawLayers(); drawRoute();
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  drawLayers(); drawRoute();

  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const href = a.getAttribute('href');
    const target = href === '#top' ? document.body : $(href);
    if (!target) return;
    e.preventDefault();
    if (href === '#top') scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    else scrollToEl(target);
  }));

  /* ===== ФОРМА -> Cloudflare Worker -> Telegram ===== */
  const msg = $('#formMsg');
  const fail = text => { msg.textContent = text; msg.classList.add('err'); };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = $('button[type="submit"]', form);
    const data = Object.fromEntries(new FormData(form));
    if (data._gotcha) return;
    msg.classList.remove('err'); msg.textContent = '';
    if (!data.name.trim() || !data.contact.trim()) return fail('Укажите имя и телефон или Telegram.');
    if (!data.consent) return fail('Отметьте согласие на обработку персональных данных.');
    const payload = { name: data.name.trim(), contact: data.contact.trim(), topic: data.topic };
    if (data.company.trim()) payload['Компания'] = data.company.trim();
    if (data.message.trim()) payload.message = data.message.trim();
    payload.source = 'LLM Technology, лендинг';
    btn.disabled = true; btn.textContent = 'Отправляем...';
    try {
      const resp = await fetch(LEAD_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      msg.textContent = 'Заявка отправлена. Свяжемся с вами по указанному контакту.';
      form.reset();
    } catch (err) {
      console.warn(err);
      fail('Заявка не отправилась. Напишите в Telegram @xtrueman или на info@llmtech.ru.');
    } finally {
      btn.disabled = false; btn.textContent = 'Отправить заявку';
    }
  });
})();
