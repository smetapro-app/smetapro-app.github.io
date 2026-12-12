/* profile-nickname-patch.js — v6.0 (ник + окно файлов, всё в одном файле)
 * Подключается последним скриптом в index.html:
 *   <script src="profile-nickname-patch.js"></script>
 * index.html менять НЕ нужно — здесь два независимых модуля:
 *
 * Модуль 1 — ник профиля (v5.9, без фоновых таймеров):
 *  - имя ИИ «Мета» в шапке (.logo) и заголовке превью (.ptitle),
 *    если там «Разработчик»/«Developer»/пусто;
 *  - подпись скиллов «...для Разработчика» → «...для Меты»;
 *  - ник пользователя — ТОЛЬКО в карточке профиля (.profileCard .pname);
 *  - поле редактора профиля «Никнейм ассистента» → «Твой ник».
 *
 * Модуль 2 — окно «Что сделано с файлами»:
 *  - под сообщениями бота с файлами появляется кнопка «🗂 Что сделано с файлами»;
 *  - в окне — список файлов, для data:/blob: ссылок содержимое можно
 *    развернуть и прокручивать прямо в окне;
 *  - кнопки «↗ Открыть сайт» и «⬇ Скачать» работают как раньше;
 *  - окно можно свернуть и снова открыть.
 */
(function () {
  'use strict';
  if (window.__metaPatch60) return;
  window.__metaPatch60 = true;

  /* ==================== Модуль 1: ник профила ==================== */

  var AI_NAME = 'Мета';
  var WRONG = { 'Разработчик': 1, 'разработчик': 1, 'Developer': 1, 'developer': 1 };
  var NICK_KEYS = ['metaProfileNick', 'metaNick', 'profileNick', 'metaUserNick'];

  function readNick() {
    try {
      for (var i = 0; i < NICK_KEYS.length; i++) {
        var raw = null;
        try { raw = localStorage.getItem(NICK_KEYS[i]); } catch (e) { raw = null; }
        if (raw) {
          try {
            var v = JSON.parse(raw);
            if (typeof v === 'string' && v.trim()) return v.trim();
          } catch (e) { /* ignore */ }
        }
      }
      var p = null;
      try {
        p = JSON.parse(localStorage.getItem('metaProfile') || localStorage.getItem('profile') || 'null');
      } catch (e) { p = null; }
      if (p && typeof p === 'object') {
        var cand = p.nick || p.userNick || p.nickname;
        if (typeof cand === 'string' && cand.trim() && cand.trim() !== AI_NAME) return cand.trim();
      }
    } catch (e) { /* ignore */ }
    return '';
  }

  function writeNick(nick) {
    try {
      var key = null;
      for (var i = 0; i < NICK_KEYS.length; i++) {
        try { if (localStorage.getItem(NICK_KEYS[i]) !== null) { key = NICK_KEYS[i]; break; } } catch (e) {}
      }
      if (!key) key = 'metaProfileNick';
      localStorage.setItem(key, JSON.stringify(nick));
    } catch (e) { /* ignore */ }
  }

  function setText(el, text) {
    if (el && el.textContent !== text) el.textContent = text;
  }

  function applyAll() {
    try {
      var heads = document.querySelectorAll('.logo, .ptitle');
      for (var i = 0; i < heads.length; i++) {
        var t = (heads[i].textContent || '').trim();
        if (WRONG[t] || t === '') setText(heads[i], AI_NAME);
      }
      var subs = document.querySelectorAll('.sk-sub');
      for (var j = 0; j < subs.length; j++) {
        var txt = subs[j].textContent || '';
        if (/для\s+Разработчика/i.test(txt)) {
          setText(subs[j], txt.replace(/для\s+Разработчика/ig, 'для Меты'));
        }
      }
      var cards = document.querySelectorAll('.profileCard .pname');
      var want = readNick() || AI_NAME;
      for (var k = 0; k < cards.length; k++) {
        setText(cards[k], want);
      }
      var labels = document.querySelectorAll('label');
      for (var m = 0; m < labels.length; m++) {
        var l = labels[m];
        if ((l.textContent || '').trim() === 'Никнейм ассистента') {
          setText(l, 'Твой ник');
          var inp = (l.getAttribute('for') && document.getElementById(l.getAttribute('for'))) ||
                    (l.parentElement && l.parentElement.querySelector('input'));
          if (inp && inp.placeholder !== 'Например: Андрей') inp.placeholder = 'Например: Андрей';
        }
      }
    } catch (e) { /* никогда не роняем страницу */ }
  }

  /* синхронизация ника из редактора (пассивный слушатель, безопасен) */
  try {
    document.addEventListener('input', function (e) {
      try {
        var t = e.target;
        if (!t || t.tagName !== 'INPUT') return;
        var box = t.closest && t.closest('.sheet, #modal, form');
        var lbl = box && box.querySelector && box.querySelector('label[for="' + t.id + '"]');
        if (lbl && (lbl.textContent || '').trim() === 'Твой ник') {
          var v = (t.value || '').trim();
          if (v && v !== AI_NAME) writeNick(v);
        }
      } catch (err) { /* ignore */ }
    });
    window.addEventListener('storage', function () { try { applyAll(); } catch (e) {} });
  } catch (e) { /* ignore */ }

  /* ОДИН запуск при загрузке — без фоновых таймеров */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { try { applyAll(); } catch (e) {} });
  } else {
    applyAll();
  }

  /* ==================== Модуль 2: окно «Что сделано с файлами» ==================== */

  function fvBuildRow(name, href, isDownload) {
    var row = document.createElement('div');
    row.setAttribute('style', 'display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-bottom:1px solid var(--border,#1c4429);');

    var head = document.createElement('div');
    head.setAttribute('style', 'display:flex;align-items:center;gap:8px;');
    var icon = document.createElement('span');
    icon.textContent = '📄';
    var title = document.createElement('b');
    title.textContent = name || 'файл';
    title.setAttribute('style', 'font-family:var(--mono,monospace);font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;');
    head.appendChild(icon);
    head.appendChild(title);

    var tools = document.createElement('div');
    tools.setAttribute('style', 'display:flex;gap:6px;flex-wrap:wrap;');

    /* прокручиваемый просмотр содержимого для data:/blob: ссылок */
    if (href && /^data:|^blob:/.test(href)) {
      var viewBtn = document.createElement('button');
      viewBtn.type = 'button';
      viewBtn.textContent = '👁 Смотреть в окне';
      viewBtn.setAttribute('style', 'padding:6px 10px;border-radius:8px;background:var(--panel2,#122a1a);' +
        'border:1px solid var(--green,#2bff88);color:var(--green,#2bff88);font-size:12px;cursor:pointer;');
      var pre = document.createElement('div');
      pre.setAttribute('style', 'display:none;max-height:260px;overflow:auto;background:var(--panel2,#122a1a);' +
        'border-radius:8px;padding:8px;font-family:var(--mono,monospace);font-size:11.5px;white-space:pre-wrap;' +
        'word-break:break-word;color:var(--muted,#8fc4a5);-webkit-overflow-scrolling:touch;');
      viewBtn.addEventListener('click', function () {
        try {
          if (pre.style.display === 'none') {
            if (!pre.dataset.loaded) {
              fetch(href).then(function (r) { return r.text(); }).then(function (txt) {
                pre.textContent = txt.slice(0, 20000);
                pre.dataset.loaded = '1';
              }).catch(function () { pre.textContent = 'Не удалось прочитать содержимое.'; });
            }
            pre.style.display = 'block';
            viewBtn.textContent = '🔼 Свернуть';
          } else {
            pre.style.display = 'none';
            viewBtn.textContent = '👁 Смотреть в окне';
          }
        } catch (e) {}
      });
      tools.appendChild(viewBtn);
      row.appendChild(pre);
    }

    if (href) {
      var openLink = document.createElement('a');
      openLink.href = href;
      if (isDownload) { openLink.textContent = '⬇ Скачать'; }
      else { openLink.target = '_blank'; openLink.rel = 'noopener'; openLink.textContent = '↗ Открыть сайт'; }
      openLink.setAttribute('style', 'padding:6px 10px;border-radius:8px;background:linear-gradient(135deg,var(--green,#2bff88),var(--green2,#00c266));' +
        'color:#04170c;font-size:12px;font-weight:700;text-decoration:none;');
      tools.appendChild(openLink);
    }

    row.appendChild(head);
    row.appendChild(tools);
    return row;
  }

  function fvBuildList(msg) {
    var wrap = document.createElement('div');
    try {
      var chips = msg.querySelectorAll('.filechip');
      for (var i = 0; i < chips.length; i++) {
        var chipLink = chips[i].querySelector('a[href]') || (chips[i].tagName === 'A' && chips[i].href ? chips[i] : null);
        wrap.appendChild(fvBuildRow((chips[i].textContent || '').replace(/[×✕✖]/g, '').trim(), chipLink ? chipLink.href : null, false));
      }
      if (!chips.length) {
        var links = msg.querySelectorAll('a.dl, a[download], a[target="_blank"]');
        for (var j = 0; j < links.length; j++) {
          var a = links[j];
          wrap.appendChild(fvBuildRow((a.textContent || '').trim() || 'файл', a.href,
            a.hasAttribute('download') || /скача/i.test(a.textContent || '')));
        }
      }
    } catch (e) { /* ignore */ }
    if (!wrap.children.length) {
      var empty = document.createElement('div');
      empty.textContent = 'Файлов в этом сообщении нет.';
      empty.setAttribute('style', 'padding:10px 12px;color:var(--muted,#8fc4a5);font-size:12.5px;');
      wrap.appendChild(empty);
    }
    return wrap;
  }

  function fvAddButtons() {
    try {
      var msgs = document.querySelectorAll('.msg.bot');
      for (var i = 0; i < msgs.length; i++) {
        var msg = msgs[i];
        if (msg.querySelector('.fv-toggle')) continue;
        var chips = msg.querySelectorAll('.filechip');
        var links = msg.querySelectorAll('a.dl, a[download], a[target="_blank"]');
        if (!chips.length && !links.length) continue;

        (function (m) {
          var btn = document.createElement('button');
          btn.className = 'fv-toggle';
          btn.type = 'button';
          btn.textContent = '🗂 Что сделано с файлами (' + Math.max(chips.length, links.length) + ')';
          btn.setAttribute('style', 'display:inline-block;margin-top:8px;padding:8px 12px;border-radius:10px;' +
            'background:var(--panel2,#122a1a);border:1px solid var(--border,#1c4429);color:var(--green,#2bff88);' +
            'font-size:12.5px;font-weight:600;cursor:pointer;');

          var panel = document.createElement('div');
          panel.className = 'fv-panel';
          panel.setAttribute('style', 'display:none;margin-top:8px;border:1px solid var(--border,#1c4429);' +
            'border-radius:12px;background:var(--panel,#0b1d12);overflow:hidden;max-height:70vh;overflow-y:auto;');
          panel.appendChild(fvBuildList(m));

          btn.addEventListener('click', function () {
            try {
              var open = panel.style.display !== 'none';
              panel.style.display = open ? 'none' : 'block';
              btn.textContent = open
                ? btn.textContent.replace('▲', '▼').replace('🗂', '🗂')
                : btn.textContent.replace('▼', '▲').replace('🗂', '🗂');
            } catch (e) {}
          });

          m.appendChild(btn);
          m.appendChild(panel);
        })(msg);
      }
    } catch (e) { /* никогда не роняем страницу */ }
  }

  function fvStart() { try { fvAddButtons(); } catch (e) {} }

  try {
    var scroll = document.getElementById('chatScroll');
    if (scroll) {
      scroll.addEventListener('click', function () {
        setTimeout(function () { try { fvAddButtons(); } catch (e) {} }, 150);
      }, true);
    }
  } catch (e) { /* ignore */ }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fvStart);
  } else {
    fvStart();
  }
})();
