// ===== TTS 语音合成模块 =====
// 火山引擎 TTS 为主，浏览器 speechSynthesis 为降级
var TTS = (function() {

  var currentAudio = null;
  var cache = {};
  var cacheTimeout = 60000; // 60秒缓存

  function isAvailable() {
    return APP_CONFIG && APP_CONFIG.tts && APP_CONFIG.tts.token && APP_CONFIG.tts.token.length > 0;
  }

  function isSpeaking() {
    return currentAudio !== null && !currentAudio.paused;
  }

  function uuid() {
    return 'tts-' + Date.now() + '-' + Math.random().toString(36).substring(2, 10);
  }

  function speakWithBrowser(text) {
    return new Promise(function(resolve) {
      if (!window.speechSynthesis) {
        resolve();
        return;
      }

      window.speechSynthesis.cancel();

      var clean = text.replace(/<[^>]*>/g, '').replace(/\*\*/g, '').replace(/#/g, '').trim();
      if (!clean) { resolve(); return; }

      var sentences = clean.split(/[。！？\n]+/).filter(function(s) { return s.trim().length > 0; });
      if (sentences.length === 0) { resolve(); return; }

      var idx = 0;
      function speakNext() {
        if (idx >= sentences.length) {
          resolve();
          return;
        }
        var u = new SpeechSynthesisUtterance(sentences[idx].trim());
        u.lang = 'zh-CN';
        u.rate = 0.92;
        u.pitch = 1.05;
        u.volume = 1;

        var voices = window.speechSynthesis.getVoices();
        var bestVoice = null;
        var priorityNames = ['Xiaoxiao', 'Yunxi', 'Xiaohan', 'Xiaomeng'];
        for (var p = 0; p < priorityNames.length; p++) {
          for (var i = 0; i < voices.length; i++) {
            if (voices[i].name.indexOf(priorityNames[p]) !== -1 && voices[i].lang.indexOf('zh-CN') === 0) {
              bestVoice = voices[i];
              break;
            }
          }
          if (bestVoice) break;
        }
        if (!bestVoice) {
          for (var i = 0; i < voices.length; i++) {
            if (voices[i].name.indexOf('Microsoft') !== -1 && voices[i].lang.indexOf('zh-CN') === 0) {
              bestVoice = voices[i];
              break;
            }
          }
        }
        if (!bestVoice) {
          for (var i = 0; i < voices.length; i++) {
            if (voices[i].lang.indexOf('zh-CN') === 0) { bestVoice = voices[i]; break; }
          }
        }
        if (bestVoice) u.voice = bestVoice;

        u.onend = function() { idx++; speakNext(); };
        u.onerror = function() { idx++; speakNext(); };
        window.speechSynthesis.speak(u);
      }
      speakNext();
    });
  }

  // 音色 → 火山引擎 voice_type 映射
  var VOICE_TYPE_MAP = {
    female: 'BV001_streaming',
    male: 'BV002_streaming'
  };

  function getCurrentStyle() {
    var vc = APP_CONFIG && APP_CONFIG.voice;
    if (vc && vc.styles && vc.currentStyle) {
      return vc.styles[vc.currentStyle] || null;
    }
    return null;
  }

  function speakWithAPI(text) {
    return new Promise(function(resolve, reject) {
      var style = getCurrentStyle();
      var voicePref = (style && style.voicePref) || 'female';
      var voiceType = VOICE_TYPE_MAP[voicePref] || VOICE_TYPE_MAP['female'];
      var speedRatio = (style && style.ttsRate) || 1.0;
      var pitchRatio = (style && style.ttsPitch) || 1.0;

      var reqId = uuid();
      var body = {
        app: {
          appid: APP_CONFIG.tts.appId,
          token: APP_CONFIG.tts.token,
          cluster: APP_CONFIG.tts.cluster
        },
        user: { uid: 'donghu-guide-user' },
        audio: {
          voice_type: voiceType,
          encoding: 'mp3',
          speed_ratio: speedRatio,
          pitch_ratio: pitchRatio
        },
        request: {
          reqid: reqId,
          text: text.replace(/<[^>]*>/g, '').replace(/\*\*/g, '').replace(/#/g, '').trim(),
          text_type: 'plain',
          operation: 'query'
        }
      };

      fetch(APP_CONFIG.tts.baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer;' + APP_CONFIG.tts.token
        },
        body: JSON.stringify(body)
      }).then(function(response) {
        if (!response.ok) {
          throw new Error('TTS_API_ERROR:' + response.status);
        }
        return response.json();
      }).then(function(data) {
        console.log('[TTS] API 返回:', JSON.stringify(data).substring(0, 200));
        // 火山引擎可能返回 code: 3000 或 code: 0 都代表成功
        var success = (data && (data.code === 3000 || data.code === 0) && data.data);
        if (success) {
          // 火山引擎返回的音频是 base64 编码
          var audioBase64 = data.data;
          var mimeType = data.content_type || 'audio/mp3';
          var audioUrl = 'data:' + mimeType + ';base64,' + audioBase64;

          var audio = new Audio(audioUrl);
          currentAudio = audio;

          audio.onended = function() {
            if (currentAudio === audio) currentAudio = null;
            resolve();
          };

          audio.onerror = function() {
            if (currentAudio === audio) currentAudio = null;
            resolve(); // 静默失败
          };

          audio.play().catch(function() {
            resolve();
          });
        } else {
          throw new Error('TTS_API_BAD_RESPONSE');
        }
      }).catch(function(err) {
        // API 失败，降级到浏览器 TTS
        console.warn('[TTS] API 调用失败，降级到浏览器语音:', err.message);
        console.warn('[TTS] 如果你看到这条消息，说明火山引擎 API 没有生效');
        speakWithBrowser(text).then(resolve).catch(resolve);
      });
    });
  }

  function speak(text) {
    // 打断当前播放
    stop();

    // 检查缓存
    var cacheKey = text.replace(/\s+/g, '').substring(0, 120);
    var cached = cache[cacheKey];
    if (cached && (Date.now() - cached.time < cacheTimeout)) {
      var audio = new Audio(cached.url);
      if (cached.isDataUrl) {
        currentAudio = audio;
        audio.play().catch(function() {});
        return new Promise(function(resolve) {
          audio.onended = function() {
            if (currentAudio === audio) currentAudio = null;
            resolve();
          };
          audio.onerror = function() {
            if (currentAudio === audio) currentAudio = null;
            resolve();
          };
        });
      }
    }

    // 优先使用 API TTS
    if (isAvailable()) {
      return speakWithAPI(text);
    }

    // 降级到浏览器 TTS
    return speakWithBrowser(text);
  }

  function stop() {
    if (currentAudio) {
      try {
        currentAudio.pause();
        currentAudio.src = '';
        currentAudio.load();
      } catch (e) {}
      currentAudio = null;
    }

    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }

  function clearCache() {
    cache = {};
  }

  return {
    speak: speak,
    stop: stop,
    isAvailable: isAvailable,
    isSpeaking: isSpeaking,
    clearCache: clearCache
  };

})();
