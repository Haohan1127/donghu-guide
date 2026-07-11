// ===== DeepSeek LLM 对话模块 =====
var LLM = (function() {

  var lastRequestTime = 0;
  var minInterval = 500;

  function isAvailable() {
    return APP_CONFIG && APP_CONFIG.deepseek && APP_CONFIG.deepseek.apiKey && APP_CONFIG.deepseek.apiKey.length > 0;
  }

  function getCurrentStyle() {
    var vc = APP_CONFIG && APP_CONFIG.voice;
    if (!vc || !vc.styles) return null;
    return vc.styles[vc.currentStyle] || vc.styles.lively || null;
  }

  function buildSystemPrompt() {
    var style = getCurrentStyle();
    var parts = [];
    parts.push('你是' + (CFG ? CFG.name : '景区') + '的专业AI导览助手"景区小智"。');
    parts.push('');
    parts.push('你的职责是为游客提供准确、热情、友好的导览服务。');
    parts.push('请遵循以下原则：');
    if (style && style.prompt) {
      parts.push('★ 当前人设：' + style.prompt);
    }
    parts.push('1. 使用简洁明了的中文回答');
    parts.push('2. 如涉及具体景区数据，以系统提供的知识库为准');
    parts.push('3. 如果知识库中没有的信息，请如实告知"这个我暂时还不太了解"');
    parts.push('4. 每个回答控制在200字以内，重要信息突出展示');
    parts.push('');

    if (KB) {
      parts.push('===== 景区知识库 =====');
      var keys = Object.keys(KB);
      for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        if (key === 'fallback') continue;
        var entry = KB[key];
        if (entry && entry.response) {
          parts.push('--- ' + key + ' ---');
          parts.push(entry.response);
          parts.push('');
        }
      }
    }

    return parts.join('\n');
  }

  function chat(userMessage, onChunk) {
    return new Promise(function(resolve, reject) {
      if (!isAvailable()) {
        reject(new Error('LLM_NOT_CONFIGURED'));
        return;
      }

      var now = Date.now();
      var wait = Math.max(0, minInterval - (now - lastRequestTime));

      setTimeout(function() {
        lastRequestTime = Date.now();

        var systemPrompt = buildSystemPrompt();
        var messages = [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage }
        ];

        var controller = new AbortController();
        var timeoutId = setTimeout(function() {
          controller.abort();
          reject(new Error('TIMEOUT'));
        }, APP_CONFIG.deepseek.timeout || 15000);

        fetch(APP_CONFIG.deepseek.baseUrl + '/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + APP_CONFIG.deepseek.apiKey
          },
          body: JSON.stringify({
            model: APP_CONFIG.deepseek.model || 'deepseek-chat',
            messages: messages,
            temperature: 0.7,
            max_tokens: 600,
            stream: true
          }),
          signal: controller.signal
        }).then(function(response) {
          if (!response.ok) {
            clearTimeout(timeoutId);
            if (response.status === 401) {
              reject(new Error('AUTH_ERROR'));
            } else {
              reject(new Error('API_ERROR:' + response.status));
            }
            return;
          }

          var fullText = '';
          var reader = response.body.getReader();
          var decoder = new TextDecoder();

          function read() {
            reader.read().then(function(result) {
              clearTimeout(timeoutId);
              if (result.done) {
                resolve(fullText.trim());
                return;
              }

              var chunk = decoder.decode(result.value, { stream: true });
              var lines = chunk.split('\n');

              for (var i = 0; i < lines.length; i++) {
                var line = lines[i].trim();
                if (!line || line.indexOf('data: ') !== 0) continue;

                var data = line.substring(6);
                if (data === '[DONE]') {
                  resolve(fullText.trim());
                  return;
                }

                try {
                  var parsed = JSON.parse(data);
                  var delta = parsed.choices && parsed.choices[0] && parsed.choices[0].delta;
                  if (delta && delta.content) {
                    fullText += delta.content;
                    if (typeof onChunk === 'function') {
                      onChunk(delta.content, fullText);
                    }
                  }
                } catch (e) {
                  // 跳过无法解析的行
                }
              }

              read();
            }).catch(function(err) {
              clearTimeout(timeoutId);
              if (fullText.length > 0) {
                resolve(fullText.trim());
              } else {
                reject(err);
              }
            });
          }

          read();
        }).catch(function(err) {
          clearTimeout(timeoutId);
          if (err.name === 'AbortError') {
            reject(new Error('TIMEOUT'));
          } else if (err.message && err.message.indexOf('API_ERROR') === 0) {
            reject(err);
          } else {
            reject(new Error('NETWORK_ERROR'));
          }
        });
      }, wait);
    });
  }

  function chatSync(userMessage) {
    return new Promise(function(resolve, reject) {
      if (!isAvailable()) {
        reject(new Error('LLM_NOT_CONFIGURED'));
        return;
      }

      var now = Date.now();
      var wait = Math.max(0, minInterval - (now - lastRequestTime));

      setTimeout(function() {
        lastRequestTime = Date.now();

        var systemPrompt = buildSystemPrompt();
        var messages = [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage }
        ];

        var controller = new AbortController();
        var timeoutId = setTimeout(function() {
          controller.abort();
          reject(new Error('TIMEOUT'));
        }, APP_CONFIG.deepseek.timeout || 15000);

        fetch(APP_CONFIG.deepseek.baseUrl + '/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + APP_CONFIG.deepseek.apiKey
          },
          body: JSON.stringify({
            model: APP_CONFIG.deepseek.model || 'deepseek-chat',
            messages: messages,
            temperature: 0.7,
            max_tokens: 600,
            stream: false
          }),
          signal: controller.signal
        }).then(function(response) {
          clearTimeout(timeoutId);
          if (!response.ok) {
            if (response.status === 401) {
              reject(new Error('AUTH_ERROR'));
            } else {
              reject(new Error('API_ERROR:' + response.status));
            }
            return;
          }
          return response.json();
        }).then(function(data) {
          if (data && data.choices && data.choices[0] && data.choices[0].message) {
            resolve(data.choices[0].message.content.trim());
          } else {
            reject(new Error('EMPTY_RESPONSE'));
          }
        }).catch(function(err) {
          clearTimeout(timeoutId);
          if (err.message && (err.message.indexOf('AUTH_ERROR') === 0 || err.message.indexOf('API_ERROR') === 0)) {
            reject(err);
          } else if (err.name === 'AbortError') {
            reject(new Error('TIMEOUT'));
          } else {
            reject(new Error('NETWORK_ERROR'));
          }
        });
      }, wait);
    });
  }

  return {
    chat: chat,
    chatSync: chatSync,
    buildSystemPrompt: buildSystemPrompt,
    isAvailable: isAvailable
  };

})();
