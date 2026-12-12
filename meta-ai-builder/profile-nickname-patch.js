/* profile-nickname-patch.js — v5.6
 * Правка профиля в Мете (v5.6: имя ИИ снова «Мета» ВЕЗДЕ):
 *  1) Имя ИИ принудительно «Мета» везде, где сейчас показывается «Разработчик»:
 *     шапка (.logo / .pname), карточка профиля, подпись скиллов
 *     «инструкция для Разработчика» → «инструкция для Меты».
 *  2) Ник пользователя сохраняется и пишется в карточку профиля ТОЛЬКО если
 *     пользователь сам его задал (то, что пользователь ввёл в «Твой ник»).
 *  3) Поле редактора профиля подписывается «Твой ник».
 * Подключить ПОСЛЕДНИМ скриптом в index.html:
 *   <script src="profile-nickname-patch.js"></script>
 * Данные берутся из тех же localStorage-ключей, что и раньше (ключи не меняются).
 */
(function () {
  'use strict';

  var AI_NAME = 'Мета';                       // правильное имя ИИ
  var WRONG_NAMES = ['Разработчик', 'разработчик', 'Developer'];
  var NICK_KEYS = ['metaProfileNick', 'metaNick', 'profileNick', 'metaUserNick'];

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

  /* --- 1. ИМЯ ИИ: везде, где стоит «Разработчик» (или пусто) → «Мета» --- */
  function patchAiName() {
    var els = document.querySelectorAll('.logo, .pname, .pname.prole, .sk-head, .botrow .mini ~ .msg, header .logo, #pbar .ptitle, .ptitle');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var t = (el.textContent || '').trim();
      if (WRONG_NAMES.indexOf(t) !== -1 || t === '') {
        // .pname в карточке профиля обрабатывается отдельно (см. patchCard)
        if (!el.classList.contains('pname')) {
          el.textContent = AI_NAME;
        }
      }
    }
    /* подпись скиллов: «инструкция для Разработчика» → «инструкция для Меты» */
    document.querySelectorAll('.sk-sub').forEach(function (s) {
      var txt = s.textContent || '';
      if (/для\s+Разработчика/i.test(txt)) {
        s.textContent = txt.replace(/для\s+Разработчика(и)?/i, 'для Меты');
      }
    });
  }

  /* --- 2. карточка профиля: ник пользователя (если задан), иначе «Мета» --- */
  function patchCard() {
    var els = document.querySelectorAll('.profileCard .pname, .profileCard.pname');
    if (!els.length) return;
    var nick = readNick();
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var want = nick || AI_NAME;
      if (el.textContent !== want) {
        el.textContent = want;
        if (nick) el.setAttribute('data-user-nick', '1'); else el.removeAttribute('data-user-nick');
      }
    }
  }

  /* --- 3. редактор профиля: подпись поля «Твой ник» --- */
  function patchSheet() {
    var labels = document.querySelectorAll('label');
    for (var i = 0; i < labels.length; i++) {
      var l = labels[i];
      var t = (l.textContent || '').trim();
      if (t === 'Никнейм ассистента') {
        l.textContent = 'Твой ник';
        var inp = document.getElementById(l.getAttribute('for')) || l.parentElement.querySelector('input');
        if (inp) inp.placeholder = 'Например: Андрей';
      }
    }
  }

  /* --- 4. синхронизация: сохраняем ник пользователя из редактора --- */
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t && t.tagName === 'INPUT') {
      var box = t.closest('.sheet, #modal, form');
      var lbl = box && box.querySelector('label[for="' + t.id + '"]');
      if (lbl && lbl.textContent.trim() === 'Твой ник') {
        var v = t.value.trim();
        if (v && v !== AI_NAME) writeNick(v);
      }
    }
  });

  /* --- 5. применяем сразу и при любых перерисовках --- */
  function applyAll() { patchAiName(); patchCard(); patchSheet(); }
  applyAll();

  var _obs = new MutationObserver(function () { applyAll(); });
  _obs.observe(document.body, { childList: true, subtree: true, characterData: true });

  window.addEventListener('storage', applyAll);
})();
