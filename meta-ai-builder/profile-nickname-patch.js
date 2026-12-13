/* profile-nickname-patch.js — v6.2 (rename-only, учитывает имя из профиля)
 * Изменение против v6.1: патч теперь читает и СОБСТВЕННЫЙ ключ профиля сайта
 * meta_profile_v1 (поле name), поэтому никогда не перезаписывает имя,
 * которое пользователь задал через «✏️ Изменить профиль».
 *
 * Безопасность как в v6.1: НЕТ слушателей (кроме отложенного DOMContentLoaded),
 * НЕТ MutationObserver, НЕТ setInterval — один запуск при загрузке и всё.
 * Весь код в try/catch — ошибка в патче не может уронить страницу или помешать чату.
 *
 * Подключается последним скриптом в index.html:
 *   <script src="profile-nickname-patch.js"></script>
 */
(function () {
  'use strict';
  if (window.__metaPatch62) return;
  window.__metaPatch62 = true;

  var AI_NAME = 'Мета';
  var WRONG = { 'Разработчик': 1, 'разработчик': 1, 'Developer': 1, 'developer': 1 };
  var NICK_KEYS = ['metaProfileNick', 'metaNick', 'profileNick', 'metaUserNick'];

  function readProfileName() {
    try {
      var raw = localStorage.getItem('meta_profile_v1');
      if (raw) {
        var p = JSON.parse(raw);
        if (p && typeof p === 'object' && typeof p.name === 'string' && p.name.trim()) {
          return p.name.trim();
        }
      }
    } catch (e) { /* ignore */ }
    return '';
  }

  function readNick() {
    try {
      /* 1. имя из собственного профиля сайта — высший приоритет */
      var fromApp = readProfileName();
      if (fromApp) return fromApp;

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

  function setText(el, text) {
    if (el && el.textContent !== text) el.textContent = text;
  }

  function applyAll() {
    try {
      /* 1. имя ИИ в шапке/заголовках — только если стоит заведомо неверное/пустое */
      var heads = document.querySelectorAll('.logo, .ptitle');
      for (var i = 0; i < heads.length; i++) {
        var t = (heads[i].textContent || '').trim();
        if (WRONG[t] || t === '') setText(heads[i], readProfileName() || AI_NAME);
      }
      /* 2. подпись скиллов */
      var subs = document.querySelectorAll('.sk-sub');
      var wantName = readProfileName() || AI_NAME;
      for (var j = 0; j < subs.length; j++) {
        var txt = subs[j].textContent || '';
        if (/для\s+Разработчика/i.test(txt)) {
          setText(subs[j], txt.replace(/для\s+Разработчика/ig, 'для ' + wantName.replace(/а$/, 'ы')));
        }
      }
      /* 3. карточка профиля: имя пользователя или «Мета» */
      var cards = document.querySelectorAll('.profileCard .pname');
      var want = readNick() || AI_NAME;
      for (var k = 0; k < cards.length; k++) {
        setText(cards[k], want);
      }
      /* 4. поле редактора профиля */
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

  /* ОДИН запуск при загрузке — и всё. Никаких слушателей, таймеров, наблюдателей. */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { try { applyAll(); } catch (e) {} });
  } else {
    applyAll();
  }
})();
