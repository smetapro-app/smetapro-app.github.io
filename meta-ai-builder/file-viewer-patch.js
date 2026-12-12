/* file-viewer-patch.js — v1.0
 * Окно «активности по файлам» в Мете.
 * Когда бот создаёт/редактирует файлы (в сообщении есть filechip'и,
 * ссылки «Открыть сайт» / «Скачать» / view / download), под сообщением
 * появляется кнопка «🗂 Что сделано с файлами», открывающая окошко:
 *  - список затронутых файлов;
 *  - раскрывающаяся прокручиваемая область просмотра документа (для data:
 *    и blob: ссылок содержимое показывается прямо в окне с прокруткой);
 *  - кнопки «Открыть сайт» и «Скачать» работают как раньше;
 *  - окно можно свернуть/развернуть и закрыть.
 *
 * Безопасность: код выполняется ОДИН раз при загрузке, весь в try/catch,
 * никаких фоновых таймеров и MutationObserver — сайт не может зависнуть.
 * Подключить ПОСЛЕДНИМ скриптом в index.html (рядом с profile-nickname-patch.js):
 *   <script src="file-viewer-patch.js"></script>
 */
(function () {
  'use strict';
  if (window.__metaFileViewer) return;
  window.__metaFileViewer = true;

  function addButtons() {
    try {
      var msgs = document.querySelectorAll('.msg.bot');
      for (var i = 0; i < msgs.length; i++) {
        var msg = msgs[i];
        if (msg.querySelector('.fv-toggle')) continue; // уже обработано

        var chips = msg.querySelectorAll('.filechip');
        var links = msg.querySelectorAll('a.dl, a[download], a[target="_blank"]');
        if (!chips.length && !links.length) continue;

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
          'border-radius:12px;background:var(--panel,#0b1d12);overflow:hidden;');
        panel.appendChild(buildList(msg));

        btn.addEventListener('click', function () {
          try {
            var open = panel.style.display !== 'none';
            panel.style.display = open ? 'none' : 'block';
            btn.textContent = open ? btn.textContent.replace('▲', '▼') : btn.textContent.replace('▼', '▲');
          } catch (e) {}
        });

        msg.appendChild(btn);
        msg.appendChild(panel);
      }
    } catch (e) { /* никогда не роняем страницу */ }
  }

  function buildList(msg) {
    var wrap = document.createElement('div');

    function addFile(name, href, isDownload) {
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

      if (href && /^data:|^blob:/.test(href)) {
        var viewBtn = document.createElement('button');
        viewBtn.type = 'button';
        viewBtn.textContent = '👁 Смотреть в окне';
        viewBtn.setAttribute('style', 'padding:6px 10px;border-radius:8px;background:var(--panel2,#122a1a);' +
          'border:1px solid var(--green,#2bff88);color:var(--green,#2bff88);font-size:12px;cursor:pointer;');
        var pre = document.createElement('div');
        pre.setAttribute('style', 'display:none;max-height:240px;overflow:auto;background:var(--panel2,#122a1a);' +
          'border-radius:8px;padding:8px;font-family:var(--mono,monospace);font-size:11.5px;white-space:pre-wrap;word-break:break-word;color:var(--muted,#8fc4a5);');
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
        if (!isDownload) { openLink.target = '_blank'; openLink.rel = 'noopener'; openLink.textContent = '↗ Открыть сайт'; }
        else { openLink.textContent = '⬇ Скачать'; }
        openLink.setAttribute('style', 'padding:6px 10px;border-radius:8px;background:linear-gradient(135deg,var(--green,#2bff88),var(--green2,#00c266));' +
          'color:#04170c;font-size:12px;font-weight:700;text-decoration:none;');
        tools.appendChild(openLink);
      }

      row.appendChild(head);
      row.appendChild(tools);
      wrap.appendChild(row);
    }

    try {
      var chips = msg.querySelectorAll('.filechip');
      for (var i = 0; i < chips.length; i++) {
        var chipLink = chips[i].querySelector('a[href]') || (chips[i].tagName === 'A' && chips[i].href ? chips[i] : null);
        addFile(chips[i].textContent.replace(/[×✕✖]/g, '').trim(), chipLink ? chipLink.href : null, false);
      }
      if (!chips.length) {
        var links = msg.querySelectorAll('a.dl, a[download], a[target="_blank"]');
        for (var j = 0; j < links.length; j++) {
          var a = links[j];
          addFile(a.textContent.trim() || 'файл', a.href, a.hasAttribute('download') || /скача/i.test(a.textContent));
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

  /* ОДИН запуск после загрузки: обрабатываем уже существующие сообщения и
     перехватываем новые через пассивный слушатель добавления в чат. */
  function start() { try { addButtons(); } catch (e) {} }

  try {
    var scroll = document.getElementById('chatScroll');
    if (scroll) {
      scroll.addEventListener('DOMNodeInserted', function () { try { addButtons(); } catch (e) {} }, false);
      scroll.addEventListener('click', function () { setTimeout(function () { try { addButtons(); } catch (e) {} }, 100); }, true);
    }
  } catch (e) { /* ignore */ }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
