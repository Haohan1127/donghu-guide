var AREA = (function() {
    var m = location.search.match(/area=(\w+)/);
    return m && AREA_DATA[m[1]] ? m[1] : 'donghu';
})();
var _EDIT_MODE = false; // 由 Ctrl+Shift+E 快捷键切换
var _spotMarkers = [];

var CFG = AREA_DATA[AREA];
var SCENIC_SPOTS = CFG.spots;
var RECOMMENDED_ROUTES = CFG.routes;
var KB = CFG.knowledgeBase;
window.knowledgeBase = KB;
window.scenicSpots = SCENIC_SPOTS;
window.recommendedRoutes = RECOMMENDED_ROUTES;
window.spotIntro = CFG.spotIntro || {};
document.title = CFG.name + ' · 智慧导览';

// GPS 定位转换：浏览器 Geolocation API 返回 WGS-84，需转为 GCJ-02 适配高德瓦片
// data.js 中所有景点坐标已手工校准为 GCJ-02，无需额外转换

function wgs84ToGcj02(lng, lat) {
    if (lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271) return [lng, lat];
    var a = 6378245.0, ee = 0.00669342162296594323, pi = Math.PI;
    function _tlat(x, y) { var r = -100 + 2*x + 3*y + 0.2*y*y + 0.1*x*y + 0.2*Math.sqrt(Math.abs(x)); r += (20*Math.sin(6*x*pi)+20*Math.sin(2*x*pi))*2/3; r += (20*Math.sin(y*pi)+40*Math.sin(y/3*pi))*2/3; r += (160*Math.sin(y/12*pi)+320*Math.sin(y*pi/30))*2/3; return r; }
    function _tlng(x, y) { var r = 300 + x + 2*y + 0.1*x*x + 0.1*x*y + 0.1*Math.sqrt(Math.abs(x)); r += (20*Math.sin(6*x*pi)+20*Math.sin(2*x*pi))*2/3; r += (20*Math.sin(x*pi)+40*Math.sin(x/3*pi))*2/3; r += (150*Math.sin(x/12*pi)+300*Math.sin(x/30*pi))*2/3; return r; }
    var dLat = _tlat(lng - 105, lat - 35), dLng = _tlng(lng - 105, lat - 35);
    var r = lat / 180 * pi, m = Math.sin(r); m = 1 - ee * m * m; var s = Math.sqrt(m);
    dLat = dLat * 180 / ((a * (1 - ee)) / (m * s) * pi);
    dLng = dLng * 180 / (a / s * Math.cos(r) * pi);
    return [lng + dLng, lat + dLat];
}

// ===== 路线系统：本地预计算，点击秒显，无需 API =====
// 计算起点到每个景点的直线距离和时间，附带景区默认路线描述
// ===== 每个景点的固定距离和时间（基于 CFG.center 哈弗辛距离） =====
var _spotRouteInfo = {
    1:  { dist: 3100, dur: 2240, tips: ['从景区中心出发，向北偏西方向步行前往【听涛景区】','沿景区步道和绿道行走，途中注意指示牌'] },
    2:  { dist: 1300, dur: 940,  tips: ['从景区中心出发，向南偏东方向步行前往【磨山景区】','沿景区步道和绿道行走，途中注意指示牌'] },
    3:  { dist: 3500, dur: 2530, tips: ['从景区中心出发，向北偏东方向步行前往【落雁景区】','沿景区步道和绿道行走，途中注意指示牌'] },
    4:  { dist: 3900, dur: 2820, tips: ['从景区中心出发，向南偏东方向步行前往【吹笛景区】','沿景区步道和绿道行走，途中注意指示牌'] },
    5:  { dist: 3200, dur: 2310, tips: ['从景区中心出发，向南偏西方向步行前往【珞洪景区】','沿景区步道和绿道行走，途中注意指示牌'] },
    6:  { dist: 1000, dur: 720,  tips: ['从景区中心出发，向北偏西方向步行前往【东湖绿道】','沿景区步道和绿道行走，途中注意指示牌'] },
    7:  { dist: 3700, dur: 2670, tips: ['从景区中心出发，向北偏西方向步行前往【湖北省博物馆】','沿景区步道和绿道行走，途中注意指示牌'] },
    8:  { dist: 1100, dur: 800,  tips: ['从景区中心出发，向南偏东方向步行前往【东湖樱花园】','沿景区步道和绿道行走，途中注意指示牌'] },
    9:  { dist: 1200, dur: 870,  tips: ['从景区中心出发，向南偏东方向步行前往【东湖梅园】','沿景区步道和绿道行走，途中注意指示牌'] },
    10: { dist: 1500, dur: 1080, tips: ['从景区中心出发，向南偏东方向步行前往【楚城】','沿景区步道和绿道行走，途中注意指示牌'] },
    11: { dist: 3500, dur: 2530, tips: ['从景区中心出发，向北偏西方向步行前往【梨园广场】','沿景区步道和绿道行走，途中注意指示牌'] },
    12: { dist: 1600, dur: 1160, tips: ['从景区中心出发，向南偏东方向步行前往【磨山索道】','沿景区步道和绿道行走，途中注意指示牌'] },
    13: { dist: 3100, dur: 2240, tips: ['从景区中心出发，向北偏西方向步行前往【东湖海洋乐园】','沿景区步道和绿道行走，途中注意指示牌'] },
    14: { dist: 2600, dur: 1880, tips: ['从景区中心出发，向北偏西方向步行前往【行吟阁】','沿景区步道和绿道行走，途中注意指示牌'] },
    15: { dist: 3400, dur: 2460, tips: ['从景区中心出发，向北偏东方向步行前往【雁洲索桥】','沿景区步道和绿道行走，途中注意指示牌'] }
};

function fmtDist(meters) {
    if (!isFinite(meters) || meters <= 0) return '<0.1 km';
    if (meters < 100) return (meters / 1000).toFixed(2) + ' km';
    if (meters < 1000) return (meters / 1000).toFixed(1) + ' km';
    return (meters / 1000).toFixed(1) + ' km';
}
function fmtDur(seconds) {
    if (!isFinite(seconds) || seconds <= 0) return '<1分钟';
    var min = Math.round(seconds / 60);
    if (min < 1) return '<1分钟';
    if (min < 60) return min + '分钟';
    return Math.floor(min / 60) + '小时' + (min % 60) + '分钟';
}

var map, currentTransportMode = 'walking', currentRouteLayers = [], userLocation = null, userMarker = null;
var vectorTileLayer, satelliteTileLayer;
var currentMapMode = 'vector';
var _routeGen = 0;

// 通过服务端代理调用高德 API（只拿路线折线，距离和时间用本地预计算值）
function _amapWalk(fromLng, fromLat, toLng, toLat, callback) {
    var url = '/api/amap/walking?origin=' + fromLng.toFixed(6) + ',' + fromLat.toFixed(6) +
        '&destination=' + toLng.toFixed(6) + ',' + toLat.toFixed(6) +
        '&key=98f5d1a50ab81a49276c43dd9a120f39';
    var timeout = setTimeout(function() { callback(null); }, 8000);
    fetch(url).then(function(r) { return r.json(); }).then(function(data) {
        clearTimeout(timeout);
        callback(data);
    }).catch(function() {
        clearTimeout(timeout);
        callback(null);
    });
}

function drawRoute(destLat, destLng, spotId) {
    var slat, slng;
    if (userLocation) { slat = userLocation[0];
        slng = userLocation[1]; } else { slat = CFG.center[0];
        slng = CFG.center[1]; }
    var gen = ++_routeGen;
    // 直接用 spotId 取固定数据
    var info = spotId && _spotRouteInfo[spotId];
    if (info && info.dist > 0) {
        showRoutePanel(fmtDist(info.dist), fmtDur(info.dur), info.tips);
    } else {
        showRoutePanel('计算中…', '', []);
    }
    document.getElementById('navClearBtn').style.display = 'flex';
    // 异步获取真实路线折线
    _amapWalk(slng, slat, destLng, destLat, function(data) {
        if (gen !== _routeGen) return;
        if (data && data.status === '1' && data.route && data.route.paths && data.route.paths[0]) {
            clearRouteLayers();
            showAmapRoute(data.route.paths[0], [slat, slng], [destLat, destLng], spotId);
        }
        // API 失败不画线，面板已显示固定数据，保持不变
    });
}

function initMap() {
    map = L.map('eastLakeMap', {
        center: CFG.center,
        zoom: CFG.zoom,
        zoomControl: false,
        attributionControl: false,
        fadeAnimation: true,
        zoomAnimation: true
    });
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ position: 'bottomleft', metric: true, imperial: false, maxWidth: 120 }).addTo(map);
    L.control.attribution({ position: 'bottomleft', prefix: '© ' + CFG.name + '智慧导览' }).addTo(map);

    vectorTileLayer = L.tileLayer('https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}', {
        subdomains: ['1', '2', '3', '4'],
        maxZoom: 18,
        zIndex: 1
    }).addTo(map);

    satelliteTileLayer = L.tileLayer('https://webst0{s}.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}', {
        subdomains: ['1', '2', '3', '4'],
        maxZoom: 18,
        zIndex: 1
    });
    satelliteTileLayer._annotationLayer = L.tileLayer('https://webst0{s}.is.autonavi.com/appmaptile?style=8&x={x}&y={y}&z={z}', {
        subdomains: ['1', '2', '3', '4'],
        maxZoom: 18,
        zIndex: 2
    });

    addMarkers();
    initLocateBtn();

    map.on('tileload', function() {
        var el = document.getElementById('mapLoading');
        if (el) el.classList.add('hidden');
    });
    setTimeout(function() {
        var el = document.getElementById('mapLoading');
        if (el) el.classList.add('hidden');
    }, 3000);
}

function addMarkers() {
    SCENIC_SPOTS.forEach(function(s) {
        var size = s.type === 'main' ? 42 : 34;
        var color = s.type === 'main' ? '#4facfe' : s.type === 'garden' ? '#ff6b9d' : s.type === 'culture' ? '#ffa502' : s.type === 'entertainment' ? '#7bed9f' : s.type === 'entrance' ? '#70a1ff' : '#a29bfe';
        var svg = '<svg width="' + size + '" height="' + (size + 12) + '" viewBox="0 0 ' + size + ' ' + (size + 12) + '" xmlns="http://www.w3.org/2000/svg">' +
            '<defs><filter id="sd_' + s.id + '"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="' + color + '" flood-opacity="0.45"/></filter>' +
            '<linearGradient id="g_' + s.id + '"><stop offset="0%" stop-color="' + color + '"/><stop offset="100%" stop-color="' + color + '" stop-opacity="0.85"/></linearGradient></defs>' +
            '<path d="M' + (size / 2) + ' 0 C' + (size / 2 - 9) + ' ' + (size / 2 - 10) + ' 0 ' + (size / 2) + ' ' + (size / 2) + ' ' + (size + 10) + ' C' + size + ' ' + (size / 2) + ' ' + (size / 2 + 9) + ' ' + (size / 2 - 10) + ' ' + (size / 2) + ' 0Z" fill="url(#g_' + s.id + ')" filter="url(#sd_' + s.id + ')" stroke="white" stroke-width="2"/>' +
            '<circle cx="' + (size / 2) + '" cy="' + (size / 2 - 3) + '" r="' + (size / 4 - 1) + '" fill="white" opacity="0.95"/>' +
            '<text x="' + (size / 2) + '" y="' + (size / 2 + 2) + '" text-anchor="middle" font-size="' + (size / 3) + '" style="font-family:Segoe UI Emoji,sans-serif">' + s.icon + '</text></svg>';
        var icon = L.divIcon({ className: 'custom-marker', html: svg, iconSize: [size, size + 12], iconAnchor: [size / 2, size + 12], popupAnchor: [0, -(size + 14)] });
        var m = L.marker([s.lat, s.lng], { icon: icon, draggable: true }).addTo(map);
        m.dragging.disable();
        m.bindTooltip(s.name, { direction: 'top', offset: [0, -(s.type === 'main' ? 52 : 44)], className: 'spot-tooltip', opacity: 0.9 });
        var hasSub = CFG.subSpots && CFG.subSpots[s.id];
        var popup = '<div class="popup-content"><h3>' + s.icon + ' ' + s.name + '</h3><p>' + s.desc + '</p>' +
            '<div class="popup-tags">' + s.tags.map(function(t) { return '<span class="popup-tag">#' + t + '</span>'; }).join('') + '</div>' +
            '<div class="popup-actions"><button onclick="navTo(' + s.lat + ',' + s.lng + ',' + s.id + ')" class="popup-btn popup-btn-primary">  导航到此</button>' +
            (hasSub ? '<button onclick="showAreaGuide(' + s.id + ')" class="popup-btn popup-btn-secondary">  内部导览</button>' : '') +
            '<button onclick="askAbout(\'' + s.name.replace(/'/g, "\\'") + '\')" class="popup-btn popup-btn-secondary">  问问小智</button></div></div>';
        m.bindPopup(popup, { className: 'spot-popup', maxWidth: 320, closeButton: true });
        m.on('click', function() { map.flyTo([s.lat, s.lng], 16, { duration: 1.2 }); });
        _spotMarkers.push(m);
        // 拖拽校准：始终注册，toggleEditMode 控制开关
        (function(marker, spot) {
            marker.on('dragend', function(e) {
                var np = e.target.getLatLng();
                spot.lat = np.lat;
                spot.lng = np.lng;
                _refreshMarkerPopup(marker, spot);
            });
        })(m, s);
    });
}

function _refreshMarkerPopup(m, s) {
    var hasSub = CFG.subSpots && CFG.subSpots[s.id];
    var html = '<div class="popup-content"><h3>' + s.icon + ' ' + s.name + '</h3><p>' + s.desc + '</p>' +
        '<div class="popup-tags">' + s.tags.map(function(t) { return '<span class="popup-tag">#' + t + '</span>'; }).join('') + '</div>' +
        '<div class="popup-actions"><button onclick="navTo(' + s.lat + ',' + s.lng + ',' + s.id + ')" class="popup-btn popup-btn-primary">  导航到此</button>' +
        (hasSub ? '<button onclick="showAreaGuide(' + s.id + ')" class="popup-btn popup-btn-secondary">  内部导览</button>' : '') +
        '<button onclick="askAbout(\'' + s.name.replace(/'/g, "\\'") + '\')" class="popup-btn popup-btn-secondary">  问问小智</button></div></div>';
    m.unbindPopup();
    m.bindPopup(html, { className: 'spot-popup', maxWidth: 320, closeButton: true });
    m.unbindTooltip();
    m.bindTooltip(s.name, { direction: 'top', offset: [0, -(s.type === 'main' ? 52 : 44)], className: 'spot-tooltip', opacity: 0.9 });
}

function toggleMapLayer(mode) {
    if (mode === 'satellite') {
        map.removeLayer(vectorTileLayer);
        satelliteTileLayer.addTo(map);
        satelliteTileLayer._annotationLayer.addTo(map);
        currentMapMode = 'satellite';
    } else {
        if (satelliteTileLayer._map) {
            map.removeLayer(satelliteTileLayer);
            map.removeLayer(satelliteTileLayer._annotationLayer);
        }
        vectorTileLayer.addTo(map);
        currentMapMode = 'vector';
    }
}

function initLocateBtn() {
    var LocateControl = L.Control.extend({
        options: { position: 'bottomright' },
        onAdd: function() {
            var div = L.DomUtil.create('div', 'locate-control');
            div.innerHTML = '<button class="locate-btn" id="locateBtn" title="我的位置"><svg viewBox="0 0 20 20" width="15" height="15" fill="none"><circle cx="10" cy="10" r="8" stroke="currentColor" stroke-width="2"/><circle cx="10" cy="10" r="3" stroke="currentColor" stroke-width="1.5"/><line x1="10" y1="1" x2="10" y2="4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><line x1="10" y1="16" x2="10" y2="19" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><line x1="1" y1="10" x2="4" y2="10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><line x1="16" y1="10" x2="19" y2="10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>';
            L.DomEvent.disableClickPropagation(div);
            L.DomEvent.on(div.querySelector('button'), 'click', toggleGPS);
            return div;
        }
    });
    new LocateControl().addTo(map);
}

var locationWatchId = null;

function toggleGPS() {
    var btn = document.getElementById('locateBtn');
    if (locationWatchId !== null) {
        stopGPS();
        btn.classList.remove('active');
        return;
    }
    if (!navigator.geolocation) {
        alert('浏览器不支持地理定位');
        return;
    }
    btn.classList.add('active');
    btn.classList.add('loading');
    navigator.geolocation.getCurrentPosition(function(pos) {
        updateUserLocation(pos);
        btn.classList.remove('loading');
        map.setView(userLocation, 16, { animate: true });
        locationWatchId = navigator.geolocation.watchPosition(updateUserLocation, function() {}, { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 });
    }, function(err) {
        btn.classList.remove('active');
        btn.classList.remove('loading');
        var msg = err.code === 1 ? '位置权限被拒绝，请在浏览器设置中允许定位' : err.code === 2 ? '无法获取位置信息' : '定位请求超时';
        alert(msg);
    }, { enableHighAccuracy: true, timeout: 15000 });
}

function updateUserLocation(pos) {
    var lat = pos.coords.latitude,
        lng = pos.coords.longitude;
    // GPS (WGS-84) → GCJ-02 转换
    var gcj = wgs84ToGcj02(lng, lat);
    var gcjLat = gcj[1];
    var gcjLng = gcj[0];
    userLocation = [gcjLat, gcjLng];
    if (userMarker) {
        userMarker.setLatLng([gcjLat, gcjLng]);
    } else {
        var icon = L.divIcon({ className: 'gps-marker', html: '<div class="gps-dot"></div><div class="gps-pulse"></div>', iconSize: [28, 28], iconAnchor: [14, 14] });
        userMarker = L.marker([gcjLat, gcjLng], { icon: icon, zIndexOffset: 999 }).addTo(map);
    }
}

function stopGPS() {
    if (locationWatchId !== null) { navigator.geolocation.clearWatch(locationWatchId);
        locationWatchId = null; }
    if (userMarker) { map.removeLayer(userMarker);
        userMarker = null; }
    userLocation = null;
}

function navTo(lat, lng, spotId) {
    clearRouteLayers();
    map.flyTo([lat, lng], 16, { duration: 0.6 });
    setTimeout(function() {
        map.eachLayer(function(layer) {
            if (layer instanceof L.Marker && layer.getLatLng) {
                var ll = layer.getLatLng();
                if (Math.abs(ll.lat - lat) < 0.0001 && Math.abs(ll.lng - lng) < 0.0001) layer.openPopup();
            }
        });
    }, 700);
    drawRoute(lat, lng, spotId);
}

function drawStraightLine(slat, slng, dlat, dlng, spotId) {
    var line = L.polyline([
        [slat, slng],
        [dlat, dlng]
    ], { color: '#ff2d55', weight: 5, opacity: 0.85, dashArray: '10 6', lineCap: 'round' }).addTo(map);
    currentRouteLayers.push(line);
    var startIcon = L.divIcon({ className: 'route-endpoint', html: '<div class="endpoint-marker start">起</div>', iconSize: [28, 28], iconAnchor: [14, 14] });
    var sM = L.marker([slat, slng], { icon: startIcon }).addTo(map);
    currentRouteLayers.push(sM);
    var endIcon = L.divIcon({ className: 'route-endpoint', html: '<div class="endpoint-marker end">终</div>', iconSize: [28, 28], iconAnchor: [14, 14] });
    var eM = L.marker([dlat, dlng], { icon: endIcon }).addTo(map);
    currentRouteLayers.push(eM);
    // 使用预计算路线信息
    var info = spotId && _spotRouteInfo[spotId];
    var dist, dur, tips;
    if (info && info.dist > 0) {
        dist = info.dist; dur = info.dur; tips = info.tips;
    } else {
        dist = getDistance(slat, slng, dlat, dlng);
        dur = dist / 83 * 60;
        tips = ['直线参考距离，沿步道行走更佳'];
    }
    showRoutePanel(fmtDist(dist), fmtDur(dur), tips);
    document.getElementById('navClearBtn').style.display = 'flex';
}

function showAmapRoute(route, origStart, origEnd, spotId) {
    var coords = [];
    route.steps.forEach(function(s) {
        if (s.polyline) {
            s.polyline.split(';').forEach(function(p) {
                var parts = p.split(',');
                if (parts.length >= 2) coords.push([parseFloat(parts[1]), parseFloat(parts[0])]);
            });
        }
    });
    var halo = L.polyline(coords, { color: '#ff2d55', weight: 10, opacity: 0.18, lineCap: 'round', lineJoin: 'round' }).addTo(map);
    currentRouteLayers.push(halo);
    var line = L.polyline(coords, { color: '#ff2d55', weight: 5, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }).addTo(map);
    currentRouteLayers.push(line);
    var startPt = origStart || coords[0];
    var endPt = origEnd || coords[coords.length - 1];
    var startIcon = L.divIcon({ className: 'route-endpoint', html: '<div class="endpoint-marker start">起</div>', iconSize: [28, 28], iconAnchor: [14, 14] });
    var sM = L.marker(startPt, { icon: startIcon, zIndexOffset: 100 }).addTo(map);
    currentRouteLayers.push(sM); _spotMarkers.push(sM);
    var endIcon = L.divIcon({ className: 'route-endpoint', html: '<div class="endpoint-marker end">终</div>', iconSize: [28, 28], iconAnchor: [14, 14] });
    var eM = L.marker(endPt, { icon: endIcon, zIndexOffset: 100 }).addTo(map);
    currentRouteLayers.push(eM); _spotMarkers.push(eM);
    try { map.fitBounds(line.getBounds().pad(0.15), { animate: true, duration: 1 }); } catch (e) {}
    // API 路线步骤（仅用于展示行走指引，距离/时间用本地预计算值）
    var steps = [];
    route.steps.forEach(function(s) {
        var txt = s.instruction || '';
        if (txt.length > 50) txt = txt.substring(0, 47) + '...';
        var d = Number(s.distance) >= 1000 ? (Number(s.distance) / 1000).toFixed(1) + 'km' : Math.round(Number(s.distance)) + 'm';
        steps.push({ text: txt, dist: d });
    });
    // 使用预计算的固定距离和时间
    var info = spotId && _spotRouteInfo[spotId];
    var dist, dur;
    if (info && info.dist > 0) {
        dist = fmtDist(info.dist);
        dur = fmtDur(info.dur);
    } else {
        var fallDist = getDistance(startPt[0], startPt[1], endPt[0], endPt[1]);
        dist = fmtDist(fallDist);
        dur = fmtDur(fallDist / 83 * 60);
    }
    showRoutePanel(dist, dur, steps);
    document.getElementById('navClearBtn').style.display = 'flex';
}

function showRoutePanel(dist, dur, steps) {
    var panel = document.getElementById('routeInfoPanel');
    if (!panel) {
        panel = document.createElement('div');
        panel.id = 'routeInfoPanel';
        panel.className = 'route-info-panel';
        document.getElementById('mapPanel').appendChild(panel);
    }
    var modeLabel = currentTransportMode === 'walking' ? '步行' : currentTransportMode === 'cycling' ? '骑行' : '驾车';
    var stepsHtml = '';
    if (Array.isArray(steps) && steps.length > 0 && typeof steps[0] === 'object') {
        steps.forEach(function(s, i) {
            stepsHtml += '<div class="route-step"><span class="step-num">' + (i + 1) + '</span><span class="step-text">' + s.text + '</span><span class="step-meta">' + s.dist + '</span></div>';
        });
    } else if (Array.isArray(steps)) {
        stepsHtml = '<div class="route-tips">' + steps.join('；') + '</div>';
    }
    panel.innerHTML = '<button class="route-panel-close" onclick="clearNavLine()"><svg viewBox="0 0 16 16" width="12" height="12" fill="none"><path d="M3 3L13 13M13 3L3 13" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg></button>' +
        '<div class="route-summary"><span class="route-mode-badge">' + modeLabel + '导航</span>' +
        '<div class="route-stats"><span class="route-stat">  ' + dist + '</span>' + (dur ? '<span class="route-stat">  约' + dur + '</span>' : '') + '</div></div>' +
        '<div class="route-steps">' + stepsHtml + '</div>';
    panel.style.display = 'block';
    panel.classList.add('visible');
}

function clearRouteLayers() {
    currentRouteLayers.forEach(function(l) {
        map.removeLayer(l);
        // 同步清理 _spotMarkers 中的路线标记
        if (l instanceof L.Marker) {
            var idx = _spotMarkers.indexOf(l);
            if (idx > -1) _spotMarkers.splice(idx, 1);
        }
    });
    currentRouteLayers = [];
}

function clearNavLine() {
    clearRouteLayers();
    var panel = document.getElementById('routeInfoPanel');
    if (panel) { panel.classList.remove('visible');
        panel.style.display = 'none'; }
    document.getElementById('navClearBtn').style.display = 'none';
}

function getDistance(lat1, lng1, lat2, lng2) {
    var R = 6371,
        dLat = (lat2 - lat1) * Math.PI / 180,
        dLng = (lng2 - lng1) * Math.PI / 180;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 1000;
}

function askAbout(name) {
    var input = document.getElementById('chatInput');
    if (input) { input.value = '介绍一下' + name;
        document.getElementById('sendBtn').click(); }
}

function setMapView(mode) {
    var mp = document.getElementById('mapPanel');
    var me = document.getElementById('eastLakeMap');
    me.style.transition = 'all 0.8s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
    if (mode === '3d') {
        mp.classList.add('perspective-3d');
        document.querySelectorAll('.view-btn[data-mode]').forEach(function(b) { b.classList.remove('active'); });
        var btn3d = document.querySelector('.view-btn[data-mode="3d"]');
        if (btn3d) btn3d.classList.add('active');
    } else {
        mp.classList.remove('perspective-3d');
        me.style.transform = '';
        me.style.borderRadius = '';
        me.style.boxShadow = '';
        me.style.filter = '';
        document.querySelectorAll('.view-btn[data-mode]').forEach(function(b) { b.classList.remove('active'); });
        var btn2d = document.querySelector('.view-btn[data-mode="2d"]');
        if (btn2d) btn2d.classList.add('active');
    }
    setTimeout(function() { if (map) map.invalidateSize(); }, 900);
}

window.navTo = navTo;
window.askAbout = askAbout;
window.clearNavLine = clearNavLine;
window.setMapView = setMapView;
window.toggleMapLayer = toggleMapLayer;

var subMarkers = [];
var tourState = null;

function showSubSpots(spotId) {
    clearSubSpots();
    var subs = CFG.subSpots && CFG.subSpots[spotId];
    if (!subs) return;
    subs.forEach(function(sub, i) {
        var num = i + 1;
        var svg = '<svg width="36" height="48" viewBox="0 0 36 48" xmlns="http://www.w3.org/2000/svg">' +
            '<defs><filter id="ss_' + spotId + '_' + i + '"><feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#ff6b6b" flood-opacity="0.4"/></filter></defs>' +
            '<path d="M18 0 C10 8 0 18 0 30 C0 38 8 48 18 48 C28 48 36 38 36 30 C36 18 26 8 18 0Z" fill="#ff6b6b" filter="url(#ss_' + spotId + '_' + i + ')" stroke="white" stroke-width="2"/>' +
            '<circle cx="18" cy="26" r="11" fill="white" opacity="0.95"/>' +
            '<text x="18" y="31" text-anchor="middle" font-size="13" font-weight="700" fill="#ff6b6b" style="font-family:Noto Sans SC,sans-serif">' + num + '</text></svg>';
        var icon = L.divIcon({ className: 'custom-marker', html: svg, iconSize: [36, 48], iconAnchor: [18, 48], popupAnchor: [0, -50] });
        var m = L.marker([sub.lat, sub.lng], { icon: icon, draggable: true }).addTo(map);
        if (!_EDIT_MODE) m.dragging.disable();
        m.bindTooltip(num + '. ' + sub.name, { direction: 'top', offset: [0, -46], className: 'spot-tooltip', opacity: 0.95 });
        // 重建 popup 的辅助
        function _subPopup(s) {
            return '<div class="popup-content"><h3>' + s.icon + ' ' + s.name + '</h3><p>' + s.desc + '</p>' +
                '<div class="popup-actions"><button onclick="navTo(' + s.lat + ',' + s.lng + ',' + s.id + ')" class="popup-btn popup-btn-primary">  导航到此</button>' +
                (tourState && tourState.spotId === spotId ? '<button onclick="tourGoTo(' + i + ')" class="popup-btn popup-btn-secondary">  设为当前站</button>' : '') +
                '</div></div>';
        }
        m.bindPopup(_subPopup(sub), { className: 'spot-popup', maxWidth: 280 });
        // 拖拽校准
        (function(marker, s, idx) {
            marker.on('dragend', function(e) {
                var np = e.target.getLatLng();
                s.lat = np.lat; s.lng = np.lng;
                marker.unbindPopup();
                marker.bindPopup(_subPopup(s), { className: 'spot-popup', maxWidth: 280 });
                marker.unbindTooltip();
                marker.bindTooltip((idx + 1) + '. ' + s.name, { direction: 'top', offset: [0, -46], className: 'spot-tooltip', opacity: 0.95 });
            });
        })(m, sub, i);
        subMarkers.push(m);
        _spotMarkers.push(m);
    });
    if (subs.length > 0) {
        var bounds = subs.map(function(s) { return [s.lat, s.lng]; });
        map.flyToBounds(L.latLngBounds(bounds).pad(0.2), { duration: 1, maxZoom: 16 });
    }
}

function clearSubSpots() {
    subMarkers.forEach(function(m) {
        map.removeLayer(m);
        var idx = _spotMarkers.indexOf(m);
        if (idx > -1) _spotMarkers.splice(idx, 1);
    });
    subMarkers = [];
}
window.showSubSpots = showSubSpots;
window.clearSubSpots = clearSubSpots;

function showAreaGuide(spotId) {
    var subs = CFG.subSpots && CFG.subSpots[spotId];
    if (!subs) return;
    tourState = null;
    showSubSpots(spotId);
    window.currentSubs = subs;
    var panel = document.getElementById('chatPanel');
    panel.classList.remove('collapsed');
    var msgs = document.getElementById('chatMessages');
    var spot = SCENIC_SPOTS.find(function(s) { return s.id === spotId; });

    var distHtml = '';
    for (var i = 0; i < subs.length; i++) {
        var distInfo = '';
        if (i < subs.length - 1) {
            var d = getDistance(subs[i].lat, subs[i].lng, subs[i + 1].lat, subs[i + 1].lng);
            distInfo = '<span class="leg-dist">  步行约' + (d > 1000 ? (d / 1000).toFixed(1) + 'km' : Math.round(d) + 'm') + '</span>';
        }
        distHtml += '<div class="area-spot-item" onclick="navTo(' + subs[i].lat + ',' + subs[i].lng + ')" style="cursor:pointer;">' +
            '<span class="area-spot-num">' + (i + 1) + '</span>' +
            '<div class="area-spot-info"><strong>' + subs[i].icon + ' ' + subs[i].name + '</strong>' +
            '<p>' + subs[i].desc.substring(0, 45) + '...</p></div>' +
            distInfo + '<span class="area-spot-arrow"> </span></div>';
        if (i < subs.length - 1) {
            distHtml += '<div class="leg-connector"><span class="leg-dot"></span></div>';
        }
    }

    var html = '<div class="area-guide">' +
        '<div class="area-guide-header"><span class="area-guide-icon">' + spot.icon + '</span>' +
        '<div><strong class="area-guide-name">' + spot.name + '</strong><span class="area-guide-badge">内部导览</span></div>' +
        '<button class="area-guide-close" onclick="closeAreaGuide()"><svg viewBox="0 0 16 16" width="12" height="12" fill="none"><path d="M3 3L13 13M13 3L3 13" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg></button></div>' +
        '<p class="area-guide-desc">' + spot.desc + '</p>' +
        '<div class="area-guide-stats"><span class="area-stat">  ' + subs.length + '个景点</span>' +
        '<span class="area-stat">  编号地图标注</span></div>' +
        '<div class="area-guide-spots"><strong>游览顺序（编号对应地图标记）</strong>' +
        distHtml + '</div>' +
        '<div class="area-guide-actions">' +
        '<button class="area-btn" onclick="startStepTour(' + spotId + ')">  逐站游览</button>' +
        '<button class="area-btn area-btn-full" onclick="planAreaTour(' + spotId + ')">  全景路线</button>' +
        '<button class="area-btn secondary" onclick="closeAreaGuide()">  返回</button></div></div>';
    msgs.innerHTML = html;
    msgs.scrollTop = 0;
}

function closeAreaGuide() {
    tourState = null;
    routeCache = {};
    clearSubSpots();
    clearNavLine();
    document.getElementById('chatMessages').innerHTML = '';
    map.setView(CFG.center, CFG.zoom, { animate: true, duration: 1 });
}
window.closeAreaGuide = closeAreaGuide;

function fetchWalkingRoute(fromLat, fromLng, toLat, toLng, callback) {
    var distM = getDistance(fromLat, fromLng, toLat, toLng);
    _amapWalk(fromLng, fromLat, toLng, toLat, function(data) {
        if (data && data.status === '1' && data.route && data.route.paths && data.route.paths[0]) {
            var route = data.route.paths[0];
            var coords = [];
            route.steps.forEach(function(s) {
                if (s.polyline) {
                    s.polyline.split(';').forEach(function(p) {
                        var parts = p.split(',');
                        if (parts.length >= 2) coords.push([parseFloat(parts[1]), parseFloat(parts[0])]);
                    });
                }
            });
            callback(coords.length > 1 ? coords : null, route.distance, route.duration);
        } else {
            callback(null, distM, distM / 83 * 60);
        }
    });
}

function navMulti(waypoints) {
    clearRouteLayers();
    if (!waypoints || waypoints.length === 0) return;
    if (waypoints.length === 1) {
        navTo(waypoints[0][0], waypoints[0][1]);
        return;
    }

    waypoints.forEach(function(wp, i) {
        var label = i === 0 ? '起' : i === waypoints.length - 1 ? '终' : String(i);
        var cls = i === 0 ? 'start' : i === waypoints.length - 1 ? 'end' : 'waypoint';
        var endIcon = L.divIcon({ className: 'route-endpoint', html: '<div class="endpoint-marker ' + cls + '">' + label + '</div>', iconSize: [28, 28], iconAnchor: [14, 14] });
        var m = L.marker([wp[0], wp[1]], { icon: endIcon, zIndexOffset: 10, draggable: true }).addTo(map);
        if (!_EDIT_MODE) m.dragging.disable();
        (function(marker, wpIdx) {
            marker.on('dragend', function(e) {
                var np = e.target.getLatLng();
                waypoints[wpIdx] = [np.lat, np.lng];
                // 重绘多段路径
                clearRouteLayers();
                navMulti(waypoints);
            });
        })(m, i);
        currentRouteLayers.push(m);
        _spotMarkers.push(m);
    });

    var colors = ['#ff2d55', '#ff9500', '#ffcc00', '#34c759', '#5ac8fa', '#af52de', '#ff6482', '#30d158'];
    var legsTotal = waypoints.length - 1;
    var legsDone = 0;
    var totalDist = 0;
    var totalDur = 0;
    var hasRealRoute = false;

    function finishRoutePanel() {
        var distKm = fmtDist(totalDist);
        var durStr = fmtDur(totalDur);
        var tip = hasRealRoute ? legsTotal + '段路径已绘制' : '直线参考连线，建议沿步道行走';
        showRoutePanel(distKm, durStr, [tip]);
        document.getElementById('navClearBtn').style.display = 'flex';
        try {
            var allBounds = L.latLngBounds(waypoints);
            map.fitBounds(allBounds.pad(0.15), { animate: true, duration: 0.5 });
        } catch (e) {}
    }

    var safetyTimer = setTimeout(function() {
        if (legsDone < legsTotal) {
            legsDone = legsTotal; // 强制完成，用已累积的 fallback 数据
            finishRoutePanel();
        }
    }, 10000);

    for (var i = 0; i < legsTotal; i++) {
        (function(idx) {
            var from = waypoints[idx];
            var to = waypoints[idx + 1];
            var color = colors[idx % colors.length];
            var fallDist = getDistance(from[0], from[1], to[0], to[1]);
            var fLine = L.polyline([[from[0], from[1]], [to[0], to[1]]], { color: color, weight: 3, opacity: 0.5, dashArray: '8 6', lineCap: 'round' }).addTo(map);
            currentRouteLayers.push(fLine);
            totalDist += fallDist;
            totalDur += fallDist / 83 * 60;

            fetchWalkingRoute(from[0], from[1], to[0], to[1], function(coords, dist, dur) {
                if (coords && coords.length > 1) {
                    hasRealRoute = true;
                    map.removeLayer(fLine);
                    var idxInLayers = currentRouteLayers.indexOf(fLine);
                    if (idxInLayers > -1) currentRouteLayers.splice(idxInLayers, 1);
                    var line = L.polyline(coords, { color: color, weight: 5, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }).addTo(map);
                    currentRouteLayers.push(line);
                    totalDist = totalDist - fallDist + dist;
                    totalDur = totalDur - fallDist / 83 * 60 + dur;
                }
                legsDone++;
                if (legsDone >= legsTotal) {
                    clearTimeout(safetyTimer);
                    finishRoutePanel();
                }
            });
        })(i);
    }
}

function planAreaTour(spotId) {
    var subs = CFG.subSpots && CFG.subSpots[spotId];
    if (!subs || subs.length < 2) {
        if (subs && subs.length === 1) navTo(subs[0].lat, subs[0].lng);
        return;
    }
    var waypoints = subs.map(function(s) { return [s.lat, s.lng]; });
    navMulti(waypoints);
}

function startStepTour(spotId) {
    var subs = CFG.subSpots && CFG.subSpots[spotId];
    if (!subs || subs.length < 2) {
        if (subs && subs.length === 1) navTo(subs[0].lat, subs[0].lng);
        return;
    }
    tourState = { spotId: spotId, subs: subs, currentIndex: 0 };
    routeCache = {};
    for (var i = 0; i < subs.length - 1; i++) {
        (function(idx) {
            var key = spotId + '_' + idx;
            var from = subs[idx];
            var to = subs[idx + 1];
            routeCache[key] = { loading: true, coords: null, dist: getDistance(from.lat, from.lng, to.lat, to.lng), dur: 0 };
            fetchWalkingRoute(from.lat, from.lng, to.lat, to.lng, function(coords, dist, dur) {
                routeCache[key] = { loading: false, coords: coords, dist: dist, dur: dur };
                if (tourState && tourState.spotId === spotId && tourState.currentIndex === idx) {
                    drawTourLeg(idx);
                }
            });
        })(i);
    }
    tourGoTo(0);
}

function tourGoTo(index) {
    if (!tourState || !tourState.subs) return;
    var subs = tourState.subs;
    if (index < 0 || index >= subs.length) return;
    tourState.currentIndex = index;

    clearRouteLayers();
    var sub = subs[index];
    map.flyTo([sub.lat, sub.lng], 17, { duration: 0.5 });

    if (index < subs.length - 1) {
        drawTourLeg(index);
    } else {
        var startIcon = L.divIcon({ className: 'route-endpoint', html: '<div class="endpoint-marker start">' + (index + 1) + '</div>', iconSize: [28, 28], iconAnchor: [14, 14] });
        var sM = L.marker([sub.lat, sub.lng], { icon: startIcon, zIndexOffset: 10 }).addTo(map);
        currentRouteLayers.push(sM);
    }
    updateTourPanel();
}

function drawTourLeg(idx) {
    if (!tourState) return;
    var subs = tourState.subs;
    var from = subs[idx];
    var to = subs[idx + 1];
    var key = tourState.spotId + '_' + idx;
    var cached = routeCache[key];

    if (cached && cached.coords && cached.coords.length > 1) {
        var line = L.polyline(cached.coords, { color: '#ff2d55', weight: 5, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }).addTo(map);
        currentRouteLayers.push(line);
        showRoutePanel(fmtDist(cached.dist), fmtDur(cached.dur), ['前往第' + (idx + 2) + '站：' + to.name]);
    } else {
        drawTourFallbackLine(from.lat, from.lng, to.lat, to.lng, idx);
        var distM = cached ? cached.dist : getDistance(from.lat, from.lng, to.lat, to.lng);
        showRoutePanel(fmtDist(distM), fmtDur(distM / 83 * 60), ['前往第' + (idx + 2) + '站：' + to.name + (cached && cached.loading ? '（精确路径加载中…）' : '')]);
    }
    document.getElementById('navClearBtn').style.display = 'flex';
}

function drawTourFallbackLine(fromLat, fromLng, toLat, toLng, idx) {
    var line = L.polyline([
        [fromLat, fromLng],
        [toLat, toLng]
    ], { color: '#ffa502', weight: 4, opacity: 0.6, dashArray: '10 6' }).addTo(map);
    currentRouteLayers.push(line);
    var endIcon = L.divIcon({ className: 'route-endpoint', html: '<div class="endpoint-marker end">' + (idx + 2) + '</div>', iconSize: [28, 28], iconAnchor: [14, 14] });
    var eM = L.marker([toLat, toLng], { icon: endIcon, zIndexOffset: 10 }).addTo(map);
    currentRouteLayers.push(eM);
}

function updateTourPanel() {
    if (!tourState) return;
    var subs = tourState.subs;
    var idx = tourState.currentIndex;
    var panel = document.getElementById('chatPanel');
    panel.classList.remove('collapsed');
    var msgs = document.getElementById('chatMessages');
    var sub = subs[idx];
    var spot = SCENIC_SPOTS.find(function(s) { return s.id === tourState.spotId; });

    var stepList = '';
    for (var i = 0; i < subs.length; i++) {
        var cls = i === idx ? 'tour-step-current' : i < idx ? 'tour-step-done' : 'tour-step-pending';
        var badge = i === idx ? '  当前位置' : i < idx ? '  已过' : '';
        var distNote = '';
        if (i < subs.length - 1) {
            var d = getDistance(subs[i].lat, subs[i].lng, subs[i + 1].lat, subs[i + 1].lng);
            distNote = '<span class="tour-step-dist">' + (d > 1000 ? (d / 1000).toFixed(1) + 'km' : Math.round(d) + 'm') + '  </span>';
        }
        stepList += '<div class="tour-step-row ' + cls + '" onclick="tourGoTo(' + i + ')">' +
            '<span class="tour-step-num">' + (i + 1) + '</span>' +
            '<span class="tour-step-name">' + subs[i].icon + ' ' + subs[i].name + '</span>' +
            badge + distNote + '</div>';
    }

    var navBtns = '';
    if (idx > 0) {
        navBtns += '<button class="tour-nav-btn" onclick="tourGoTo(' + (idx - 1) + ')">  上一站</button>';
    }
    if (idx < subs.length - 1) {
        navBtns += '<button class="tour-nav-btn primary" onclick="tourGoTo(' + (idx + 1) + ')">  下一站</button>';
    }

    var html = '<div class="area-guide tour-mode">' +
        '<div class="area-guide-header"><span class="area-guide-icon">' + spot.icon + '</span>' +
        '<div><strong class="area-guide-name">' + spot.name + '</strong>' +
        '<span class="area-guide-badge tour-badge">逐站游览</span></div>' +
        '<button class="area-guide-close" onclick="closeAreaGuide()"><svg viewBox="0 0 16 16" width="12" height="12" fill="none"><path d="M3 3L13 13M13 3L3 13" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg></button></div>' +
        '<div class="tour-progress"><span class="tour-progress-text">第 <strong>' + (idx + 1) + '</strong> / ' + subs.length + ' 站</span>' +
        '<div class="tour-progress-bar"><div class="tour-progress-fill" style="width:' + ((idx + 1) / subs.length * 100) + '%"></div></div></div>' +
        '<div class="tour-current"><span class="tour-current-icon">' + sub.icon + '</span>' +
        '<div><strong class="tour-current-name">' + sub.name + '</strong>' +
        '<p class="tour-current-desc">' + sub.desc + '</p></div></div>' +
        '<div class="tour-nav">' + navBtns + '</div>' +
        '<div class="tour-steps"><strong>完整路线（' + subs.length + '站）</strong>' + stepList + '</div>' +
        '<div class="area-guide-actions">' +
        '<button class="area-btn secondary" onclick="closeAreaGuide()">  退出游览</button></div></div>';
    msgs.innerHTML = html;
    msgs.scrollTop = 0;
}

window.planAreaTour = planAreaTour;
window.startStepTour = startStepTour;
window.tourGoTo = tourGoTo;
window.navMulti = navMulti;

var AREA_AVATARS = {
    donghu: '<svg viewBox="0 0 48 48" width="48" height="48" xmlns="http://www.w3.org/2000/svg">' +
        '<defs><radialGradient id="avGrad_dh" cx="40%" cy="30%"><stop offset="0%" stop-color="#4facfe"/><stop offset="100%" stop-color="#0b3d6b"/></radialGradient>' +
        '<filter id="avGlow_dh"><feGaussianBlur stdDeviation="1" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>' +
        '<circle cx="24" cy="24" r="22" fill="url(#avGrad_dh)" stroke="rgba(79,172,254,0.5)" stroke-width="2"/>' +
        '<path d="M4 26 Q10 18 18 26 Q26 34 34 26 Q38 22 44 26" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="2.5" stroke-linecap="round" opacity="0.9"/>' +
        '<path d="M6 34 Q14 28 22 34 Q28 38 36 34 Q40 30 44 33" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="1.8" stroke-linecap="round" opacity="0.7"/>' +
        '<circle cx="17" cy="20" r="2.8" fill="white" opacity="0.95"/>' +
        '<circle cx="31" cy="20" r="2.8" fill="white" opacity="0.95"/>' +
        '<circle cx="17" cy="19.5" r="1" fill="#4facfe" opacity="0.6"/>' +
        '<circle cx="31" cy="19.5" r="1" fill="#4facfe" opacity="0.6"/>' +
        '<path d="M17 30 Q24 37 31 30" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" opacity="0.85"/>' +
        '<path d="M38 12 L42 10 L43 14 Z" fill="rgba(255,255,255,0.25)"/>' +
    '</svg>',

    xihu: '<svg viewBox="0 0 48 48" width="48" height="48" xmlns="http://www.w3.org/2000/svg">' +
        '<defs><radialGradient id="avGrad_xh" cx="40%" cy="30%"><stop offset="0%" stop-color="#0abf9e"/><stop offset="100%" stop-color="#054d40"/></radialGradient>' +
        '<filter id="avGlow_xh"><feGaussianBlur stdDeviation="1" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>' +
        '<circle cx="24" cy="24" r="22" fill="url(#avGrad_xh)" stroke="rgba(10,191,158,0.5)" stroke-width="2"/>' +
        '<circle cx="32" cy="10" r="6" fill="rgba(255,255,255,0.15)" stroke="rgba(255,255,255,0.2)" stroke-width="0.5"/>' +
        '<rect x="13" y="22" width="5" height="14" rx="2.5" fill="rgba(255,255,255,0.7)"/>' +
        '<polygon points="13,22 15.5,16 18,22" fill="rgba(255,255,255,0.7)"/>' +
        '<rect x="22" y="19" width="5" height="17" rx="2.5" fill="rgba(255,255,255,0.85)"/>' +
        '<polygon points="22,19 24.5,12 27,19" fill="rgba(255,255,255,0.85)"/>' +
        '<rect x="31" y="24" width="5" height="12" rx="2.5" fill="rgba(255,255,255,0.6)"/>' +
        '<polygon points="31,24 33.5,18 36,24" fill="rgba(255,255,255,0.6)"/>' +
        '<path d="M8 34 Q16 31 24 34 Q32 37 40 34" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="1.5" stroke-linecap="round"/>' +
        '<path d="M10 37 Q18 35 26 37 Q32 39 38 37" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="1" stroke-linecap="round"/>' +
    '</svg>',

    huanghelou: '<svg viewBox="0 0 48 48" width="48" height="48" xmlns="http://www.w3.org/2000/svg">' +
        '<defs><radialGradient id="avGrad_hhl" cx="40%" cy="30%"><stop offset="0%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#7c2d12"/></radialGradient>' +
        '<filter id="avGlow_hhl"><feGaussianBlur stdDeviation="1" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>' +
        '<circle cx="24" cy="24" r="22" fill="url(#avGrad_hhl)" stroke="rgba(245,158,11,0.5)" stroke-width="2"/>' +
        '<path d="M24 6 L14 18 L18 18 L14 30 L20 30 L18 38 L30 38 L28 30 L34 30 L30 18 L34 18 Z" fill="rgba(255,255,255,0.5)" opacity="0.5"/>' +
        '<rect x="19" y="30" width="10" height="12" rx="1" fill="rgba(255,255,255,0.3)"/>' +
        '<rect x="17" y="34" width="14" height="4" fill="rgba(255,255,255,0.25)"/>' +
        '<path d="M8 32 Q8 24 14 20 Q12 16 10 14 Q16 10 22 8 Q28 10 34 14 Q32 16 30 20 Q36 24 36 32" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="2" stroke-linecap="round"/>' +
        '<circle cx="20" cy="14" r="1.5" fill="white"/>' +
        '<circle cx="28" cy="14" r="1.5" fill="white"/>' +
    '</svg>'
};

var AREA_NAMES = {
    donghu: '东湖小智',
    xihu: '西子小智',
    huanghelou: '黄鹤小智'
};

// ===== 编辑模式 · 坐标导出 =====
function toggleEditMode() {
    _EDIT_MODE = !_EDIT_MODE;
    _spotMarkers.forEach(function(m) {
        if (_EDIT_MODE) m.dragging.enable();
        else m.dragging.disable();
    });
    var panel = document.getElementById('editPanel');
    if (panel) panel.style.display = _EDIT_MODE ? 'block' : 'none';
    console.log('[编辑模式] ' + (_EDIT_MODE ? '开启 — 可拖拽标点' : '关闭'));
}

function exportCoords() {
    var lines = [];
    lines.push('// ===== ' + AREA + ' - center =====');
    lines.push(AREA + ': {');
    lines.push('    center: [' + CFG.center[0].toFixed(6) + ', ' + CFG.center[1].toFixed(6) + '],');
    lines.push('');
    lines.push('    // gcj_spots (校准后):');
    SCENIC_SPOTS.forEach(function(s) {
        lines.push('    { id:' + s.id + ', lat:' + s.lat.toFixed(6) + ', lng:' + s.lng.toFixed(6) + ', name:\'' + s.name + '\' }');
    });
    lines.push('}');
    var out = lines.join('\n');
    var ta = document.getElementById('exportOutput');
    if (ta) { ta.value = out; ta.style.display = 'block'; ta.select(); }
    try { navigator.clipboard.writeText(out); } catch(e) {}
    console.log('===== 坐标已导出 =====\n' + out);
}
window.toggleEditMode = toggleEditMode;
window.exportCoords = exportCoords;

document.addEventListener('DOMContentLoaded', function() {
    initMap();
    setMapView('2d');
    var el = document.querySelector('.brand-name');
    if (el) el.textContent = '山水智游 · ' + CFG.name;

    var avatarEl = document.getElementById('robotAvatar');
    if (avatarEl && AREA_AVATARS[AREA]) {
        avatarEl.innerHTML = AREA_AVATARS[AREA];
    }

    var re = document.getElementById('robotName');
    if (re) re.textContent = (AREA_NAMES[AREA] || CFG.name.substring(0, 4) + '小智') + ' AI';

    var wm = document.getElementById('welcomeMsg');
    if (wm) {
        var emojis = { donghu: '🌊', xihu: '🏞️', huanghelou: '🏯' };
        wm.textContent = '你好！我是' + (AREA_NAMES[AREA] || CFG.name.substring(0, 4) + '小智') + ' ' + (emojis[AREA] || '');
    }

    var layerToggle = document.getElementById('layerToggle');
    if (layerToggle) {
        layerToggle.addEventListener('click', function() {
            var next = currentMapMode === 'vector' ? 'satellite' : 'vector';
            toggleMapLayer(next);
            this.textContent = next === 'satellite' ? '  卫星' : '  地图';
            this.setAttribute('data-layer', next);
        });
    }

    // 编辑模式面板（默认隐藏，Ctrl+Shift+E 开关）
    var panel = document.createElement('div');
    panel.id = 'editPanel';
    panel.style.display = 'none';
    panel.innerHTML = '<div style="position:fixed;top:54px;right:10px;z-index:10000;background:rgba(26,26,46,0.95);border:2px solid #ff6b6b;border-radius:10px;padding:12px;max-width:360px;font-size:12px;color:#eee;box-shadow:0 4px 20px rgba(0,0,0,0.5);">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
        '<strong style="color:#ff6b6b;"> 编辑模式 · ' + CFG.name + '</strong>' +
        '<span style="font-size:10px;color:rgba(200,210,220,0.5);">拖拽标点校准 · Ctrl+Shift+E 开关</span></div>' +
        '<textarea id="exportOutput" readonly style="display:none;width:100%;height:200px;background:rgba(0,0,0,0.4);color:#4facfe;border:1px solid rgba(79,172,254,0.3);border-radius:6px;padding:6px;font-size:10px;font-family:Consolas,monospace;resize:vertical;margin-bottom:6px;"></textarea>' +
        '<div style="display:flex;gap:6px;">' +
        '<button onclick="exportCoords()" style="flex:1;padding:6px 12px;background:linear-gradient(135deg,#ff6b6b,#ee5a24);border:none;color:#fff;border-radius:6px;cursor:pointer;font-size:12px;font-family:inherit;"> 复制坐标</button>' +
        '<button onclick="var t=document.getElementById(\'exportOutput\');if(t)t.style.display=t.style.display===\'none\'?\'block\':\'none\';" style="padding:6px 12px;background:rgba(79,172,254,0.15);border:1px solid rgba(79,172,254,0.3);color:#4facfe;border-radius:6px;cursor:pointer;font-size:12px;font-family:inherit;">展开/收起</button></div>' +
        '<p style="font-size:10px;color:rgba(200,210,220,0.4);margin-top:6px;">拖拽标点到正确位置 → 点"复制坐标" → 粘贴给我更新 data.js</p></div>';
    document.body.appendChild(panel);

    // 快捷键：Ctrl+Shift+E 切换编辑模式
    document.addEventListener('keydown', function(e) {
        if (e.ctrlKey && e.shiftKey && e.key === 'E') {
            e.preventDefault();
            toggleEditMode();
        }
    });
});
