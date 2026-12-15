(function () {
  'use strict';

  var tickets = [
    { id: 'RLY-2481', title: 'Ошибка 502 при оформлении подписки', pri: 'P1', tags: ['payments', 'api'], who: 'АК', name: 'Алина Крылова', time: '6 мин', sla: 'осталось 24 мин', src: 'Intercom', status: 'active',
      desc: 'Шлюз возвращает 502 на POST /v2/subscriptions у клиентов на тарифе Team. 37 обращений за последние 20 минут, все с одного региона.',
      log: ['Правило «Платежи» назначило владельца', '37 обращений сгруппированы в один инцидент'] },
    { id: 'RLY-2479', title: 'Webhook GitHub приходит дважды', pri: 'P2', tags: ['integrations'], who: 'ДМ', name: 'Денис Мартынов', time: '41 мин', sla: 'осталось 3 ч 10 мин', src: 'Sentry', status: 'pending',
      desc: 'Событие pull_request.closed доставляется два раза с интервалом 800 мс. Дубликаты создают повторные записи в релизной ленте.',
      log: ['Ожидает ответа от поддержки GitHub', 'Добавлен тег integrations'] },
    { id: 'RLY-2476', title: 'Экспорт отчёта в CSV обрезает кириллицу', pri: 'P2', tags: ['export', 'i18n'], who: 'ИС', name: 'Ирина Соколова', time: '2 ч', sla: 'осталось 5 ч 02 мин', src: 'Email', status: 'active',
      desc: 'Файл сохраняется в UTF-8 без BOM, Excel открывает его в Windows-1251. Воспроизводится на всех отчётах с русскими заголовками.',
      log: ['Назначено по тегу i18n', 'Воспроизведено на стенде staging'] },
    { id: 'RLY-2470', title: 'Не приходит письмо со сбросом пароля', pri: 'P3', tags: ['auth', 'email'], who: 'ТН', name: 'Тимур Нурланов', time: '5 ч', sla: 'осталось 1 д 4 ч', src: 'Форма на сайте', status: 'pending',
      desc: 'Письма на корпоративные домены с DMARC reject попадают в отказ. Для личных адресов доставка в норме.',
      log: ['Запрошены логи у почтового провайдера'] }
  ];
  var statusMap = { active: ['В работе', 'info'], pending: ['Ожидает', 'warn'], resolved: ['Решён', 'ok'] };
  var selected = 0;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Tabs ---------- */
  var crumbs = { inbox: 'Входящие', sla: 'Аналитика SLA', rules: 'Правила авто-триажа' };
  var metaTxt = { sla: 'период: 7 дней', rules: '4 правила · 3 активны' };

  function openTab(name) {
    $$('.tab').forEach(function (t) {
      var on = t.dataset.tab === name;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', on);
    });
    $$('.pane').forEach(function (p) { p.classList.toggle('is-on', p.id === 'pane-' + name); });
    $('#crumb').textContent = crumbs[name];
    if (name === 'inbox') updateMeta(); else $('#topMeta').textContent = metaTxt[name] === undefined ? '' : (name === 'rules' ? rulesMeta() : metaTxt[name]);
    if (name === 'sla') animateBars();
  }
  $$('.tab').forEach(function (t) { t.addEventListener('click', function () { openTab(t.dataset.tab); }); });

  /* ---------- Inbox ---------- */
  function openLeft() { return tickets.filter(function (t) { return t.status !== 'resolved'; }).length; }
  function updateMeta() {
    var n = openLeft();
    var risk = tickets.filter(function (t) { return t.pri === 'P1' && t.status !== 'resolved'; }).length;
    $('#topMeta').textContent = n + ' открыто · ' + risk + ' с риском по SLA';
    var c = $('#openCount');
    c.textContent = n;
    c.classList.toggle('is-zero', n === 0);
  }

  function renderList() {
    $('#ticketList').innerHTML = tickets.map(function (t, i) {
      var st = statusMap[t.status];
      return '<li><button type="button" class="row' + (i === selected ? ' is-sel' : '') + (t.status === 'resolved' ? ' is-done' : '') + '" data-i="' + i + '">' +
        '<span class="row__id mono">' + t.id + '</span>' +
        '<span class="row__title">' + t.title + '</span>' +
        '<span class="row__meta"><span class="pri pri--' + t.pri + '">' + t.pri + '</span>' +
        t.tags.map(function (g) { return '<span class="tag">' + g + '</span>'; }).join('') + '</span>' +
        '<span class="row__side"><span class="row__time mono">' + t.time + '</span>' +
        '<span class="dot dot--' + st[1] + '" title="' + st[0] + '"></span><span class="ava" title="' + t.name + '">' + t.who + '</span></span>' +
        '</button></li>';
    }).join('');
  }

  function renderDetail() {
    var t = tickets[selected], st = statusMap[t.status], done = t.status === 'resolved';
    $('#detail').innerHTML =
      '<div class="detail__id mono"><span>' + t.id + '</span><span>' + t.src + '</span></div>' +
      '<h3>' + t.title + '</h3>' +
      '<span class="pill"><span class="dot dot--' + st[1] + '"></span>' + st[0] + '</span>' +
      '<p>' + t.desc + '</p>' +
      '<dl class="kv"><dt>Исполнитель</dt><dd><span class="ava">' + t.who + '</span>' + t.name + '</dd>' +
      '<dt>Приоритет</dt><dd><span class="pri pri--' + t.pri + '">' + t.pri + '</span></dd>' +
      '<dt>SLA</dt><dd class="mono">' + (done ? 'выполнен' : t.sla) + '</dd></dl>' +
      '<div class="log">' + t.log.concat(done ? ['Тикет закрыт вручную'] : []).map(function (l) { return '<span><b>' + l + '</b></span>'; }).join('') + '</div>' +
      '<button type="button" class="btn ' + (done ? 'btn--done' : 'btn--primary') + '" id="closeBtn">' + (done ? 'Переоткрыть тикет' : 'Закрыть тикет') + '</button>';
    $('#closeBtn').addEventListener('click', toggleClose);
  }

  function selectTicket(i) { selected = (i + tickets.length) % tickets.length; renderList(); renderDetail(); }
  function toggleClose() {
    var t = tickets[selected];
    t.status = t.status === 'resolved' ? 'active' : 'resolved';
    renderList(); renderDetail(); updateMeta();
  }
  $('#ticketList').addEventListener('click', function (e) {
    var b = e.target.closest('.row');
    if (b) selectTicket(+b.dataset.i);
  });

  /* ---------- SLA ---------- */
  var days = [['Пн', 96], ['Вт', 97], ['Ср', 93], ['Чт', 98], ['Пт', 99], ['Сб', 98], ['Вс', 98]];
  $('#stats').innerHTML = [
    ['Соблюдение SLA', '98.2%', '+1.4 п.п. к прошлой неделе'],
    ['Первый ответ, медиана', '14 мин', 'было 22 мин'],
    ['Решено автоматически', '312', '41% от потока'],
    ['Нарушений SLA', '3', 'было 9']
  ].map(function (s) { return '<div class="stat"><small>' + s[0] + '</small><b>' + s[1] + '</b><span>' + s[2] + '</span></div>'; }).join('');
  $('#bars').innerHTML = days.map(function (d) {
    return '<div class="bar' + (d[1] < 95 ? ' is-low' : '') + '"><em>' + d[1] + '%</em><i data-h="' + ((d[1] - 80) * 5) + '"></i><span>' + d[0] + '</span></div>';
  }).join('');
  function animateBars() {
    var bars = $$('.bar i');
    bars.forEach(function (b) { b.style.height = '0'; });
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      bars.forEach(function (b) { b.style.height = b.dataset.h + '%'; });
    }); });
  }

  /* ---------- Rules ---------- */
  var rules = [
    { name: 'Ошибки оплаты', cond: 'текст содержит <u>«502», «платёж»</u>', act: 'приоритет P1, команда Платежи', hits: '58 срабатываний за неделю', on: true },
    { name: 'Дубликаты обращений', cond: 'схожесть заголовка <u>&gt; 0.86</u>', act: 'объединить в инцидент', hits: '124 срабатывания за неделю', on: true },
    { name: 'Вопросы по интеграциям', cond: 'источник <u>Sentry, GitHub</u>', act: 'тег integrations, владелец Денис М.', hits: '31 срабатывание за неделю', on: true },
    { name: 'Эскалация по SLA', cond: 'до нарушения SLA <u>&lt; 30 мин</u>', act: 'уведомить дежурного в Slack', hits: '7 срабатываний за неделю', on: false }
  ];
  function rulesMeta() { var n = rules.filter(function (r) { return r.on; }).length; return rules.length + ' правила · ' + n + ' активны'; }
  $('#rules').innerHTML = rules.map(function (r, i) {
    return '<li class="rule"><b>' + r.name + '</b><p>если ' + r.cond + '</p><p>то <u>' + r.act + '</u></p><span class="rule__hits">' + r.hits + '</span>' +
      '<button type="button" class="sw" role="switch" aria-label="Правило: ' + r.name + '" aria-checked="' + r.on + '" data-r="' + i + '"></button></li>';
  }).join('');
  $('#rules').addEventListener('click', function (e) {
    var s = e.target.closest('.sw');
    if (!s) return;
    var r = rules[+s.dataset.r];
    r.on = !r.on;
    s.setAttribute('aria-checked', r.on);
    $('#topMeta').textContent = rulesMeta();
  });

  /* ---------- Command palette ---------- */
  var pal = $('#palette'), palInput = $('#palInput'), palList = $('#palList'), cur = 0, shown = [], lastFocus = null;
  var commands = [
    { t: 'Перейти: Входящие', k: 'G I', kw: 'inbox тикеты обращения', run: function () { openTab('inbox'); } },
    { t: 'Перейти: Аналитика SLA', k: 'G A', kw: 'sla аналитика метрики', run: function () { openTab('sla'); } },
    { t: 'Перейти: Правила авто-триажа', k: 'G R', kw: 'rules правила автоматизация', run: function () { openTab('rules'); } },
    { t: 'Следующий тикет', k: 'J', kw: 'next дальше', run: function () { openTab('inbox'); selectTicket(selected + 1); } },
    { t: 'Предыдущий тикет', k: 'K', kw: 'prev назад', run: function () { openTab('inbox'); selectTicket(selected - 1); } },
    { t: 'Закрыть или переоткрыть выбранный тикет', k: 'E', kw: 'close resolve закрыть решить', run: function () { openTab('inbox'); toggleClose(); } }
  ];

  function renderPal() {
    var q = palInput.value.trim().toLowerCase();
    shown = commands.filter(function (c) { return !q || (c.t + ' ' + c.kw).toLowerCase().indexOf(q) !== -1; });
    cur = Math.min(cur, Math.max(shown.length - 1, 0));
    palList.innerHTML = shown.length ? shown.map(function (c, i) {
      return '<li><button type="button" role="option" class="cmd' + (i === cur ? ' is-sel' : '') + '" data-i="' + i + '"><span>' + c.t + '</span><kbd>' + c.k + '</kbd></button></li>';
    }).join('') : '<li class="pal__empty">Команда не найдена. Попробуйте «тикет» или «SLA».</li>';
  }
  function openPal() { lastFocus = document.activeElement; pal.hidden = false; palInput.value = ''; cur = 0; renderPal(); palInput.focus(); }
  function closePal() { pal.hidden = true; if (lastFocus) lastFocus.focus(); }
  function runCmd(i) { var c = shown[i]; if (!c) return; closePal(); c.run(); }

  $('#openPalette').addEventListener('click', openPal);
  $('#openPalette2').addEventListener('click', openPal);
  pal.addEventListener('click', function (e) {
    if (e.target.hasAttribute('data-close')) return closePal();
    var b = e.target.closest('.cmd');
    if (b) runCmd(+b.dataset.i);
  });
  palList.addEventListener('mousemove', function (e) {
    var b = e.target.closest('.cmd');
    if (b && +b.dataset.i !== cur) { cur = +b.dataset.i; renderPal(); }
  });
  palInput.addEventListener('input', function () { cur = 0; renderPal(); });
  palInput.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); cur = (cur + 1) % Math.max(shown.length, 1); renderPal(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); cur = (cur - 1 + shown.length) % Math.max(shown.length, 1); renderPal(); }
    else if (e.key === 'Enter') { e.preventDefault(); runCmd(cur); }
  });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.hidden ? openPal() : closePal(); }
    else if (e.key === 'Escape' && !pal.hidden) closePal();
  });

  /* ---------- Spotlight ---------- */
  var app = $('#app');
  app.addEventListener('mousemove', function (e) {
    var r = app.getBoundingClientRect();
    app.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    app.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });
  app.addEventListener('mouseleave', function () { app.style.setProperty('--mx', '50%'); app.style.setProperty('--my', '-40%'); });

  /* ================= Stage 2 ================= */
  var ARROW = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function stamp() { var d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
  function go(sel) { var el = $(sel); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }

  /* Navigation */
  $$('.nav a[href^="#"]:not([href="#"])').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); go(a.getAttribute('href')); });
  });
  $('#announce').addEventListener('click', function (e) { e.preventDefault(); go('#app'); openTab('rules'); });

  /* Auth modal */
  var auth = $('#auth'), authForm = $('#authForm'), authMode = 'signup', authLast = null, authBusy = false;
  function setMode(m) {
    authMode = m;
    $$('#authTabs button').forEach(function (b) { var on = b.dataset.mode === m; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on); });
    $('#teamField').hidden = m !== 'signup';
    var pl = $('#authPlan'); pl.hidden = m !== 'signup' || !pl.textContent;
    $('#authLabel').textContent = m === 'signup' ? 'Создать пространство' : 'Войти';
    $('#authMsg').textContent = ''; $('#authMsg').className = 'auth__msg';
  }
  function openAuth(m, plan) { authLast = document.activeElement; $('#authPlan').textContent = plan ? 'Тариф: ' + plan : ''; setMode(m); auth.hidden = false; authForm.elements.email.focus(); }
  function closeAuth() {
    auth.hidden = true; authBusy = false; $('#authSubmit').classList.remove('is-load');
    if (authLast && authLast.focus) authLast.focus();
  }
  $$('[data-auth]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); openAuth(b.dataset.auth, b.dataset.plan); }); });
  $('#authTabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b && !authBusy) setMode(b.dataset.mode); });
  auth.addEventListener('click', function (e) { if (e.target.hasAttribute('data-close-auth')) closeAuth(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !auth.hidden && pal.hidden) closeAuth(); });
  authForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (authBusy) return;
    var f = authForm.elements, msg = $('#authMsg'), err = '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim())) err = 'Укажите рабочий email в формате name@company.com';
    else if (authMode === 'signup' && f.team.value.trim().length < 2) err = 'Укажите название команды';
    else if (f.password.value.length < 8) err = 'Пароль должен содержать минимум 8 символов';
    if (err) { msg.textContent = err; msg.className = 'auth__msg is-err'; return; }
    authBusy = true; msg.textContent = ''; msg.className = 'auth__msg';
    $('#authSubmit').classList.add('is-load');
    setTimeout(function () {
      $('#authSubmit').classList.remove('is-load');
      msg.className = 'auth__msg is-ok';
      msg.textContent = authMode === 'signup' ? 'Рабочее пространство готово — демо-доступ активирован' : 'Вход выполнен — демо-доступ активирован';
      setTimeout(function () { if (!auth.hidden) { closeAuth(); authForm.reset(); } }, 1600);
    }, 1100);
  });

  /* Palette: section navigation */
  commands.push(
    { t: 'Перейти: Продукт', k: 'G P', kw: 'features возможности bento', run: function () { go('#features'); } },
    { t: 'Перейти: Интеграции', k: 'G N', kw: 'integrations github slack', run: function () { go('#integrations'); } },
    { t: 'Перейти: Документация', k: 'G D', kw: 'docs', run: function () { go('#docs'); } },
    { t: 'Перейти: Цены', k: 'G C', kw: 'pricing тарифы', run: function () { go('#pricing'); } },
    { t: 'Начать бесплатно', k: 'N', kw: 'signup регистрация создать', run: function () { openAuth('signup'); } },
    { t: 'Войти', k: 'L', kw: 'login вход', run: function () { openAuth('login'); } }
  );

  /* Card 1: rule builder */
  var mrules = [
    { n: 'Группировать дубликаты 502', c: 'схожесть > 0.86', t: 'кластер RLY-2481', a: 'объединить', on: true, log: '37 обращений объединены в RLY-2481' },
    { n: 'Авто-эскалация P1 в Slack', c: 'приоритет = P1', t: 'канал #oncall', a: 'уведомить', on: true, log: 'дежурная Алина Крылова уведомлена' },
    { n: 'Назначать по CODEOWNERS', c: 'путь /billing/**', t: '@payments-team', a: 'назначить', on: false, log: 'RLY-2479 назначен @payments-team' }
  ];
  var mlogItems = [['08:41:12', '«Группировать дубликаты 502» применено: 37 обращений в RLY-2481'], ['08:41:13', '«Авто-эскалация P1 в Slack» применено: #oncall уведомлён']];
  function renderMrules() {
    $('#mrules').innerHTML = mrules.map(function (r, i) {
      return '<li class="mr' + (r.on ? '' : ' is-off') + '"><b>' + r.n + '</b><div class="chain">' +
        '<span><em>ЕСЛИ</em>' + r.c.replace('>', '&gt;') + '</span>' + ARROW + '<span><em>ТО</em>' + r.t + '</span>' + ARROW + '<span><em>ДЕЙСТВИЕ</em>' + r.a + '</span></div>' +
        '<button type="button" class="sw" role="switch" aria-label="Правило: ' + r.n + '" aria-checked="' + r.on + '" data-m="' + i + '"></button></li>';
    }).join('');
  }
  function renderMlog() {
    $('#mlog').innerHTML = mlogItems.slice(0, 4).map(function (l) { return '<span><b>' + l[0] + '</b>' + l[1] + '</span>'; }).join('');
  }
  $('#mrules').addEventListener('click', function (e) {
    var s = e.target.closest('.sw'); if (!s) return;
    var r = mrules[+s.dataset.m]; r.on = !r.on;
    mlogItems.unshift([stamp(), '«' + r.n + '» ' + (r.on ? 'включено, применено: ' + r.log : 'отключено, новые обращения идут в ручную очередь')]);
    renderMrules(); renderMlog();
  });
  renderMrules(); renderMlog();

  /* Card 2: SLA timers */
  var levels = [
    { k: 'P1 — 30м', l: 30 * 60, e: 0.8, who: 'Алина Крылова', role: 'дежурная платформы' },
    { k: 'P2 — 4ч', l: 4 * 3600, e: 0.75, who: 'Денис Мартынов', role: 'инженер интеграций' },
    { k: 'P3 — 24ч', l: 24 * 3600, e: 0.7, who: 'Ирина Соколова', role: 'поддержка 2-й линии' }
  ];
  var lvIdx = 0, elapsed = Math.round(levels[0].l * 0.55);
  function fmt(s) {
    s = Math.max(0, Math.round(s));
    var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    return (h ? h + ':' + pad(m) : pad(m)) + ':' + pad(x);
  }
  $('#slaSeg').innerHTML = levels.map(function (v, i) { return '<button type="button" data-l="' + i + '" aria-pressed="' + (i === 0) + '">' + v.k + '</button>'; }).join('');
  function renderSla() {
    var v = levels[lvIdx], left = v.l - elapsed, past = elapsed >= v.l * v.e;
    $$('#slaSeg button').forEach(function (b, i) { b.classList.toggle('is-on', i === lvIdx); b.setAttribute('aria-pressed', i === lvIdx); });
    $('#slaTime').textContent = left > 0 ? fmt(left) : 'Просрочено';
    var fill = $('#slaFill'); fill.style.width = Math.min(100, elapsed / v.l * 100) + '%'; fill.classList.toggle('is-warn', past);
    $('#slaMark').style.left = v.e * 100 + '%';
    $('#slaInfo').innerHTML = '<dt>Порог эскалации</dt><dd class="mono">' + fmt(v.l * v.e) + ' (' + Math.round(v.e * 100) + '%)</dd>' +
      '<dt>Дежурный</dt><dd><span class="ava">' + v.who.split(' ').map(function (w) { return w[0]; }).join('') + '</span>' + v.who + '</dd>' +
      '<dt>Роль</dt><dd>' + v.role + '</dd>' +
      '<dt>Статус</dt><dd class="mono">' + (past ? 'эскалация выполнена' : 'до порога ' + fmt(v.l * v.e - elapsed)) + '</dd>';
  }
  function pickLevel(i) { if (i === lvIdx) return; lvIdx = i; elapsed = Math.round(levels[i].l * 0.55); renderSla(); }
  $('#slaSeg').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) pickLevel(+b.dataset.l); });
  $('#slaSeg').addEventListener('mouseover', function (e) { var b = e.target.closest('button'); if (b) pickLevel(+b.dataset.l); });
  setInterval(function () { if (document.hidden) return; if (elapsed < levels[lvIdx].l) elapsed++; renderSla(); }, 1000);
  renderSla();

  /* Card 3: deduplication */
  var dupN = 42, simBusy = false;
  function spawnChip() {
    var c = document.createElement('span');
    c.className = 'chip'; c.textContent = 'evt_' + Math.floor(Math.random() * 65535).toString(16).padStart(4, '0');
    c.style.left = Math.floor(Math.random() * 62 + 4) + '%';
    $('#chips').appendChild(c);
    setTimeout(function () { c.remove(); }, 950);
  }
  $('#simBtn').addEventListener('click', function () {
    if (simBusy) return;
    simBusy = true; this.disabled = true;
    var btn = this, add = 9 + Math.floor(Math.random() * 7), n = 0;
    $('#fnode').classList.add('is-pulse');
    var iv = setInterval(function () {
      n++; dupN++; spawnChip();
      $('#dupN').textContent = dupN; $('#rootN').textContent = 'RLY-2481 · объединено ' + dupN;
      if (n >= add) {
        clearInterval(iv);
        setTimeout(function () { $('#fnode').classList.remove('is-pulse'); btn.disabled = false; simBusy = false; }, 800);
      }
    }, 110);
  });

  /* Card 4: keyboard-first */
  var keys = [
    { k: 'C', l: 'Создать тикет', id: 'RLY-2482', st: ['Черновик', 'warn'], txt: 'Тикет создан, заголовок взят из выделенного текста.', ms: 41 },
    { k: 'A', l: 'Назначить', id: 'RLY-2481', st: ['В работе', 'info'], txt: 'Исполнитель: Алина Крылова. Уведомление ушло в Slack.', ms: 29 },
    { k: 'E', l: 'Закрыть', id: 'RLY-2481', st: ['Решён', 'ok'], txt: 'Тикет закрыт, SLA выполнен с запасом 11 минут.', ms: 36 },
    { k: '⌘K', l: 'Палитра команд', id: 'Палитра', st: ['Открыта', 'info'], txt: 'Поиск по тикетам, разделам и действиям из любого места.', ms: 18 }
  ];
  function showKey(i) {
    var d = keys[i];
    $$('#kbKeys .key').forEach(function (b, j) { b.classList.toggle('is-on', j === i); b.setAttribute('aria-pressed', j === i); });
    $('#kbOut').innerHTML = '<span class="mono t">' + d.id + '</span><span class="pill"><span class="dot dot--' + d.st[1] + '"></span>' + d.st[0] + '</span><span>' + d.txt + '</span><span class="mono ms">выполнено за ' + d.ms + ' мс</span>';
  }
  $('#kbKeys').innerHTML = keys.map(function (d, i) { return '<button type="button" class="key" data-k="' + i + '" aria-pressed="false"><kbd>' + d.k + '</kbd>' + d.l + '</button>'; }).join('');
  $('#kbKeys').addEventListener('click', function (e) { var b = e.target.closest('.key'); if (b) showKey(+b.dataset.k); });
  showKey(0);

  /* Integrations */
  var ico = {
    github: '<circle cx="4" cy="3.5" r="1.5"/><circle cx="4" cy="12.5" r="1.5"/><circle cx="12" cy="6" r="1.5"/><path d="M4 5v6M12 7.5c0 2-3 2.5-8 4"/>',
    slack: '<path d="M6 2v12M10 2v12M2 6h12M2 10h12"/>',
    linear: '<circle cx="8" cy="8" r="5.5"/><path d="M3.5 7.5l5 5M6 4.5l5.5 5.5"/>',
    sentry: '<path d="M2.5 13 8 3.5 13.5 13"/><path d="M5 10.5c2.5.3 4 1.8 4.3 3"/>',
    intercom: '<rect x="2" y="3" width="12" height="8.5" rx="2"/><path d="M5 14l2-2.5M5.5 6.5v1.5M8 6v2.5M10.5 6.5v1.5"/>',
    db: '<ellipse cx="8" cy="4" rx="5" ry="2"/><path d="M3 4v8c0 1.1 2.2 2 5 2s5-.9 5-2V4M3 8c0 1.1 2.2 2 5 2s5-.9 5-2"/>'
  };
  var ints = [
    { n: 'GitHub', g: 'dev', i: 'github', on: true, d: 'Привязка тикетов к PR, назначение по CODEOWNERS.', s: 'Синхронизация 12 с назад · 1 482 события за 24 ч',
      p: { event: 'pull_request.merged', repo: 'atlas/billing-api', pr: 1893, closes: ['RLY-2481'], merged_by: 'akrylova' } },
    { n: 'Slack', g: 'comm', i: 'slack', on: true, d: 'Эскалации и сводки по SLA в каналы дежурных.', s: 'Синхронизация 4 с назад · 96 сообщений за 24 ч',
      p: { channel: '#oncall', type: 'escalation', ticket: 'RLY-2481', priority: 'P1', sla_left_sec: 1440, assignee: '@akrylova' } },
    { n: 'Linear', g: 'dev', i: 'linear', on: true, d: 'Двусторонняя связь инцидентов и задач разработки.', s: 'Синхронизация 31 с назад · 214 изменений за 24 ч',
      p: { action: 'sync', issue: 'ENG-904', linked: 'RLY-2479', state: 'In Progress', team: 'Platform' } },
    { n: 'Sentry', g: 'dev', i: 'sentry', on: true, d: 'Ошибки с трассировкой становятся тикетами автоматически.', s: 'Синхронизация 2 с назад · 3 870 событий за 24 ч',
      p: { issue: 'BILLING-4F2', level: 'error', events: 37, first_seen: '2026-12-15T08:41:12Z', relay_ticket: 'RLY-2481' } },
    { n: 'Intercom', g: 'comm', i: 'intercom', on: false, d: 'Диалоги с клиентами попадают во входящие с контекстом.', s: 'Не подключено · настройка занимает около 2 минут',
      p: { conversation: 'cnv_19ac', source: 'intercom', subject: 'Не проходит оплата', plan: 'Team', to: 'relay/inbox' } },
    { n: 'PostgreSQL / Webhooks', g: 'dev', i: 'db', on: false, d: 'Исходящие события в вашу базу или любой HTTP-эндпоинт.', s: 'Не подключено · настройка занимает около 2 минут',
      p: { url: 'https://hooks.atlas.dev/relay', events: ['ticket.created', 'ticket.resolved'], signature: 'hmac-sha256', retries: 5 } }
  ];
  var filters = [['all', 'Все'], ['dev', 'Трекеры и код'], ['comm', 'Каналы связи']], curFilter = 'all', curInt = 0;
  $('#intFilters').innerHTML = filters.map(function (f, i) { return '<button type="button" class="fbtn' + (i === 0 ? ' is-on' : '') + '" data-f="' + f[0] + '" aria-pressed="' + (i === 0) + '">' + f[1] + '</button>'; }).join('');
  $('#igrid').innerHTML = ints.map(function (x, i) {
    return '<button type="button" class="int" data-i="' + i + '" data-g="' + x.g + '" aria-pressed="false"><span class="int__top"><span class="int__logo"><svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ico[x.i] + '</svg></span>' +
      '<span class="int__st"><span class="dot ' + (x.on ? 'dot--ok' : 'dot--off') + '"></span>' + (x.on ? 'Подключено' : 'Доступно') + '</span></span><span><b>' + x.n + '</b><span class="d">' + x.d + '</span></span></button>';
  }).join('');
  function showInt(i) {
    curInt = i; var x = ints[i];
    $$('#igrid .int').forEach(function (b) { var on = +b.dataset.i === i; b.classList.toggle('is-sel', on); b.setAttribute('aria-pressed', on); });
    $('#ipanel').innerHTML = '<div class="ipanel__info"><h4>' + x.n + '</h4><span class="int__st"><span class="dot ' + (x.on ? 'dot--ok' : 'dot--off') + '"></span>' + (x.on ? 'Подключено' : 'Доступно') + '</span><span>' + x.s + '</span>' +
      '<span class="mono">' + (x.on ? 'Последний пейлоад' : 'Пример пейлоада') + '</span></div><pre>' + JSON.stringify(x.p, null, 2).replace(/</g, '&lt;') + '</pre>';
  }
  $('#igrid').addEventListener('click', function (e) { var b = e.target.closest('.int'); if (b) showInt(+b.dataset.i); });
  $('#intFilters').addEventListener('click', function (e) {
    var b = e.target.closest('.fbtn'); if (!b) return;
    curFilter = b.dataset.f;
    $$('#intFilters .fbtn').forEach(function (x) { var on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on); });
    var first = -1;
    $$('#igrid .int').forEach(function (c) { var show = curFilter === 'all' || c.dataset.g === curFilter; c.hidden = !show; if (show && first < 0) first = +c.dataset.i; });
    if (ints[curInt].g !== curFilter && curFilter !== 'all') showInt(first);
  });
  showInt(0);

  /* Scroll reveal */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }) : null;
  $$('.reveal').forEach(function (el) { if (io) io.observe(el); else el.classList.add('is-in'); });

  /* ================= Stage 3 ================= */
  function plural(n, a, b, c) { var m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : (m >= 2 && m <= 4 && (h < 10 || h >= 20) ? b : c); }

  /* Generic modals: demo request and info */
  var demo = $('#demo'), info = $('#info'), modalLast = null;
  function openModal(m) {
    modalLast = document.activeElement; m.hidden = false;
    var f = m.querySelector('input,textarea,select'); if (f) f.focus(); else m.querySelector('.x').focus();
  }
  function closeModal(m) { m.hidden = true; if (modalLast && modalLast.focus) modalLast.focus(); }
  [demo, info].forEach(function (m) {
    m.addEventListener('click', function (e) { if (e.target.closest('[data-close-modal]')) closeModal(m); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !pal.hidden) return;
    [demo, info].forEach(function (m) { if (!m.hidden) closeModal(m); });
  });
  $$('[data-demo]').forEach(function (b) { b.addEventListener('click', function () { openModal(demo); }); });
  var infos = {
    status: ['Статус системы', ['API и webhook-шлюз: работает, 99.98% за последние 90 дней.', 'Среднее время триажа нового инцидента: 138 мс. Критических инцидентов за квартал: 0.']],
    api: ['Справочник API', ['Эндпоинты версионируются в пути: /v2/events, /v2/tickets, /v2/rules. Аутентификация через заголовок Authorization: Bearer с ключом рабочего пространства.', 'Лимит: 600 запросов в минуту на ключ. При превышении возвращается 429 с заголовком Retry-After.']],
    privacy: ['Политика конфиденциальности', ['RELAY обрабатывает содержимое обращений только для классификации, группировки и маршрутизации. Данные не используются для обучения моделей.', 'Срок хранения задаётся на уровне рабочего пространства: от 30 дней до бессрочного. Удалённый тикет исчезает из индексов и резервных копий в течение 35 дней.']],
    terms: ['Условия использования', ['Сервис предоставляется по подписке на рабочее пространство. Администратор отвечает за доступы участников и за правила, которые он деплоит.', 'Starter бесплатен без ограничения по сроку в пределах лимитов тарифа. Перед первым списанием по Team приходит уведомление за 3 дня.']],
    security: ['Безопасность', ['Шифрование AES-256 в хранилище и TLS 1.3 при передаче. Webhook подписываются HMAC-SHA256, ключи привязаны к окружению и ротируются командой relay keys rotate.', 'Аудит-логи фиксируют каждое изменение правил и доступов. На Enterprise доступны SSO/SAML и выделенный кластер.']]
  };
  $$('[data-info]').forEach(function (b) {
    b.addEventListener('click', function () {
      var d = infos[b.dataset.info];
      $('#infoTitle').textContent = d[0];
      $('#infoBody').innerHTML = d[1].map(function (t) { return '<p>' + t + '</p>'; }).join('');
      openModal(info);
    });
  });
  $('#demoForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target.elements, msg = $('#demoMsg'), btn = $('#demoSubmit'), err = '';
    if (btn.classList.contains('is-load')) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim())) err = 'Укажите рабочий email в формате name@company.com';
    else if (f.company.value.trim().length < 2) err = 'Укажите название компании';
    if (err) { msg.textContent = err; msg.className = 'auth__msg is-err'; return; }
    msg.textContent = ''; msg.className = 'auth__msg'; btn.classList.add('is-load');
    setTimeout(function () {
      btn.classList.remove('is-load'); msg.className = 'auth__msg is-ok';
      msg.textContent = 'Запрос принят — инженер свяжется с вами в течение рабочего дня';
      setTimeout(function () { if (!demo.hidden) { closeModal(demo); e.target.reset(); msg.textContent = ''; } }, 1800);
    }, 1100);
  });

  /* Palette and hero buttons */
  $('#openPalette3').addEventListener('click', openPal);
  commands.push(
    { t: 'Перейти: Вопросы и ответы', k: 'G F', kw: 'faq вопросы', run: function () { go('#faq'); } },
    { t: 'Запросить демо Enterprise', k: 'D', kw: 'demo enterprise связаться', run: function () { openModal(demo); } }
  );

  /* Docs: syntax highlight, tabs, copy */
  function hl(src, lang) {
    var kw = { cli: 'npm|install|login|keys|create|rules|deploy', js: 'import|from|const|await|new|true|false', yml: 'true|false' }[lang];
    var re = new RegExp('(#[^\\n]*)|("[^"\\n]*")|(--[\\w-]+)|\\b(' + kw + ')\\b|\\b(\\d+(?:\\.\\d+)?)\\b|([\\w-]+)(?=:\\s|:$)', 'gm');
    return src.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(re, function (m, c, s, fl, k, n, y) {
      var cls = c ? 'c' : s ? 's' : fl ? 'f' : k ? 'k' : n ? 'n' : 'y';
      return '<span class="tk-' + cls + '">' + m + '</span>';
    });
  }
  var codes = [
    { l: 'CLI', lang: 'cli', t: '# 1. Установка\nnpm install -g @relay/cli\n\n# 2. Авторизация и webhook-ключ\nrelay login\nrelay keys create --name ci-prod --scope webhook\n\n# 3. Деплой правил\nrelay rules deploy ./rules.yaml\n' },
    { l: 'Node.js SDK', lang: 'js', t: 'import { Relay } from "@relay/sdk";\n\nconst relay = new Relay({\n  key: process.env.RELAY_WEBHOOK_KEY,\n});\n\nawait relay.events.send({\n  source: "api-gateway",\n  title: "502 на POST /v2/subscriptions",\n  severity: "error",\n  fingerprint: "billing:subscriptions:502",\n});\n' },
    { l: 'rules.yaml', lang: 'yml', t: 'version: 1\nrules:\n  - name: group-502-duplicates\n    when:\n      similarity: 0.86\n      text_contains: ["502"]\n    then:\n      cluster: true\n      priority: P1\n      notify: "#oncall"\n  - name: assign-by-owners\n    when:\n      path: "/billing/**"\n    then:\n      assign: "@payments-team"\n' }
  ];
  var codeIdx = 0, copyTimer;
  var COPY_ICON = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="5" y="5" width="8.5" height="8.5" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M10.5 3.5V3A1.5 1.5 0 0 0 9 1.5H4A1.5 1.5 0 0 0 2.5 3v5A1.5 1.5 0 0 0 4 9.5h.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>Копировать';
  var DONE_ICON = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>Скопировано';
  $('#termTabs').innerHTML = codes.map(function (c, i) { return '<button type="button" role="tab" data-c="' + i + '">' + c.l + '</button>'; }).join('');
  function renderCode() {
    var c = codes[codeIdx];
    $$('#termTabs button').forEach(function (b, i) { b.classList.toggle('is-on', i === codeIdx); b.setAttribute('aria-selected', i === codeIdx); });
    $('#termCode').innerHTML = hl(c.t, c.lang);
    clearTimeout(copyTimer); $('#copyBtn').classList.remove('is-done'); $('#copyBtn').innerHTML = COPY_ICON;
  }
  $('#termTabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { codeIdx = +b.dataset.c; renderCode(); } });
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
    return new Promise(function (res, rej) {
      var a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0';
      document.body.appendChild(a); a.select();
      try { document.execCommand('copy') ? res() : rej(); } catch (x) { rej(x); }
      a.remove();
    });
  }
  $('#copyBtn').addEventListener('click', function () {
    var btn = this;
    copyText(codes[codeIdx].t).then(function () {
      btn.classList.add('is-done'); btn.innerHTML = DONE_ICON;
      clearTimeout(copyTimer);
      copyTimer = setTimeout(function () { btn.classList.remove('is-done'); btn.innerHTML = COPY_ICON; }, 2000);
    }, function () {});
  });
  renderCode();

  /* Pricing */
  var seatsEl = $('#seats'), period = 'm', UNIT = 12;
  function usd(n) { return '$' + n.toLocaleString('ru-RU', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function renderPrice() {
    var n = +seatsEl.value, unit = period === 'y' ? UNIT * 0.8 : UNIT, mo = Math.round(n * unit * 100) / 100;
    $('#seatsOut').textContent = n + ' ' + plural(n, 'инженер', 'инженера', 'инженеров');
    $('#teamPrice').textContent = usd(mo);
    $('#teamNote').textContent = n + ' × ' + usd(unit) + (period === 'y' ? ' · ' + usd(Math.round(mo * 12)) + ' в год' : ' · оплата помесячно');
    seatsEl.style.setProperty('--v', (n - 5) / 95 * 100 + '%');
  }
  seatsEl.addEventListener('input', renderPrice);
  $('#period').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    period = b.dataset.p; this.dataset.p = period;
    $$('#period button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    renderPrice();
  });
  renderPrice();

  /* FAQ */
  var faq = [
    ['Где хранятся данные и кто имеет к ним доступ?', 'Данные шифруются AES-256 в хранилище и TLS 1.3 при передаче. Доступ сотрудников RELAY к содержимому тикетов выключен по умолчанию и выдаётся только на время расследования с записью в аудит-лог. Регион хранения, EU или US, выбирается при создании пространства.'],
    ['Как достигается время триажа менее 140 мс?', 'Классификация и кластеризация выполняются при приёме события, в памяти узла, до записи в основное хранилище. Модель схожести загружена локально, внешних вызовов на горячем пути нет.'],
    ['Как перенести очередь из Jira или Linear?', 'Команда <code>relay import jira --project ENG</code> переносит тикеты, комментарии и вложения. Исходные идентификаторы сохраняются как внешние ссылки, двусторонняя синхронизация остаётся включённой до полного перехода. 10 000 тикетов импортируются примерно за 15 минут.'],
    ['Какие лимиты у API и webhook-шлюза?', '600 запросов в минуту на ключ, пакетная отправка до 100 событий за вызов. При превышении возвращается 429 с заголовком <code>Retry-After</code>. События с одинаковым fingerprint повторно не тарифицируются.'],
    ['Что будет с событиями, если RELAY недоступен?', 'SDK буферизует события до 24 часов и доставляет их повторно с нарастающей паузой. Правила версионируются в репозитории: откат выполняется командой <code>relay rules deploy</code> с предыдущего коммита.']
  ];
  $('#faqList').innerHTML = faq.map(function (f, i) {
    return '<div class="faq__item"><h3><button type="button" class="faq__q" id="fq' + i + '" aria-expanded="false" aria-controls="fa' + i + '"><span>' + f[0] + '</span>' +
      '<svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button></h3>' +
      '<div class="faq__a" id="fa' + i + '" role="region" aria-labelledby="fq' + i + '"><div><p>' + f[1] + '</p></div></div></div>';
  }).join('');
  $('#faqList').addEventListener('click', function (e) {
    var q = e.target.closest('.faq__q'); if (!q) return;
    var open = q.getAttribute('aria-expanded') !== 'true';
    q.setAttribute('aria-expanded', open);
    q.closest('.faq__item').classList.toggle('is-open', open);
  });

  /* Global hotkeys: J K E A C (ignored while typing or when a dialog is open) */
  var team = [['АК', 'Алина Крылова'], ['ДМ', 'Денис Мартынов'], ['ИС', 'Ирина Соколова'], ['ТН', 'Тимур Нурланов']], draftN = 0;
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    var t = e.target;
    if (t && t.closest && t.closest('input,textarea,select,[contenteditable="true"],[contenteditable=""]')) return;
    if (!pal.hidden || !auth.hidden || !demo.hidden || !info.hidden) return;
    if (!$('#pane-inbox').classList.contains('is-on')) return;
    var c = e.code;
    if (c === 'KeyJ') selectTicket(selected + 1);
    else if (c === 'KeyK') selectTicket(selected - 1);
    else if (c === 'KeyE') toggleClose();
    else if (c === 'KeyA') {
      var tk = tickets[selected], i = 0;
      team.forEach(function (m, j) { if (m[1] === tk.name) i = j; });
      var nx = team[(i + 1) % team.length];
      tk.who = nx[0]; tk.name = nx[1]; tk.log.unshift('Назначен: ' + nx[1]);
      renderList(); renderDetail();
    } else if (c === 'KeyC') {
      tickets.unshift({ id: 'RLY-' + (2482 + draftN++), title: 'Новый тикет (черновик)', pri: 'P3', tags: ['draft'], who: 'АК', name: 'Алина Крылова', time: 'сейчас', sla: 'осталось 1 д', src: 'Клавиатура', status: 'pending', desc: 'Черновик создан с клавиатуры. Добавьте заголовок и описание.', log: ['Создан горячей клавишей C'] });
      selected = 0; renderList(); renderDetail(); updateMeta();
    } else return;
    e.preventDefault();
  });

  $$('.reveal').forEach(function (el) { if (io) io.observe(el); else el.classList.add('is-in'); });

  renderList(); renderDetail(); updateMeta();
})();