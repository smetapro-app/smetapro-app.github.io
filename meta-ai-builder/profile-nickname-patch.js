/* profile-nickname-patch.js — v5.5
 * Правка профиля в Мете (ТОЛЬКО профиль, ИИ не трогаем):
 *  1) поле редактора профиля подписывается «Твой ник» (раньше «Никнейм ассистента»);
 *  2) ник пользователя показывается ТОЛЬКО в карточке профиля (.profileCard .pname).
 * Всё остальное — имя ИИ «Мета» в шапке, заголовке, приветствии, чате, «думает…» —
 * остаётся как есть и никогда не заменяется.
 * Подключить ПОСЛЕДНИМ скриптом в index.html:
 *   <script src="profile-nickname-patch.js"></script>
 * Данные берутся из тех же localStorage-ключей, что и раньше (ключи не меняются).
 */
(function () {
  'use strict';

  var AI_NAME = 'Мета';                       // имя ИИ — никогда не трогаем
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

  /* --- 1. карточка профиля: ТОЛЬКО .profileCard .pname = ник пользователя --- */
  function patchCard() {
    var name = readNick();
    if (!name) return;
    var els = document.querySelectorAll('.profileCard .pname, .profileCard.pname');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.textContent !== name) {
        el.textContent = name;
        el.setAttribute('data-user-nick', '1');
      }
    }
  }

  /* --- 2. редактор профиля: подпись поля «Твой ник» --- */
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

  /* --- 3. синхронизация: сохраняем ник пользователя из редактора --- */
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

  /* --- 4. применяем сразу и при любых перерисовках --- */
  function applyAll() { patchCard(); patchSheet(); }
  applyAll();

  var _obs = new MutationObserver(function () { applyAll(); });
  _obs.observe(document.body, { childList: true, subtree: true, characterData: true });

  window.addEventListener('storage', applyAll);
})();
