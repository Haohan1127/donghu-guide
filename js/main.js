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
                        scenicSpots && scenicSpots.length > 0 ? [scenicSpots[0].lat, scenicSpots[0].lng] : (areaConfig && areaConfig.center ? areaConfig.center : [30.55, 114.3]),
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
        var photoSrc = spot.photo || '';
        var photoTag = photoSrc ? '<img src="' + photoSrc + '" style="width:100%;height:80px;object-fit:cover;border-radius:6px;margin-bottom:0.3rem;" onerror="this.style.display=\'none\'" />' : '';
        html +=
        '<div style="margin-top:0.8rem;padding:0.6rem;background:rgba(79,172,254,0.06);border-radius:10px;border:1px solid rgba(79,172,254,0.1);">' +
        photoTag +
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

    var spots = window.scenicSpots || [];
    var spotOptions = spots.map(function(s) { return '<option value="' + s.id + '">' + s.icon + ' ' + s.name + '</option>'; }).join('');

    var icons = ['🌟','👨‍👩‍👧‍👦','📚','💑','🚴'];
    var colors = ['#4facfe','#ff6b9d','#ffa502','#ff6b6b','#7bed9f'];

    var html = '<div class="msg bot-msg"><div class="msg-avatar">🛤️</div><div class="msg-bubble" style="max-width:95%;">';

    html += '<strong style="font-size:0.95rem;"> 路线规划器</strong>';
    html += '<p style="font-size:0.75rem;color:rgba(200,210,220,0.5);margin-top:0.2rem;">选择起终点和途经景点，获取真实路径导航</p>';

    html += '<div class="route-planner">';

    html += '<div class="rp-row"><label class="rp-label">起点</label>';
    html += '<select class="rp-select" id="rpStart">' + spotOptions + '</select></div>';

    html += '<div class="rp-row"><label class="rp-label">终点</label>';
    html += '<select class="rp-select" id="rpEnd">' + spotOptions + '</select></div>';

    html += '<div id="rpWaypoints"></div>';

    html += '<button class="rp-add-waypoint" id="rpAddWaypoint" style="margin-top:0.5rem;">+ 添加途经景点</button>';

    html += '<div class="rp-mode-row" style="margin-top:0.8rem;">';
    html += '<label class="rp-label">方式</label>';
    html += '<div class="rp-mode-btns">';
    html += '<button class="rp-mode-btn active" data-mode="walking">🚶 步行</button>';
    html += '<button class="rp-mode-btn" data-mode="cycling">🚴 骑行</button>';
    html += '<button class="rp-mode-btn" data-mode="driving">🚗 驾车</button>';
    html += '</div></div>';

    html += '<button class="rp-plan-btn" id="rpPlanBtn"> 开始规划路线</button>';
    html += '</div>';

    html += '<div style="margin-top:1.2rem;"><strong style="font-size:0.9rem;">预设推荐路线</strong></div>';

    window.recommendedRoutes.forEach(function(route, i) {
        html +=
        '<div style="margin-top:0.6rem;padding:0.7rem;background:rgba(79,172,254,0.04);border-radius:12px;border-left:3px solid ' + colors[i] + ';">' +
        '<strong style="color:' + colors[i] + ';">' + icons[i] + ' ' + route.name + '</strong>' +
        '<p style="font-size:0.75rem;color:rgba(200,210,220,0.6);margin-top:0.2rem;">' + route.desc + '</p>' +
        '<div style="display:flex;gap:1rem;margin-top:0.3rem;font-size:0.68rem;color:rgba(200,210,220,0.4);">' +
        '<span>' + route.time + '</span><span>' + route.transport + '</span></div></div>';
    });

    html += '</div></div>';
    messages.innerHTML = html;
    messages.scrollTop = messages.scrollHeight;

    document.getElementById('rpAddWaypoint').addEventListener('click', function() {
        var container = document.getElementById('rpWaypoints');
        var idx = container.children.length;
        var row = document.createElement('div');
        row.className = 'rp-row';
        row.innerHTML =
        '<label class="rp-label">途经' + (idx+1) + '</label>' +
        '<select class="rp-select rp-waypoint">' + spotOptions + '</select>' +
        '<button class="rp-remove-wp" onclick="this.parentElement.remove()">✕</button>';
        container.appendChild(row);
        messages.scrollTop = messages.scrollHeight;
    });

    document.querySelectorAll('.rp-mode-btn').forEach(function(btn) {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.rp-mode-btn').forEach(function(b) { b.classList.remove('active'); });
            btn.classList.add('active');
        });
    });

    document.getElementById('rpPlanBtn').addEventListener('click', function() {
        var startId = parseInt(document.getElementById('rpStart').value);
        var endId = parseInt(document.getElementById('rpEnd').value);
        if (!startId || !endId) { alert('请选择起点和终点'); return; }
        if (startId === endId) { alert('起点和终点不能相同'); return; }

        var waypointIds = [];
        document.querySelectorAll('.rp-waypoint').forEach(function(sel) {
            var v = parseInt(sel.value);
            if (v && v !== startId && v !== endId) waypointIds.push(v);
        });

        var modeBtn = document.querySelector('.rp-mode-btn.active');
        var mode = modeBtn ? modeBtn.getAttribute('data-mode') : 'walking';

        if (typeof window.planRoute === 'function') {
            window.planRoute(startId, endId, waypointIds, mode);
        }
    });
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

function showAreaGuide(areaId) {
    var data = window.subSpotsData && window.subSpotsData[areaId];
    if (!data) return;

    var panel = document.getElementById('chatPanel');
    panel.classList.remove('collapsed');
    var messages = document.getElementById('chatMessages');
    messages.innerHTML = '';

    var html = '<div class="area-guide">';
    html += '<div class="area-guide-header">';
    html += '<span class="area-guide-icon">' + data.icon + '</span>';
    html += '<div><strong class="area-guide-name">' + data.name + '</strong>';
    html += '<span class="area-guide-badge">内部导览</span></div>';
    html += '<button class="area-guide-close" onclick="window._closeAreaGuide()">✕</button>';
    html += '</div>';

    html += '<p class="area-guide-desc">' + data.desc + '</p>';
    html += '<div class="area-guide-tips">' + data.tips + '</div>';

    html += '<div class="area-guide-spots"><strong>景点分布（' + data.spots.length + '处）</strong>';

    data.spots.forEach(function(sub, i) {
        var gLat = sub.lat;
        var gLng = sub.lng;

        html +=
        '<div class="area-spot-item" onclick="window._navToSub(' + gLat + ',' + gLng + ')" style="cursor:pointer;">' +
        '<span class="area-spot-num">' + (i + 1) + '</span>' +
        '<div class="area-spot-info">' +
        '<strong>' + sub.icon + ' ' + sub.name + '</strong>' +
        '<p>' + sub.desc.substring(0, 55) + '...</p>' +
        '<div class="area-spot-tags">' + sub.tags.map(function(t){ return '<span>#'+t+'</span>'; }).join('') + '</div>' +
        '</div>' +
        '<span class="area-spot-arrow">→</span>' +
        '</div>';
    });

    html += '</div>';

    html += '<div class="area-guide-actions">';
    html += '<button class="area-btn" onclick="window._planAreaRoute(' + areaId + ')"> 一键游览路线</button>';
    html += '<button class="area-btn secondary" onclick="window._closeAreaGuide()"> 返回全景地图</button>';
    html += '</div>';

    html += '</div>';
    messages.innerHTML = html;
    messages.scrollTop = 0;
}

window._closeAreaGuide = function() {
    if (typeof window.clearSubSpotMarkers === 'function') window.clearSubSpotMarkers();
    if (window.scenicSpots && window.scenicSpots.length > 0) {
        window.map.setView([window.scenicSpots[0].lat, window.scenicSpots[0].lng], 13, { animate: true, duration: 1 });
    }
    document.getElementById('chatMessages').innerHTML = '';
};

window._planAreaRoute = function(areaId) {
    var data = window.subSpotsData && window.subSpotsData[areaId];
    if (!data || !data.spots || data.spots.length < 2) return;

    var spotIds = [];
    data.spots.forEach(function(sub) { spotIds.push(sub.id); });

    if (typeof window.planAreaSubRoute === 'function') {
        window.planAreaSubRoute(areaId);
    }
};

window.showAreaGuide = showAreaGuide;
