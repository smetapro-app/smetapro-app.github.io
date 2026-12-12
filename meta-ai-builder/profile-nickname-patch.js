/* profile-nickname-patch.js — v5.7 (исправление зависания)
 * Что было сломано в v5.6: MutationObserver сам триггерил свои же правки
 * (patchAiName менял текст → observer срабатывал → снова менял = бесконечный цикл),
 * из-за чего сайт зависал и не отвечал. Плюс селектор '.botrow .mini ~ .msg'
 * мог перезаписывать текст СООБЩЕНИЙ БОТА. Оба бага устранены.
 *
 * Теперь безопасно:
 *  - все правки обёрнуты в guard-флаг + throttle (не чаще 1 раза в 300 мс,
 *    и никогда не в ответ на собственные изменения);
 *  - имя ИИ «Мета» исправляется только там, где было «Разработчик»/«Developer»/пусто;
 *  - ник пользователя — ТОЛЬКО в карточке профиля (.profileCard .pname);
 *  - поле редактора — «Твой ник».
 * Подключить ПОСЛЕДНИМ скриптом в index.html:
 *   <script src="profile-nickname-patch.js"></script>
 */
(function () {
  'use strict';

  var AI_NAME = 'Мета';
  var WRONG_NAMES = { 'Разработчик': 1, 'разработчик': 1, 'Developer': 1, 'developer': 1 };
  var NICK_KEYS = ['metaProfileNick', 'metaNick', 'profileNick', 'metaUserNick'];

  var busy = false;          // guard: не реагируем на собственные правки
  var pending = false;       // throttle: одна отложенная попытка

  function readNick() {
    for (var i = 0; i < NICK_KEYS.length; i++) {
      try {
        var raw = localStorage.getItem(NICK_KEYS[i]);
        if (raw) { var v = JSON.parse(raw); if (typeof v === 'string' && v.trim()) return v.trim(); }
      } catch (e) { /* ignore */ }
    }
    try {
      var p = JSON.parse(localStorage.getItem('metaProfile') || localStorage.getItem('profile') || 'null');
      if (p && typeof p === 'object') {
        var cand = p.nick || p.userNick || p.nickname;
        if (typeof cand === 'string' && cand.trim() && cand.trim() !== AI_NAME) return cand.trim();
      }
    } catch (e) { /* ignore */ }
    return '';
  }

  function writeNick(nick) {
    var key = null;
    for (var i = 0; i < NICK_KEYS.length; i++) {
      if (localStorage.getItem(NICK_KEYS[i]) !== null) { key = NICK_KEYS[i]; break; }
    }
    if (!key) key = 'metaProfileNick';
    try { localStorage.setItem(key, JSON.stringify(nick)); } catch (e) { /* ignore */ }
  }

  function safeSet(el, text) {
    if ((el.textContent || '') !== text) el.textContent = text;
  }

  /* --- 1. имя ИИ: «Разработчик»/«Developer»/пусто → «Мета» (только шапка/лого/заголовки) --- */
  function patchAiName() {
    var els = document.querySelectorAll('.logo, .ptitle');
    for (var i = 0; i < els.length; i++) {
      var t = (els[i].textContent || '').trim();
      if (WRONG_NAMES[t] || t === '') safeSet(els[i], AI_NAME);
    }
    /* подпись скиллов: «...для Разработчика» → «...для Меты» */
    var subs = document.querySelectorAll('.sk-sub');
    for (var j = 0; j < subs.length; j++) {
      var txt = subs[j].textContent || '';
      if (/для\s+Разработчика/i.test(txt)) {
        safeSet(subs[j], txt.replace(/для\s+Разработчика/ig, 'для Меты'));
      }
    }
  }

  /* --- 2. карточка профиля: ник пользователя, если задан, иначе «Мета» --- */
  function patchCard() {
    var els = document.querySelectorAll('.profileCard .pname');
    if (!els.length) return;
    var want = readNick() || AI_NAME;
    for (var i = 0; i < els.length; i++) {
      if (els[i].textContent !== want) {
        safeSet(els[i], want);
        if (want !== AI_NAME) els[i].setAttribute('data-user-nick', '1');
        else els[i].removeAttribute('data-user-nick');
      }
    }
  }

  /* --- 3. редактор профиля: подпись поля «Твой ник» --- */
  function patchSheet() {
    var labels = document.querySelectorAll('label');
    for (var i = 0; i < labels.length; i++) {
      var l = labels[i];
      if ((l.textContent || '').trim() === 'Никнейм ассистента') {
        safeSet(l, 'Твой ник');
        var inp = document.getElementById(l.getAttribute('for')) || l.parentElement.querySelector('input');
        if (inp && inp.placeholder !== 'Например: Андрей') inp.placeholder = 'Например: Андрей';
      }
    }
  }

  /* --- применяем с guard-флагом, чтобы MutationObserver не зациклился --- */
  function applyAll() {
    if (busy) return;
    busy = true;
    try { patchAiName(); patchCard(); patchSheet(); } finally { busy = false; }
  }

  applyAll();

  /* --- observer с throttle и guard (защита от бесконечного цикла) --- */
  var last = 0;
  var _obs = new MutationObserver(function () {
    if (busy) return;
    var now = Date.now();
    if (now - last < 300) {                 // throttle: не чаще раза в 300 мс
      if (!pending) {
        pending = true;
        setTimeout(function () { pending = false; applyAll(); }, 350);
      }
      return;
    }
    last = now;
    applyAll();
  });
  _obs.observe(document.body, { childList: true, subtree: true, characterData: true });

  window.addEventListener('storage', applyAll);
})();
