document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.view-btn[data-mode]').forEach(function(btn) {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.view-btn[data-mode]').forEach(function(b) { b.classList.remove('active'); });
            btn.classList.add('active');
            if (typeof setMapView === 'function') setMapView(btn.getAttribute('data-mode'));
        });
    });
    document.querySelectorAll('.nav-btn[data-view]').forEach(function(btn) {
        btn.addEventListener('click', function() {
            var view = this.getAttribute('data-view');
            document.querySelectorAll('.nav-btn[data-view]').forEach(function(b) { b.classList.remove('active'); });
            this.classList.add('active');
            if (view === 'map') {
                if (map && SCENIC_SPOTS.length > 0) map.setView([SCENIC_SPOTS[0].lat, SCENIC_SPOTS[0].lng], CFG.zoom, { animate: true, duration: 1 });
                clearNavLine();
            } else if (view === 'spots') showSpotList();
            else if (view === 'route') showRouteList();
        });
    });
    document.getElementById('chatToggle').addEventListener('click', function() {
        var panel = document.getElementById('chatPanel');
        panel.classList.toggle('collapsed');
        var collapsed = panel.classList.contains('collapsed');
        this.innerHTML = collapsed
            ? '<svg viewBox="0 0 16 16" width="14" height="14" fill="none"><path d="M3 7H13M8 3V11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
            : '<svg viewBox="0 0 16 16" width="14" height="14" fill="none"><path d="M3 7H13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
        setTimeout(function() { if (typeof map !== 'undefined' && map) map.invalidateSize(); }, 450);
    });
    document.addEventListener('keydown', function(e) {
        if (e.ctrlKey && e.key === 'k') { e.preventDefault();
            document.getElementById('chatInput').focus(); }
    });
});

function showSpotList() {
    var panel = document.getElementById('chatPanel');
    panel.classList.remove('collapsed');
    var msgs = document.getElementById('chatMessages');
    msgs.innerHTML = '';
    var html = '<div class="msg bot-msg"><div class="msg-avatar">  </div><div class="msg-bubble"><strong>景点列表（共' + SCENIC_SPOTS.length + '处）</strong>';
    SCENIC_SPOTS.forEach(function(s) {
        var typeLabel = s.type === 'main' ? '核心景区' : s.type === 'garden' ? '花园' : s.type === 'culture' ? '人文' : s.type === 'entertainment' ? '娱乐' : s.type === 'entrance' ? '入口' : s.type === 'facility' ? '设施' : '景点';
        html += '<div style="margin-top:0.8rem;padding:0.6rem;background:rgba(79,172,254,0.06);border-radius:10px;border:1px solid rgba(79,172,254,0.1);">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;"><strong>' + s.icon + ' ' + s.name + '</strong>' +
            '<span style="font-size:0.7rem;color:rgba(200,210,220,0.5);">' + typeLabel + '</span></div>' +
            '<p style="font-size:0.78rem;color:rgba(200,210,220,0.6);margin-top:0.3rem;">' + s.desc.substring(0, 55) + '...</p>' +
            '<div style="margin-top:0.4rem;display:flex;gap:0.3rem;">' + s.tags.map(function(t) { return '<span style="padding:0.1rem 0.4rem;background:rgba(79,172,254,0.12);border-radius:8px;font-size:0.68rem;color:#4facfe;">#' + t + '</span>'; }).join('') + '</div>' +
            '<button onclick="navTo(' + s.lat + ',' + s.lng + ',' + s.id + ')" style="margin-top:0.4rem;padding:0.25rem 0.7rem;background:linear-gradient(135deg,#4facfe,#00c6ff);border:none;color:#fff;border-radius:12px;cursor:pointer;font-size:0.7rem;font-family:inherit;">  查看地图</button></div>';
    });
    html += '</div></div>';
    msgs.innerHTML = html;
    msgs.scrollTop = msgs.scrollHeight;
}

function showRouteList() {
    var panel = document.getElementById('chatPanel');
    panel.classList.remove('collapsed');
    var msgs = document.getElementById('chatMessages');
    msgs.innerHTML = '';
    var icons = ['  ', '  ', '  ', '  ', '  '];
    var colors = ['#4facfe', '#ff6b9d', '#ffa502', '#ff6b6b', '#7bed9f'];
    var html = '<div class="msg bot-msg"><div class="msg-avatar">  </div><div class="msg-bubble" style="max-width:95%;"><strong>路线规划器</strong>' +
        '<p style="font-size:0.75rem;color:rgba(200,210,220,0.5);margin-top:0.2rem;">选择起终点，获取真实路径导航</p>' +
        '<div class="route-planner">';
    var spotOpts = SCENIC_SPOTS.map(function(s) { return '<option value="' + s.id + '">' + s.icon + ' ' + s.name + '</option>'; }).join('');
    html += '<div class="rp-row"><label class="rp-label">起点</label><select class="rp-select" id="rpStart">' + spotOpts + '</select></div>';
    html += '<div class="rp-row"><label class="rp-label">终点</label><select class="rp-select" id="rpEnd">' + spotOpts + '</select></div>';
    html += '<div id="rpWaypoints"></div>';
    html += '<button class="rp-add-waypoint" id="rpAddWaypoint" style="margin-top:0.5rem;">+ 添加途经景点</button>';
    html += '<button class="rp-plan-btn" id="rpPlanBtn" style="margin-top:0.8rem;">  开始规划路线</button></div>';
    html += '<div style="margin-top:1.2rem;"><strong style="font-size:0.9rem;">预设推荐路线</strong></div>';
    RECOMMENDED_ROUTES.forEach(function(r, i) {
        html += '<div class="preset-route-card" data-route-idx="' + i + '" style="margin-top:0.6rem;padding:0.7rem;background:rgba(79,172,254,0.04);border-radius:12px;border-left:3px solid ' + colors[i % 5] + ';cursor:pointer;transition:all 0.3s;" onmouseenter="this.style.background=\'rgba(79,172,254,0.12)\'" onmouseleave="this.style.background=\'rgba(79,172,254,0.04)\'">' +
            '<strong style="color:' + colors[i % 5] + ';">' + icons[i % 5] + ' ' + r.name + '</strong>' +
            '<p style="font-size:0.75rem;color:rgba(200,210,220,0.6);margin-top:0.2rem;">' + r.desc + '</p>' +
            '<div style="display:flex;gap:1rem;margin-top:0.3rem;font-size:0.68rem;color:rgba(200,210,220,0.4);"><span>  ' + r.time + '</span><span>  ' + r.transport + '</span><span style="color:#4facfe;font-size:0.7rem;">点击导航</span></div></div>';
    });
    html += '</div></div>';
    msgs.innerHTML = html;
    msgs.scrollTop = msgs.scrollHeight;
    document.getElementById('rpAddWaypoint').addEventListener('click', function() {
        var c = document.getElementById('rpWaypoints');
        var row = document.createElement('div');
        row.className = 'rp-row';
        row.innerHTML = '<label class="rp-label">途经' + (c.children.length + 1) + '</label><select class="rp-select rp-waypoint">' + spotOpts + '</select><button class="rp-remove-wp" onclick="this.parentElement.remove()"> </button>';
        c.appendChild(row);
    });
    document.getElementById('rpPlanBtn').addEventListener('click', function() {
        var sid = parseInt(document.getElementById('rpStart').value);
        var eid = parseInt(document.getElementById('rpEnd').value);
        if (!sid || !eid || sid === eid) { alert('请选择不同的起点和终点'); return; }
        var sspot = SCENIC_SPOTS.find(function(s) { return s.id === sid; });
        var espot = SCENIC_SPOTS.find(function(s) { return s.id === eid; });
        if (!sspot || !espot) return;
        var waypoints = [
            [sspot.lat, sspot.lng]
        ];
        document.querySelectorAll('.rp-waypoint').forEach(function(sel) {
            var wid = parseInt(sel.value);
            if (wid) {
                var ws = SCENIC_SPOTS.find(function(s) { return s.id === wid; });
                if (ws) waypoints.push([ws.lat, ws.lng]);
            }
        });
        waypoints.push([espot.lat, espot.lng]);
        if (typeof navMulti === 'function') {
            navMulti(waypoints);
        } else {
            waypoints.forEach(function(wp) { navTo(wp[0], wp[1]); });
        }
    });

    // 预设路线点击：模糊匹配景点名 → 多段导航
    document.querySelectorAll('.preset-route-card').forEach(function(card) {
        card.addEventListener('click', function() {
            var idx = parseInt(this.getAttribute('data-route-idx'));
            var route = RECOMMENDED_ROUTES[idx];
            if (!route) return;
            var waypoints = matchRouteToSpots(route.desc);
            if (waypoints.length >= 2) {
                if (typeof navMulti === 'function') navMulti(waypoints);
                else waypoints.forEach(function(wp) { navTo(wp[0], wp[1]); });
            } else if (waypoints.length === 1) {
                navTo(waypoints[0][0], waypoints[0][1]);
            }
        });
    });
}

// 模糊匹配路线描述中的景点名 → 坐标数组
function matchRouteToSpots(desc) {
    var segments = desc.split('→');
    var waypoints = [];
    var spotIntro = window.spotIntro || {};

    segments.forEach(function(seg) {
        var name = seg.trim();
        name = name.replace(/骑行|全程约\d+km|约\d+km|站下车|出发/gi, '').trim();
        if (!name) return;

        // 精确匹配
        var match = SCENIC_SPOTS.find(function(s) { return s.name === name; });
        if (match) { waypoints.push([match.lat, match.lng]); return; }

        // 包含匹配
        match = SCENIC_SPOTS.find(function(s) {
            return s.name.indexOf(name) >= 0 || name.indexOf(s.name) >= 0;
        });
        if (match) { waypoints.push([match.lat, match.lng]); return; }

        // 别名匹配
        for (var id in spotIntro) {
            var info = spotIntro[id];
            if (info && info.aliases && info.aliases.some(function(a) {
                return name.indexOf(a) >= 0 || a.indexOf(name) >= 0;
            })) {
                var spot = SCENIC_SPOTS.find(function(s) { return s.id === parseInt(id); });
                if (spot) { waypoints.push([spot.lat, spot.lng]); return; }
            }
        }

        // 前2字模糊匹配
        var short = name.substring(0, 2);
        match = SCENIC_SPOTS.find(function(s) { return s.name.indexOf(short) >= 0; });
        if (match) { waypoints.push([match.lat, match.lng]); return; }
    });

    return waypoints;
}
