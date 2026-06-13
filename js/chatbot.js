function findSpotByName(message) {
    var spots = window.scenicSpots || [];
    var best = null, bestLen = 0;
    for (var i = 0; i < spots.length; i++) {
        var s = spots[i];
        if (message.indexOf(s.name) !== -1 && s.name.length > bestLen) {
            best = s;
            bestLen = s.name.length;
        }
    }
    if (best) return best;

    var introMap = window.spotIntro || {};
    for (var key in introMap) {
        var entry = introMap[key];
        if (entry && entry.aliases) {
            for (var a = 0; a < entry.aliases.length; a++) {
                if (message.indexOf(entry.aliases[a]) !== -1) {
                    var sid = parseInt(key);
                    for (var j = 0; j < spots.length; j++) {
                        if (spots[j].id === sid) return spots[j];
                    }
                }
            }
        }
    }
    return null;
}

function findSubSpotByName(message) {
    var subs = window.currentSubs || [];
    var best = null, bestLen = 0;
    for (var i = 0; i < subs.length; i++) {
        if (message.indexOf(subs[i].name) !== -1 && subs[i].name.length > bestLen) {
            best = subs[i];
            bestLen = subs[i].name.length;
        }
    }
    return best;
}

function spotToIntro(spot) {
    var introMap = window.spotIntro || {};
    var detail = introMap[spot.id];
    if (detail) return detail.intro;

    var subs = window.currentSubs;
    var subCount = subs ? subs.length : 0;
    var parts = [];
    parts.push(spot.icon + ' **' + spot.name + '**  ');
    parts.push(spot.desc);
    parts.push('  ');
    parts.push('  类型：' + (spot.type === 'main' ? '核心景区' : spot.type === 'garden' ? '花园园林' : spot.type === 'culture' ? '人文古迹' : spot.type === 'entertainment' ? '娱乐休闲' : spot.type === 'entrance' ? '入口交通' : '景观设施'));
    parts.push('  标签：' + spot.tags.map(function(t) { return '#' + t; }).join('  '));
    if (subCount > 0) {
        parts.push('  内部景点：' + subCount + '处（点击地图标记可查看导览）  ');
    }
    parts.push('  _点击地图上"' + spot.name + '"的弹出窗口可导航到此景点_');
    return parts.join('\n');
}

function subSpotToIntro(sub, parentName) {
    return sub.icon + ' **' + sub.name + '**（' + parentName + '内）  \n' +
        sub.desc + '\n  \n  _点击地图标记可步行导航到此位置_';
}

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
    return bestScore > 0 ? best : null;
}

function getBotResponse(message) {
    var spot = findSpotByName(message);
    if (spot) {
        window.currentSubs = spot._subs || null;
        return spotToIntro(spot);
    }

    var sub = findSubSpotByName(message);
    if (sub) {
        var parent = '';
        var spots = window.scenicSpots || [];
        for (var i = 0; i < spots.length; i++) {
            if (spots[i]._subs) {
                for (var j = 0; j < spots[i]._subs.length; j++) {
                    if (spots[i]._subs[j].name === sub.name) { parent = spots[i].name; break; }
                }
                if (parent) break;
            }
        }
        return subSpotToIntro(sub, parent);
    }

    var entry = findBestMatch(message);
    if (entry) return entry.response;

    var kb = window.knowledgeBase || {};
    return kb.fallback ? kb.fallback.response : '  你可以问我：景点介绍、门票价格、交通指南、推荐路线、美食小吃、历史文化、最佳季节等信息。';
}

function formatMsg(text) {
    text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/\*(.*?)\*/g, '<em>$1</em>');
    var lines = text.split('\n');
    var result = '';
    for (var i = 0; i < lines.length; i++) {
        var line = lines[i].trim();
        if (line === '') {
            result += '<br>';
            continue;
        }
        if (/^[a-zA-Z0-9\u4e00-\u9fff]+[．、。]/.test(line) || line.indexOf('  ') === 0) {
            result += line + '<br>';
        } else {
            result += line + '<br>';
        }
    }
    return result;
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
    bubble.innerHTML = formatMsg(text);
    msgDiv.appendChild(avatar);
    msgDiv.appendChild(bubble);
    container.appendChild(msgDiv);
    container.scrollTop = container.scrollHeight;
    return msgDiv;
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
    var styleId = 'typingKeyframes';
    if (!document.getElementById(styleId)) {
        var style = document.createElement('style');
        style.id = styleId;
        style.textContent = '@keyframes typingBounce { 0%,100%{opacity:0.3;transform:translateY(0)} 50%{opacity:1;transform:translateY(-4px)} }';
        document.head.appendChild(style);
    }
    setTimeout(function() {
        var ind = document.getElementById('typingIndicator');
        if (ind) ind.remove();
        var resp = getBotResponse(text);
        addMessage(resp, 'bot');
        if (typeof A11y !== 'undefined') A11y.onBotResponse(resp);
    }, 600 + Math.random() * 400);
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
