/* profile-nickname-patch.js — v5.8 (максимально защищённая версия)
 * Цель: сайт НИКОГДА не зависает.
 * Изменения против v5.7:
 *  - весь код обёрнут в try/catch — любая ошибка не ломает страницу;
 *  - MutationObserver вообще убран (частая причина зависаний);
 *  - вместо него: один запуск + лёгкий setInterval раз в 2 секунды;
 *  - правки применяются только к реально нужным элементам.
 *
 * Поведение:
 *  - имя ИИ «Мета» в шапке (.logo) и заголовке превью (.ptitle), если там
 *    стоит «Разработчик»/«Developer»/пусто;
 *  - подпись скиллов «...для Разработчика» → «...для Меты»;
 *  - ник пользователя — ТОЛЬКО в карточке профиля (.profileCard .pname),
 *    иначе там «Мета»;
 *  - поле редактора профиля «Никнейм ассистента» → «Твой ник».
 * Подключается последним скриптом в index.html:
 *   <script src="profile-nickname-patch.js"></script>
 */
(function () {
  'use strict';
  if (window.__metaPatch58) return;
  window.__metaPatch58 = true;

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
      /* 1. имя ИИ в шапке/заголовках */
      var heads = document.querySelectorAll('.logo, .ptitle');
      for (var i = 0; i < heads.length; i++) {
        var t = (heads[i].textContent || '').trim();
        if (WRONG[t] || t === '') setText(heads[i], AI_NAME);
      }
      /* 2. подпись скиллов */
      var subs = document.querySelectorAll('.sk-sub');
      for (var j = 0; j < subs.length; j++) {
        var txt = subs[j].textContent || '';
        if (/для\s+Разработчика/i.test(txt)) {
          setText(subs[j], txt.replace(/для\s+Разработчика/ig, 'для Меты'));
        }
      }
      /* 3. карточка профиля: ник пользователя или «Мета» */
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

  /* синхронизация ника из редактора */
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

  /* запуск: один раз сразу + лёгкий интервал вместо MutationObserver */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { try { applyAll(); } catch (e) {} });
  } else {
    applyAll();
  }
  try { setInterval(function () { try { applyAll(); } catch (e) {} }, 2000); } catch (e) {}
})();
