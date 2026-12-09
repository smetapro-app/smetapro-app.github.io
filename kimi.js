// kimi.js — Smetapro AI integration (Kimi / Moonshot AI API)
// ⚠️ SECURITY: this API key is PUBLIC in client-side code. Anyone who opens
// the page source can read it. It must be restricted (IP whitelist) and
// rotated in the Kimi console: https://platform.kimi.ai/console/api-keys
// A long-term fix is a server-side proxy that keeps the key private.
(function(){
  var KIMI_API_URL = 'https://api.moonshot.ai/v1/chat/completions';
  // NOTE: replace with a new key after rotation in the Kimi console.
  var KIMI_API_KEY = 'sk-ms-i58x0fwtQ1gkGC0xs41uF5tQe8HGtj9ZYM01Rvs6KQqN0UHGwMWxIzrV';
  var KIMI_MODEL = 'moonshot-v1-8k';

  var SYSTEM_PROMPT =
    'Ты — опытный строительный сметчик. Тебе дают описание документа или задачи от клиента. ' +
    'Извлеки из него состав работ, разложи работы по позициям с расценками ФЕР/ТСН (объём, единица измерения, ' +
    'ориентировочная цена за единицу и итог по позиции), посчитай материалы и выведи итоговую смету. ' +
    'Формат ответа: заголовок «Смета», таблица позиций (Markdown), строка «Итого» и краткие примечания. ' +
    'Если данных недостаточно — перечисли, что уточнить у клиента.';

  function friendlyError(status){
    if(status === 401){
      return 'Ключ доступа к ИИ недействителен или истёк. Обновите ключ в консоли Kimi и в коде kimi.js.';
    }
    if(status === 429){
      return 'Слишком много запросов к ИИ. Подождите минуту и попробуйте снова.';
    }
    if(status === 404){
      return 'Модель ИИ недоступна для этого ключа. Проверьте доступ к moonshot-v1-8k на platform.kimi.ai.';
    }
    if(status){
      return 'Сервис ИИ вернул ошибку (код ' + status + '). Попробуйте позже.';
    }
    return 'Не удалось связаться с сервисом ИИ. Проверьте интернет и попробуйте ещё раз.';
  }

  function buildUserMessage(fileName, fileType, taskText){
    return [
      'Документ клиента: ' + (fileName || 'не приложен'),
      'Тип файла: ' + (fileType || 'неизвестно'),
      'Описание задачи: ' + (taskText || '— не указано —'),
      '',
      'Составь строительную смету по этим данным.'
    ].join('\n');
  }

  function analyze(fileName, fileType, taskText){
    return fetch(KIMI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + KIMI_API_KEY
      },
      body: JSON.stringify({
        model: KIMI_MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: buildUserMessage(fileName, fileType, taskText) }
        ],
        temperature: 0.3
      })
    })
    .then(function(r){
      if(!r.ok){ return r.text().then(function(){ throw new Error('kimi_http_' + r.status); }); }
      return r.json();
    })
    .then(function(res){
      var text = res && res.choices && res.choices[0] && res.choices[0].message
        ? res.choices[0].message.content : '';
      if(!text){ throw new Error('kimi_empty'); }
      return text;
    })
    .catch(function(err){
      var msg = String(err && err.message || err);
      if(msg.indexOf('kimi_http_') === 0){
        throw new Error(friendlyError(parseInt(msg.replace('kimi_http_',''),10)));
      }
      if(msg === 'kimi_empty'){
        throw new Error('ИИ не вернул расчёт. Попробуйте уточнить описание задачи.');
      }
      throw new Error(friendlyError(0)); // network / CORS failure
    });
  }

  window.SmetaproAI = { analyze: analyze };
})();