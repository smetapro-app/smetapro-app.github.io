/* profile-nickname-patch.js — v5.4
 * Правка профиля в Мете:
 *  1) поле редактора профиля подписывается «Твой ник» (раньше «Никнейм ассистента»);
 *  2) карточка профиля (.pname) показывает собственный ник ПОЛЬЗОВАТЕЛЯ,
 *     а не имя ИИ «Мета». Имя ИИ в чате, приветствиях и «думает…» не трогается.
 * Подключить ПОСЛЕДНИМ скриптом в index.html:
 *   <script src="profile-nickname-patch.js"></script>
 * Данные берутся из тех же localStorage-ключей, что и раньше (ключи не меняются).
 */
(function () {
  'use strict';

  var AI_NAME = 'Мета';                       // имя ИИ — не трогаем
  var NICK_KEYS = ['metaProfileNick', 'metaNick', 'profileNick', 'metaUserNick'];

  function readNick() {
    // ищем ник по всем возможным ключам / вложенным объектам профиля
    for (var i = 0; i < NICK_KEYS.length; i++) {
      try {
        var raw = localStorage.getItem(NICK_KEYS[i]);
        if (raw) { var v = JSON.parse(raw); if (typeof v === 'string' && v.trim()) return v.trim(); }
      } catch (e) { /* ignore */ }
    }
    // вложенный объект профиля, напр. {"name":"...","nick":"..."}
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
    // пишем в первый существующий ключ, чтобы оригинальный код приложения увидел значение
    var key = null;
    for (var i = 0; i < NICK_KEYS.length; i++) {
      if (localStorage.getItem(NICK_KEYS[i]) !== null) { key = NICK_KEYS[i]; break; }
    }
    if (!key) key = 'metaProfileNick';
    try { localStorage.setItem(key, JSON.stringify(nick)); } catch (e) { /* ignore */ }
  }

  /* --- 1. карточка профиля: .pname = ник пользователя --- */
  function patchCard() {
    var name = readNick();
    if (!name) return;
    document.querySelectorAll('.pname').forEach(function (el) {
      if (el.textContent === AI_NAME || el.getAttribute('data-nick-patched') !== '1') {
        el.textContent = name;
        el.setAttribute('data-nick-patched', '1');
      }
    });
  }

  /* --- 2. редактор профиля: подпись поля «Твой ник» --- */
  function patchSheet() {
    document.querySelectorAll('label').forEach(function (l) {
      var t = (l.textContent || '').trim();
      if (t === 'Никнейм ассистента') {
        l.textContent = 'Твой ник';
        // placeholder поля
        var inp = document.getElementById(l.getAttribute('for')) || l.parentElement.querySelector('input');
        if (inp) inp.placeholder = 'Например: Андрей';
      }
    });
  }

  /* --- 3. синхронизация: когда пользователь сохраняет ник в редакторе,
         запоминаем его как ник пользователя (значение ≠ имени ИИ) --- */
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t && t.tagName === 'INPUT') {
      var lbl = t.closest('.sheet, #modal, form') && t.closest('.sheet, #modal, form').querySelector('label[for="' + t.id + '"]');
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
