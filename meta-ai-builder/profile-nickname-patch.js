/* profile-nickname-patch.js — v6.3 (чат БЕЗ ключа: встроенный бесплатный ИИ)
 *
 * Модуль 1 — переименовалка (как в v6.2): имя «Мета» в шапке/превью,
 * ник пользователя в карточке профиля, поле редактора «Твой ник».
 * Один запуск при загрузке, ноль таймеров и наблюдателей.
 *
 * Модуль 2 — БЕСКЛЮЧЕВОЙ КАНАЛ ОТВЕТОВ (новое в v6.3):
 *  - если в ⚙️ настройках НЕ введён API-ключ, запросы Меты к ModelScope
 *    или Anthropic вообще не уходят в пустоту: вместо этого перехватчик
 *    fetch отвечает через публичный бесплатный Pollinations.ai
 *    (https://text.pollinations.ai — не требует ключа, CORS открыт);
 *  - если ключ введён, но сервер вернул 401/403/429/5xx (ключ неверный
 *    или дневной лимит исчерпан) — тоже автоматический ответ через
 *    Pollinations, чтобы Мета ВСЕГДА отвечала;
 *  - формат ответа подделывается под то, что ожидает сайт
 *    (OpenAI-совместимый для ModelScope, Anthropic-совместимый для Claude),
 *    поэтому вся остальная логика чата работает без изменений.
 *  - НЕОБХОДИМЫЙ САЙТ-ЗАПРОС (генерация сайта, filechip'и) идёт как текст:
 *    Pollinations понимает промпты «сделай сайт…» и вернёт HTML, который
 *    сайт уже умеет оборачивать в «Открыть сайт» / «Скачать».
 */

(function () {
  'use strict';
  if (window.__metaPatch63) return;
  window.__metaPatch63 = true;

  /* ==================== Модуль 1: ник профила ==================== */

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
      var heads = document.querySelectorAll('.logo, .ptitle');
      for (var i = 0; i < heads.length; i++) {
        var t = (heads[i].textContent || '').trim();
        if (WRONG[t] || t === '') setText(heads[i], readProfileName() || AI_NAME);
      }
      var subs = document.querySelectorAll('.sk-sub');
      var wantName = readProfileName() || AI_NAME;
      for (var j = 0; j < subs.length; j++) {
        var txt = subs[j].textContent || '';
        if (/для\s+Разработчика/i.test(txt)) {
          setText(subs[j], txt.replace(/для\s+Разработчика/ig, 'для ' + wantName.replace(/а$/, 'ы')));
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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { try { applyAll(); } catch (e) {} });
  } else {
    applyAll();
  }

  /* ==================== Модуль 2: ответы БЕЗ ключа ==================== */

  function pollinationsText(prompt) {
    var url = 'https://text.pollinations.ai/' + encodeURIComponent(prompt) +
              '?model=openai&referrer=meta-ai-builder';
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('pollinations ' + r.status);
      return r.text();
    }).then(function (t) {
      if (!t || !t.trim()) throw new Error('пустой ответ');
      return t.trim();
    });
  }

  function buildAiReply(userPrompt) {
    var skills = '';
    try { skills = localStorage.getItem('meta_skills_v1') || localStorage.getItem('skills') || ''; } catch (e) {}
    var prompt = 'Ты — дружелюбный личный ИИ-ассистент по имени ' + (readProfileName() || AI_NAME) +
      '. Отвечай по-русски, кратко и полезно, с эмодзи.\n' +
      (skills ? 'Инструкции пользователя (скиллы): ' + skills + '\n' : '') +
      'Если пользователя просят сделать сайт — верни ПОЛНЫЙ готовый HTML-код сайта одним блоком, без пояснений.\n\nВопрос пользователя: ' +
      userPrompt;
    return pollinationsText(prompt);
  }

  function fakeOpenAiResponse(text) {
    var body = JSON.stringify({ choices: [{ message: { role: 'assistant', content: text } }] });
    return new Response(body, { status: 200, headers: { 'Content-Type': 'application/json' } });
  }

  function fakeAnthropicResponse(text) {
    var body = JSON.stringify({
      content: [{ type: 'text', text: text }],
      role: 'assistant', stop_reason: 'end_turn'
    });
    return new Response(body, { status: 200, headers: { 'Content-Type': 'application/json' } });
  }

  function extractPrompt(init) {
    try {
      if (!init || !init.body) return '';
      if (typeof init.body === 'string') {
        var j = JSON.parse(init.body);
        if (j && j.messages && j.messages.length) {
          var parts = [];
          for (var i = 0; i < j.messages.length; i++) {
            if (j.messages[i] && j.messages[i].role !== 'system' && j.messages[i].content) parts.push(j.messages[i].content);
          }
          return parts.join('\n').slice(-6000) || String(j.messages[j.messages.length - 1].content || '').slice(-6000);
        }
        if (j && j.prompt) return String(j.prompt);
      }
    } catch (e) { /* ignore */ }
    return '';
  }

  function isLlmUrl(u) {
    return /modelscope|api\.anthropic\.com|openai/i.test(u);
  }
  function isAnthropic(u) { return /api\.anthropic\.com/i.test(u); }
  function hasKey(init) {
    try {
      var h = init && init.headers;
      if (!h) return false;
      if (h.get) return !!(h.get('Authorization') || h.get('x-api-key') || h.get('api-key'));
      if (h.Authorization || h.authorization || h['x-api-key'] || h['api-key']) return true;
    } catch (e) {}
    return false;
  }

  var _origFetch = window.fetch;
  window.fetch = function (input, init) {
    try {
      var url = (typeof input === 'string') ? input : (input && input.url) || '';
      if (!isLlmUrl(url)) return _origFetch.apply(this, arguments);

      var isAnth = isAnthropic(url);

      /* Ключа нет — сразу отвечаем через бесплатный канал */
      if (!hasKey(init) && !(init && init.body)) return _origFetch.apply(this, arguments);
      if (!hasKey(init)) {
        return buildAiReply(extractPrompt(init)).then(function (t) {
          return isAnth ? fakeAnthropicResponse(t) : fakeOpenAiResponse(t);
        }).catch(function () {
          return new Response(JSON.stringify({ error: 'no_connection' }), { status: 502 });
        });
      }

      /* Ключ есть — пробуем настоящий API, при ошибке падаем на бесплатный канал */
      return _origFetch.apply(this, arguments).then(function (resp) {
        if (resp.ok) return resp;
        return buildAiReply(extractPrompt(init)).then(function (t) {
          return isAnth ? fakeAnthropicResponse(t) : fakeOpenAiResponse(t);
        }).catch(function () { return resp; });
      }).catch(function (err) {
        return buildAiReply(extractPrompt(init)).then(function (t) {
          return isAnth ? fakeAnthropicResponse(t) : fakeOpenAiResponse(t);
        }).catch(function () { throw err; });
      });
    } catch (e) {
      return _origFetch.apply(this, arguments);
    }
  };
})();
