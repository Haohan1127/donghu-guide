function findBestMatch(message) {
    var msg = message.toLowerCase();
    var best = null, bestScore = 0;
    var kb = window.knowledgeBase || {};
    for (var key in kb) {
        if (key === 'fallback') continue;
        var entry = kb[key], score = 0;
        if (entry.keywords) {
            for (var i = 0; i < entry.keywords.length; i++) {
                if (msg.indexOf(entry.keywords[i]) !== -1) score += entry.keywords[i].length;
            }
        }
        if (score > bestScore) { bestScore = score; best = entry; }
    }
    return bestScore > 0 ? best : (kb.fallback || null);
}

function getBotResponse(message) {
    var entry = findBestMatch(message);
    return entry ? entry.response : '🤔 你可以问我景点、门票、交通、路线等问题。';
}

function addMessage(text, type) {
    var container = document.getElementById('chatMessages');
    var msgDiv = document.createElement('div');
    msgDiv.className = 'msg ' + type + '-msg';
    var avatar = document.createElement('div');
    avatar.className = 'msg-avatar';
    avatar.textContent = type === 'bot' ? '🤖' : '👤';
    var bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    if (type === 'bot' && text.indexOf('\n') !== -1) {
        var lines = text.split('\n');
        var cur = '';
        for (var i = 0; i < lines.length; i++) {
            if (lines[i].trim() === '') {
                if (cur) { var p = document.createElement('p'); p.innerHTML = formatMsg(cur); bubble.appendChild(p); cur = ''; }
            } else { cur += (cur ? '\n' : '') + lines[i]; }
        }
        if (cur) { var p2 = document.createElement('p'); p2.innerHTML = formatMsg(cur); bubble.appendChild(p2); }
    } else { bubble.textContent = text; }
    msgDiv.appendChild(avatar);
    msgDiv.appendChild(bubble);
    container.appendChild(msgDiv);
    container.scrollTop = container.scrollHeight;
    return msgDiv;
}

function formatMsg(text) {
    return text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>').replace(/• /g, '&nbsp;&nbsp;• ');
}

function handleSend() {
    var input = document.getElementById('chatInput');
    var text = input.value.trim();
    if (!text) return;
    addMessage(text, 'user');
    input.value = '';
    var typing = document.createElement('div');
    typing.className = 'msg bot-msg';
    typing.id = 'typingIndicator';
    typing.innerHTML = '<div class="msg-avatar">🤖</div><div class="msg-bubble" style="display:flex;gap:4px;padding:0.6rem 1rem;"><span class="typing-dot" style="animation:typingBounce 0.6s infinite 0s">●</span><span class="typing-dot" style="animation:typingBounce 0.6s infinite 0.15s">●</span><span class="typing-dot" style="animation:typingBounce 0.6s infinite 0.3s">●</span></div>';
    document.getElementById('chatMessages').appendChild(typing);
    document.getElementById('chatMessages').scrollTop = document.getElementById('chatMessages').scrollHeight;
    var style = document.createElement('style');
    style.textContent = '@keyframes typingBounce { 0%,100%{opacity:0.3;transform:translateY(0)} 50%{opacity:1;transform:translateY(-4px)} }';
    document.head.appendChild(style);
    setTimeout(function() {
        var ind = document.getElementById('typingIndicator');
        if (ind) ind.remove();
        document.head.removeChild(style);
        var resp = getBotResponse(text);
        addMessage(resp, 'bot');
    }, 800 + Math.random() * 600);
}

document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('sendBtn').addEventListener('click', handleSend);
    var inp = document.getElementById('chatInput');
    inp.addEventListener('keypress', function(e) { if (e.key === 'Enter') handleSend(); });
    document.querySelectorAll('.quick-questions li').forEach(function(li) {
        li.addEventListener('click', function() { inp.value = li.textContent; handleSend(); });
    });
    document.querySelectorAll('.chip').forEach(function(chip) {
        chip.addEventListener('click', function() { inp.value = chip.getAttribute('data-q'); handleSend(); });
    });
});
