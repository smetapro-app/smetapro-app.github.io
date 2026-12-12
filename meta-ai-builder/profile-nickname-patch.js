/* profile-nickname-patch.js — v5.9 (финальная, максимально тихая версия)
 * Если чат Меты «не отвечает», виноват мог быть фоновый setInterval,
 * который каждые 2 секунды трогал DOM и мешал логике чата.
 * В v5.9 фоновых таймеров и наблюдателей НЕТ вообще: патч применяется
 * ОДИН раз при загрузке и больше ничего не делает в фоне.
 *
 * Поведение:
 *  - имя ИИ «Мета» в шапке (.logo) и заголовке превью (.ptitle),
 *    если там «Разработчик»/«Developer»/пусто;
 *  - подпись скиллов «...для Разработчика» → «...для Меты»;
 *  - ник пользователя — ТОЛЬКО в карточке профиля (.profileCard .pname);
 *  - поле редактора профиля «Никнейм ассистента» → «Твой ник».
 * Подключается последним скриптом в index.html:
 *   <script src="profile-nickname-patch.js"></script>
 */
(function () {
  'use strict';
  if (window.__metaPatch59) return;
  window.__metaPatch59 = true;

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

  /* ОДИН запуск при загрузке — и больше никаких фоновых процессов */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { try { applyAll(); } catch (e) {} });
  } else {
    applyAll();
  }
})();
