document.addEventListener('DOMContentLoaded', function() {
    initViewToggle();
    initNavButtons();
    initChatToggle();
    initKeyboardShortcuts();
});

function initViewToggle() {
    document.querySelectorAll('.view-btn').forEach(function(btn) {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.view-btn').forEach(function(b) { b.classList.remove('active'); });
            btn.classList.add('active');
            var mode = btn.getAttribute('data-mode');
            if (typeof setMapView === 'function') setMapView(mode);
        });
    });
}

function initNavButtons() {
    document.querySelectorAll('.nav-btn[data-view]').forEach(function(btn) {
        btn.addEventListener('click', function() {
            var view = this.getAttribute('data-view');
            document.querySelectorAll('.nav-btn[data-view]').forEach(function(b) { b.classList.remove('active'); });
            this.classList.add('active');

            if (view === 'map') {
                if (typeof map !== 'undefined' && map) {
                    map.setView(
                        scenicSpots && scenicSpots.length > 0 ? [scenicSpots[0].lat, scenicSpots[0].lng] : [30.556, 114.395],
                        13,
                        { animate: true, duration: 1 }
                    );
                }
            } else if (view === 'spots') {
                showSpotList();
            } else if (view === 'route') {
                showRouteList();
            }
        });
    });
}

function showSpotList() {
    var panel = document.getElementById('chatPanel');
    panel.classList.remove('collapsed');
    var messages = document.getElementById('chatMessages');
    messages.innerHTML = '';

    var html = '<div class="msg bot-msg"><div class="msg-avatar">📍</div><div class="msg-bubble"><strong>东湖景点列表（共' + window.scenicSpots.length + '处）</strong>';

    window.scenicSpots.forEach(function(spot) {
        var typeLabel = spot.type === 'main' ? '核心景区' : spot.type === 'garden' ? '花园' : spot.type === 'culture' ? '人文' : spot.type === 'entertainment' ? '娱乐' : spot.type === 'entrance' ? '入口' : spot.type === 'facility' ? '设施' : '景点';
        html +=
        '<div style="margin-top:0.8rem;padding:0.6rem;background:rgba(79,172,254,0.06);border-radius:10px;border:1px solid rgba(79,172,254,0.1);">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;">' +
        '<strong>' + spot.icon + ' ' + spot.name + '</strong>' +
        '<span style="font-size:0.7rem;color:rgba(200,210,220,0.5);">' + typeLabel + '</span></div>' +
        '<p style="font-size:0.78rem;color:rgba(200,210,220,0.6);margin-top:0.3rem;">' + spot.desc.substring(0,55) + '...</p>' +
        '<div style="margin-top:0.4rem;display:flex;gap:0.3rem;">' + spot.tags.map(function(t){ return '<span style="padding:0.1rem 0.4rem;background:rgba(79,172,254,0.12);border-radius:8px;font-size:0.68rem;color:#4facfe;">#'+t+'</span>'; }).join('') + '</div>' +
        '<button onclick="navigateToSpot(' + spot.lat + ',' + spot.lng + ')" style="margin-top:0.4rem;padding:0.25rem 0.7rem;background:linear-gradient(135deg,#4facfe,#00c6ff);border:none;color:#fff;border-radius:12px;cursor:pointer;font-size:0.7rem;font-family:inherit;"> 查看地图</button>' +
        '</div>';
    });

    html += '</div></div>';
    messages.innerHTML = html;
    messages.scrollTop = messages.scrollHeight;
}

function showRouteList() {
    var panel = document.getElementById('chatPanel');
    panel.classList.remove('collapsed');
    var messages = document.getElementById('chatMessages');
    messages.innerHTML = '';

    var icons = ['🌟','👨‍👩‍👧‍👦','📚','💑','🚴'];
    var colors = ['#4facfe','#ff6b9d','#ffa502','#ff6b6b','#7bed9f'];

    var html = '<div class="msg bot-msg"><div class="msg-avatar">🛤️</div><div class="msg-bubble"><strong>推荐游览路线</strong>';

    window.recommendedRoutes.forEach(function(route, i) {
        html +=
        '<div style="margin-top:0.8rem;padding:0.8rem;background:rgba(79,172,254,0.04);border-radius:12px;border-left:3px solid ' + colors[i] + ';">' +
        '<strong style="color:' + colors[i] + ';">' + icons[i] + ' ' + route.name + '</strong>' +
        '<p style="font-size:0.78rem;color:rgba(200,210,220,0.6);margin-top:0.3rem;">' + route.desc + '</p>' +
        '<div style="display:flex;gap:1rem;margin-top:0.4rem;font-size:0.7rem;color:rgba(200,210,220,0.4);">' +
        '<span>' + route.time + '</span><span>' + route.transport + '</span></div></div>';
    });

    html += '</div></div>';
    messages.innerHTML = html;
    messages.scrollTop = messages.scrollHeight;
}

function initChatToggle() {
    var toggleBtn = document.getElementById('chatToggle');
    var chatPanel = document.getElementById('chatPanel');
    toggleBtn.addEventListener('click', function() {
        chatPanel.classList.toggle('collapsed');
        toggleBtn.textContent = chatPanel.classList.contains('collapsed') ? '┼' : '─';
    });
}

function initKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        if (e.ctrlKey && e.key === 'k') { e.preventDefault(); document.getElementById('chatInput').focus(); }
        if (e.ctrlKey && e.key === 'b') { e.preventDefault(); document.getElementById('chatPanel').classList.toggle('collapsed'); }
    });
}
