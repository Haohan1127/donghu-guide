var A11y = {
    voiceEnabled: false,
    voiceMode: false,
    voiceState: 'idle',   // idle | listening | thinking | speaking
    retryCount: 0,
    highContrast: false,
    fontSize: 0,
    recognition: null,
    listening: false,
    speaking: false,
    transcript: [],

    init: function() {
        this.checkSpeechSupport();
        this.initSpeechRecognition();
        this.loadSettings();
        this.applySettings();
        this.bindButtons();
        this.createVoiceOverlay();
    },

    bindButtons: function() {
        var self = this;
        var vt = document.getElementById('voiceToggle');
        if (vt) vt.addEventListener('click', function() { self.toggleVoice(); });
        var mb = document.getElementById('micBtn');
        if (mb) mb.addEventListener('click', function() { self.toggleVoiceMode(); });
        var ca = document.getElementById('a11yContrast');
        if (ca) ca.addEventListener('click', function() { self.toggleContrast(); });
        var fu = document.getElementById('a11yFontUp');
        if (fu) fu.addEventListener('click', function() { self.changeFont(1); });
        var fd = document.getElementById('a11yFontDown');
        if (fd) fd.addEventListener('click', function() { self.changeFont(-1); });
    },

    createVoiceOverlay: function() {
        var el = document.createElement('div');
        el.id = 'voiceOverlay';
        el.className = 'voice-overlay';

        // 生成风格选择按钮
        var styleButtons = '';
        var vc = APP_CONFIG && APP_CONFIG.voice;
        var currentStyle = (vc && vc.currentStyle) || 'lively';
        if (vc && vc.styles) {
            var keys = Object.keys(vc.styles);
            for (var i = 0; i < keys.length; i++) {
                var s = vc.styles[keys[i]];
                var active = (keys[i] === currentStyle) ? ' active' : '';
                styleButtons += '<button class="voice-style-btn' + active + '" data-style="' + keys[i] + '">' + s.icon + ' ' + s.name + '</button>';
            }
        }

        el.innerHTML =
            '<div class="voice-overlay-inner">' +
            '<div class="va-orb-container">' +
            '<div class="va-orb-ring va-ring-1"></div>' +
            '<div class="va-orb-ring va-ring-2"></div>' +
            '<div class="va-orb-ring va-ring-3"></div>' +
            '<div class="va-orb-avatar" id="voiceOrb">' +
            '<svg viewBox="0 0 48 48" width="48" height="48" xmlns="http://www.w3.org/2000/svg">' +
            '<defs><radialGradient id="orbGrad" cx="40%" cy="30%"><stop offset="0%" stop-color="#fff"/><stop offset="100%" stop-color="rgba(79,172,254,0.4)"/></radialGradient></defs>' +
            '<circle cx="24" cy="24" r="22" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="0.5"/>' +
            '<path d="M24 8L18 18L24 24L30 18Z" fill="url(#orbGrad)" opacity="0.9"/>' +
            '<path d="M24 40L18 30L24 24L30 30Z" fill="url(#orbGrad)" opacity="0.4"/>' +
            '<circle cx="24" cy="24" r="3" fill="white" opacity="0.9"/>' +
            '</svg></div>' +
            '</div>' +
            '<div class="voice-status-text" id="voiceStatusText">准备就绪</div>' +
            '<div class="voice-transcript" id="voiceTranscript"></div>' +
            '<div class="voice-style-selector" id="voiceStyleSelector">' + styleButtons + '</div>' +
            '<div class="voice-controls">' +
            '<button class="va-control-btn" id="vaKeyboardBtn" title="切换到键盘">⌨</button>' +
            '<button class="va-control-btn va-btn-mic active" id="vaMicBtn" title="麦克风">🎤</button>' +
            '<button class="va-control-btn va-btn-end" id="voiceEndBtn" title="结束对话">✕</button>' +
            '</div>' +
            '</div>';
        document.body.appendChild(el);
        var self = this;
        document.getElementById('voiceEndBtn').addEventListener('click', function() { self.stopVoiceMode(); });
        document.getElementById('vaKeyboardBtn').addEventListener('click', function() { self.stopVoiceMode(); });
        document.getElementById('vaMicBtn').addEventListener('click', function() { self.stopVoiceMode(); });

        // 风格选择按钮事件
        var sels = document.getElementById('voiceStyleSelector');
        if (sels) {
            sels.querySelectorAll('.voice-style-btn').forEach(function(btn) {
                btn.addEventListener('click', function(e) {
                    e.stopPropagation();
                    var styleKey = this.getAttribute('data-style');
                    self.setVoiceStyle(styleKey);
                });
            });
        }
    },

    checkSpeechSupport: function() {
        if (!window.speechSynthesis) {
            var btn = document.getElementById('voiceToggle');
            if (btn) { btn.style.opacity = '0.3';
                btn.title = '浏览器不支持语音合成'; }
        }
    },

    toggleVoice: function() {
        this.voiceEnabled = !this.voiceEnabled;
        var btn = document.getElementById('voiceToggle');
        if (btn) btn.classList.toggle('active', this.voiceEnabled);
        if (!this.voiceEnabled) {
            if (typeof TTS !== 'undefined' && TTS.stop) TTS.stop();
            window.speechSynthesis && window.speechSynthesis.cancel();
        }
        this.saveSettings();
        this.announce('AI语音朗读：' + (this.voiceEnabled ? '已开启' : '已关闭'));
    },

    toggleVoiceMode: function() {
        if (this.voiceMode) {
            this.stopVoiceMode();
        } else {
            this.startVoiceMode();
        }
    },

    startVoiceMode: function() {
        if (!this.recognition) {
            alert('您的浏览器不支持语音识别。请使用Chrome浏览器体验语音对话功能。');
            return;
        }
        this.voiceMode = true;
        this.voiceEnabled = true;
        this.voiceState = 'idle';
        this.retryCount = 0;
        this.transcript = [];
        var overlay = document.getElementById('voiceOverlay');
        if (overlay) overlay.classList.add('active');
        var btn = document.getElementById('micBtn');
        if (btn) btn.classList.add('active');
        var vt = document.getElementById('voiceToggle');
        if (vt) vt.classList.add('active');
        var panel = document.getElementById('chatPanel');
        if (panel) panel.classList.remove('collapsed');

        var greeting = '你好，我是' + (typeof AREA_NAMES !== 'undefined' && AREA_NAMES ? AREA_NAMES[AREA] : '景区小智') + '，请问有什么可以帮您？';
        var self = this;

        // 使用 API TTS 或降级
        if (typeof TTS !== 'undefined' && TTS.isAvailable && TTS.isAvailable()) {
            this.voiceState = 'speaking';
            TTS.speak(greeting).then(function() {
                self.voiceState = 'idle';
                setTimeout(function() { self.startListening(); }, 500);
            });
        } else {
            this.speak(greeting);
            setTimeout(function() { self.startListening(); }, 2000);
        }
    },

    stopVoiceMode: function() {
        this.voiceMode = false;
        this.listening = false;
        this.speaking = false;
        this.voiceState = 'idle';
        this.retryCount = 0;

        // 先停止 TTS / speechSynthesis
        if (typeof TTS !== 'undefined' && TTS.stop) TTS.stop();
        window.speechSynthesis && window.speechSynthesis.cancel();

        // 再停止语音识别
        if (this.recognition) {
            try { this.recognition.abort(); } catch (e) {}
        }

        var overlay = document.getElementById('voiceOverlay');
        if (overlay) overlay.classList.remove('active');
        var btn = document.getElementById('micBtn');
        if (btn) btn.classList.remove('active');
        this.setVoiceStatus('idle', '对话已结束');
        var self = this;
        setTimeout(function() {
            var vt = document.getElementById('voiceTranscript');
            if (vt) vt.textContent = '';
        }, 800);
    },

    startListening: function() {
        if (!this.voiceMode || !this.recognition) return;
        if (this.voiceState === 'speaking' || this.voiceState === 'thinking') return;

        this.listening = true;
        this.voiceState = 'listening';
        this.setVoiceStatus('listening', '正在聆听…');
        this.updateMicPulse(true);
        var vt = document.getElementById('voiceTranscript');
        if (vt) vt.innerHTML = '<span style="color:rgba(255,255,255,0.4);">请说话…</span>';
        try { this.recognition.start(); } catch (e) {}
    },

    setVoiceStatus: function(state, text) {
        this.voiceState = state;
        var overlay = document.getElementById('voiceOverlay');
        var status = document.getElementById('voiceStatusText');

        // 更新状态 CSS 类
        if (overlay) {
            overlay.classList.remove('state-listening', 'state-speaking', 'state-thinking', 'state-idle');
            overlay.classList.add('state-' + state);
        }

        if (status) status.textContent = text;
    },

    updateMicPulse: function(on) {
        var btn = document.getElementById('micBtn');
        if (btn) btn.classList.toggle('listening', on);
    },

    // 旧 speak 方法 - 内部使用
    speak: function(text, callback) {
        var self = this;
        if (typeof TTS !== 'undefined' && TTS.isAvailable && TTS.isAvailable()) {
            this.voiceState = 'speaking';
            TTS.speak(text).then(function() {
                self.voiceState = 'idle';
                if (callback) callback();
            });
            return;
        }

        if (!window.speechSynthesis) {
            if (callback) callback();
            return;
        }
        window.speechSynthesis.cancel();
        var clean = text.replace(/<[^>]*>/g, '').replace(/\*\*/g, '').replace(/#/g, '').trim();
        if (!clean) { if (callback) callback(); return; }

        this.speaking = true;
        this.voiceState = 'speaking';
        this.setVoiceStatus('speaking', '正在回复…');

        // 读取当前语音风格
        var vc = APP_CONFIG && APP_CONFIG.voice;
        var style = null;
        if (vc && vc.styles && vc.currentStyle) {
            style = vc.styles[vc.currentStyle];
        }

        var rate = (style && style.ttsRate) || 0.92;
        var pitch = (style && style.ttsPitch) || 1.05;
        var voicePref = (style && style.voicePref) || 'female';

        // 选最佳语音：Online Natural > 离线 > 性别匹配
        var voices = window.speechSynthesis.getVoices();
        var bestVoice = null;
        var maleNames = ['Yunxi', 'Yunyang', 'Yunfeng'];
        var femaleNames = ['Xiaoxiao', 'Xiaohan', 'Xiaomeng', 'Xiaoxuan', 'Xiaoyan'];
        var targetNames = voicePref === 'male' ? maleNames.concat(femaleNames) : femaleNames.concat(maleNames);
        // 先找 Online Natural 版本
        for (var t = 0; t < targetNames.length; t++) {
            for (var i = 0; i < voices.length; i++) {
                if (voices[i].name.indexOf(targetNames[t]) !== -1 && voices[i].name.indexOf('Online') !== -1 && voices[i].lang.indexOf('zh-CN') === 0) {
                    bestVoice = voices[i]; break;
                }
            }
            if (bestVoice) break;
        }
        // 再找离线版本
        if (!bestVoice) {
            for (var t = 0; t < targetNames.length; t++) {
                for (var i = 0; i < voices.length; i++) {
                    if (voices[i].name.indexOf(targetNames[t]) !== -1 && voices[i].lang.indexOf('zh-CN') === 0) {
                        bestVoice = voices[i]; break;
                    }
                }
                if (bestVoice) break;
            }
        }
        // 兜底：任意 Microsoft 中文语音
        if (!bestVoice) {
            for (var i = 0; i < voices.length; i++) {
                if (voices[i].name.indexOf('Microsoft') !== -1 && voices[i].lang.indexOf('zh-CN') === 0) {
                    bestVoice = voices[i]; break;
                }
            }
        }
        // 最后：任意 zh-CN
        if (!bestVoice) {
            for (var i = 0; i < voices.length; i++) {
                if (voices[i].lang.indexOf('zh-CN') === 0) { bestVoice = voices[i]; break; }
            }
        }

        // 拆分成句子逐条朗读（不截断）
        var sentences = clean.split(/[。！？\n]+/).filter(function(s) { return s.trim().length > 0; });
        if (sentences.length === 0) { sentences = [clean]; }
        // 限制最多读 8 句，避免太长
        if (sentences.length > 8) sentences = sentences.slice(0, 8);

        var idx = 0;
        function speakNext() {
            if (idx >= sentences.length) {
                self.speaking = false;
                self.voiceState = 'idle';
                if (callback) callback();
                return;
            }
            var u = new SpeechSynthesisUtterance(sentences[idx].trim());
            u.lang = 'zh-CN';
            u.rate = rate;
            u.pitch = pitch;
            u.volume = 1;
            if (bestVoice) u.voice = bestVoice;
            u.onend = function() { idx++; speakNext(); };
            u.onerror = function() { idx++; speakNext(); };
            window.speechSynthesis.speak(u);
        }
        speakNext();
    },

    // 公开方法 - speakResponse，兼容旧调用
    speakResponse: function(text, callback) {
        this.speak(text, callback);
    },

    initSpeechRecognition: function() {
        var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            var btn = document.getElementById('micBtn');
            if (btn) { btn.style.opacity = '0.3';
                btn.title = '浏览器不支持语音识别（请用Chrome）'; }
            return;
        }
        var self = this;
        this.recognition = new SpeechRecognition();
        this.recognition.lang = 'zh-CN';
        this.recognition.interimResults = true;
        this.recognition.continuous = false;
        this.recognition.maxAlternatives = 1;

        this.recognition.onresult = function(event) {
            var interim = '';
            var final = '';
            for (var i = event.resultIndex; i < event.results.length; i++) {
                var t = event.results[i][0].transcript;
                if (event.results[i].isFinal) { final += t; } else { interim += t; }
            }
            var vt = document.getElementById('voiceTranscript');
            if (interim && vt) {
                vt.innerHTML = '<span style="color:rgba(255,255,255,0.7);">👤 ' + interim + '_</span>';
            }
            if (final) {
                if (vt) vt.innerHTML = '<span style="color:rgba(255,255,255,0.9);">👤 ' + final + '</span>';
                self.retryCount = 0; // 成功识别，重置重试计数
                self.handleVoiceInput(final);
            }
        };

        this.recognition.onend = function() {
            self.listening = false;
            self.updateMicPulse(false);

            if (self.voiceMode && !self.speaking && self.voiceState !== 'thinking') {
                if (self.retryCount >= 3) {
                    self.setVoiceStatus('idle', '未检测到语音，点击麦克风重新开始');
                    self.retryCount = 0;
                    return;
                }
                self.retryCount++;
                setTimeout(function() {
                    self.startListening();
                }, 1000);
            }
        };

        this.recognition.onerror = function(e) {
            self.listening = false;
            self.updateMicPulse(false);

            if (e.error === 'no-speech' && self.voiceMode) {
                if (self.retryCount >= 3) {
                    self.setVoiceStatus('idle', '未检测到语音，点击麦克风重新开始');
                    self.retryCount = 0;
                    return;
                }
                self.retryCount++;
                setTimeout(function() { self.startListening(); }, 1000);
            } else if (e.error === 'not-allowed') {
                self.announce('麦克风权限被拒绝');
                self.retryCount = 0;
                self.stopVoiceMode();
            } else if (e.error === 'aborted') {
                // 正常中断，不处理
            } else if (self.voiceMode) {
                if (self.retryCount >= 3) {
                    self.setVoiceStatus('idle', '语音识别出错，点击麦克风重新开始');
                    self.retryCount = 0;
                    return;
                }
                self.retryCount++;
                setTimeout(function() { self.startListening(); }, 1000);
            }
        };
    },

    // 修复后：不再自己调 getBotResponse + speakResponse
    // 而是通过 handleSend() 走完整的 LLM → TTS 流程
    handleVoiceInput: function(text) {
        if (!this.voiceMode) return;

        var lower = text.replace(/[，。！？\s]/g, '').toLowerCase();
        if (lower.indexOf('退出') !== -1 || lower.indexOf('结束') !== -1 || lower.indexOf('再见') !== -1 || lower.indexOf('拜拜') !== -1) {
            this.voiceState = 'speaking';
            this.speak('好的，再见！对话记录已保存。', function() {
                this.stopVoiceMode();
            }.bind(this));
            return;
        }

        var time = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
        this.transcript.push({ role: 'user', text: text, time: time });

        this.voiceState = 'thinking';
        this.setVoiceStatus('thinking', '思考中…');

        var input = document.getElementById('chatInput');
        if (input && typeof handleSend === 'function') {
            input.value = text;
            // handleSend 会触发 onBotResponse，由 onBotResponse 负责 TTS
            handleSend();
        }
    },

    saveTranscript: function() {
        try {
            localStorage.setItem('a11y_transcript_' + AREA, JSON.stringify(this.transcript.slice(-50)));
        } catch (e) {}
    },

    toggleContrast: function() {
        this.highContrast = !this.highContrast;
        document.body.classList.toggle('high-contrast', this.highContrast);
        var btn = document.getElementById('a11yContrast');
        if (btn) btn.classList.toggle('active', this.highContrast);
        this.saveSettings();
        this.announce('高对比度模式：' + (this.highContrast ? '已开启' : '已关闭'));
    },

    changeFont: function(delta) {
        this.fontSize = Math.max(-2, Math.min(3, this.fontSize + delta));
        var sizes = ['85%', '92%', '100%', '112%', '128%', '150%'];
        document.documentElement.style.fontSize = sizes[this.fontSize + 2];
        this.saveSettings();
        this.announce('字体大小已调整');
    },

    saveSettings: function() {
        try {
            localStorage.setItem('a11y_voice', this.voiceEnabled ? '1' : '0');
            localStorage.setItem('a11y_contrast', this.highContrast ? '1' : '0');
            localStorage.setItem('a11y_font', String(this.fontSize));
            localStorage.setItem('voice_style', APP_CONFIG.voice.currentStyle);
        } catch (e) {}
    },

    loadSettings: function() {
        try {
            this.voiceEnabled = localStorage.getItem('a11y_voice') === '1';
            this.highContrast = localStorage.getItem('a11y_contrast') === '1';
            this.fontSize = parseInt(localStorage.getItem('a11y_font')) || 0;
            var savedStyle = localStorage.getItem('voice_style');
            if (savedStyle && APP_CONFIG && APP_CONFIG.voice && APP_CONFIG.voice.styles && APP_CONFIG.voice.styles[savedStyle]) {
                APP_CONFIG.voice.currentStyle = savedStyle;
            }
        } catch (e) {}
    },

    applySettings: function() {
        if (this.highContrast) document.body.classList.add('high-contrast');
        var sizes = ['85%', '92%', '100%', '112%', '128%', '150%'];
        document.documentElement.style.fontSize = sizes[this.fontSize + 2];
        var vt = document.getElementById('voiceToggle');
        if (vt) vt.classList.toggle('active', this.voiceEnabled);
        var ca = document.getElementById('a11yContrast');
        if (ca) ca.classList.toggle('active', this.highContrast);
    },

    setVoiceStyle: function(styleKey) {
        if (!APP_CONFIG || !APP_CONFIG.voice || !APP_CONFIG.voice.styles) return;
        if (!APP_CONFIG.voice.styles[styleKey]) return;

        APP_CONFIG.voice.currentStyle = styleKey;
        this.saveSettings();

        // 更新按钮高亮
        var btns = document.querySelectorAll('.voice-style-btn');
        btns.forEach(function(b) {
            b.classList.toggle('active', b.getAttribute('data-style') === styleKey);
        });

        // 简短提示
        var styleName = APP_CONFIG.voice.styles[styleKey].name;
        this.announce('语音风格已切换为：' + styleName);
    },

    announce: function(msg) {
        var el = document.getElementById('a11y-announcer');
        if (!el) {
            el = document.createElement('div');
            el.id = 'a11y-announcer';
            el.setAttribute('aria-live', 'polite');
            el.setAttribute('aria-atomic', 'true');
            el.className = 'sr-only';
            document.body.appendChild(el);
        }
        el.textContent = '';
        setTimeout(function() { el.textContent = msg; }, 50);
    },

    onBotResponse: function(text) {
        var self = this;

        // 语音对话模式：由 A11y 管理 TTS 播放
        if (this.voiceMode) {
            this.transcript.push({
                role: 'bot',
                text: text,
                time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
            });
            this.saveTranscript();

            // 在语音悬浮层展示机器人回复文字
            var vt = document.getElementById('voiceTranscript');
            if (vt) vt.innerHTML = '<span style="color:#4facfe;">🤖 ' + text.replace(/<[^>]*>/g, '') + '</span>';

            this.speak(text, function() {
                if (self.voiceMode) {
                    self.startListening();
                }
            });
            return;
        }

        // 非语音模式：voiceEnabled 开启时才朗读
        if (this.voiceEnabled) {
            this.speak(text);
        }
    }
};

document.addEventListener('DOMContentLoaded', function() {
    A11y.init();
    document.addEventListener('keydown', function(e) {
        if (e.ctrlKey && e.shiftKey && e.key === 'V') { e.preventDefault();
            A11y.toggleVoice(); }
        if (e.ctrlKey && e.shiftKey && e.key === 'C') { e.preventDefault();
            A11y.toggleContrast(); }
        if (e.ctrlKey && e.shiftKey && e.key === 'M') { e.preventDefault();
            A11y.toggleVoiceMode(); }
    });
});
