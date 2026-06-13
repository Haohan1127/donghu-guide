var A11y = {
    voiceEnabled: false,
    voiceMode: false,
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
        el.innerHTML =
            '<div class="voice-overlay-inner">' +
            '<div class="voice-status-icon" id="voiceStatusIcon">🎤</div>' +
            '<div class="voice-status-text" id="voiceStatusText">准备就绪</div>' +
            '<div class="voice-wave" id="voiceWave"><span></span><span></span><span></span><span></span><span></span></div>' +
            '<div class="voice-transcript" id="voiceTranscript"></div>' +
            '<button class="voice-end-btn" id="voiceEndBtn">结束对话</button>' +
            '</div>';
        document.body.appendChild(el);
        var self = this;
        document.getElementById('voiceEndBtn').addEventListener('click', function() { self.stopVoiceMode(); });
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
        this.transcript = [];
        var overlay = document.getElementById('voiceOverlay');
        if (overlay) overlay.classList.add('active');
        var btn = document.getElementById('micBtn');
        if (btn) btn.classList.add('active');
        var vt = document.getElementById('voiceToggle');
        if (vt) vt.classList.add('active');
        var panel = document.getElementById('chatPanel');
        if (panel) panel.classList.remove('collapsed');
        this.speak('你好，我是' + (AREA_NAMES ? AREA_NAMES[AREA] : '景区小智') + '，请问有什么可以帮您？');
        var self = this;
        setTimeout(function() { self.startListening(); }, 2000);
    },

    stopVoiceMode: function() {
        this.voiceMode = false;
        this.listening = false;
        if (this.recognition) {
            try { this.recognition.stop(); } catch (e) {}
        }
        window.speechSynthesis && window.speechSynthesis.cancel();
        var overlay = document.getElementById('voiceOverlay');
        if (overlay) overlay.classList.remove('active');
        var btn = document.getElementById('micBtn');
        if (btn) btn.classList.remove('active');
        this.setVoiceStatus('idle', '对话已结束');
        var self = this;
        setTimeout(function() {
            document.getElementById('voiceTranscript').textContent = '';
        }, 800);
    },

    startListening: function() {
        if (!this.voiceMode || !this.recognition) return;
        this.listening = true;
        this.setVoiceStatus('listening', '正在聆听…');
        this.updateMicPulse(true);
        try { this.recognition.start(); } catch (e) {}
    },

    setVoiceStatus: function(state, text) {
        var icon = document.getElementById('voiceStatusIcon');
        var status = document.getElementById('voiceStatusText');
        var wave = document.getElementById('voiceWave');
        if (icon) {
            var icons = { listening: '🎤', speaking: '🔊', idle: '💤', thinking: '🤔' };
            icon.textContent = icons[state] || '🎤';
        }
        if (status) status.textContent = text;
        if (wave) {
            wave.className = 'voice-wave';
            if (state === 'listening') wave.classList.add('listening');
            if (state === 'speaking') wave.classList.add('speaking');
        }
    },

    updateMicPulse: function(on) {
        var btn = document.getElementById('micBtn');
        if (btn) btn.classList.toggle('listening', on);
    },

    speakResponse: function(text, callback) {
        if (!window.speechSynthesis) {
            if (callback) callback();
            return;
        }
        window.speechSynthesis.cancel();
        var clean = text.replace(/<[^>]*>/g, '').replace(/\*\*/g, '').replace(/#/g, '').trim();
        if (!clean) { if (callback) callback(); return; }
        var sentences = clean.split(/[。！？\n]+/).filter(function(s) { return s.trim().length > 0; });
        if (sentences.length === 0) { if (callback) callback(); return; }

        this.speaking = true;
        this.setVoiceStatus('speaking', '正在回复…');
        var self = this;
        var idx = 0;

        function speakNext() {
            if (idx >= sentences.length) {
                self.speaking = false;
                if (callback) callback();
                return;
            }
            var u = new SpeechSynthesisUtterance(sentences[idx].trim());
            u.lang = 'zh-CN';
            u.rate = 0.92;
            u.pitch = 1.08;
            u.volume = 1;
            var voices = window.speechSynthesis.getVoices();
            for (var i = 0; i < voices.length; i++) {
                if (voices[i].lang.indexOf('zh-CN') === 0) { u.voice = voices[i]; break; }
            }
            u.onend = function() { idx++;
                speakNext(); };
            u.onerror = function() { idx++;
                speakNext(); };
            window.speechSynthesis.speak(u);
        }
        speakNext();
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
            var display = final || interim;
            var vt = document.getElementById('voiceTranscript');
            if (vt && display) vt.textContent = display;
            if (final) {
                self.handleVoiceInput(final);
            }
        };

        this.recognition.onend = function() {
            self.listening = false;
            self.updateMicPulse(false);
            if (self.voiceMode && !self.speaking) {
                setTimeout(function() { self.startListening(); }, 300);
            }
        };

        this.recognition.onerror = function(e) {
            self.listening = false;
            self.updateMicPulse(false);
            if (e.error === 'no-speech' && self.voiceMode) {
                setTimeout(function() { self.startListening(); }, 500);
            } else if (e.error === 'not-allowed') {
                self.announce('麦克风权限被拒绝');
                self.stopVoiceMode();
            } else if (e.error !== 'aborted' && self.voiceMode) {
                setTimeout(function() { self.startListening(); }, 800);
            }
        };
    },

    handleVoiceInput: function(text) {
        if (!this.voiceMode) return;
        var lower = text.replace(/[，。！？\s]/g, '').toLowerCase();
        if (lower.indexOf('退出') !== -1 || lower.indexOf('结束') !== -1 || lower.indexOf('再见') !== -1 || lower.indexOf('拜拜') !== -1) {
            this.speak('好的，再见！对话记录已保存。');
            var self = this;
            setTimeout(function() { self.stopVoiceMode(); }, 2000);
            return;
        }

        var time = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
        this.transcript.push({ role: 'user', text: text, time: time });

        var input = document.getElementById('chatInput');
        if (input) {
            input.value = text;
            if (typeof handleSend === 'function') {
                var prevVoice = this.voiceEnabled;
                handleSend();
                this.voiceEnabled = prevVoice;
            }
        }

        var self = this;
        this.setVoiceStatus('thinking', '思考中…');
        var resp = typeof getBotResponse === 'function' ? getBotResponse(text) : '请再说一遍';
        this.transcript.push({ role: 'bot', text: resp, time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) });
        this.saveTranscript();

        this.speakResponse(resp, function() {
            if (self.voiceMode) self.startListening();
        });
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
        } catch (e) {}
    },

    loadSettings: function() {
        try {
            this.voiceEnabled = localStorage.getItem('a11y_voice') === '1';
            this.highContrast = localStorage.getItem('a11y_contrast') === '1';
            this.fontSize = parseInt(localStorage.getItem('a11y_font')) || 0;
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
        if (this.voiceEnabled && !this.voiceMode) {
            this.speakResponse(text);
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
