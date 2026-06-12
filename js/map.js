var AREA = (function(){ var m=location.search.match(/area=(\w+)/); return m&&AREA_DATA[m[1]]?m[1]:'donghu'; })();
var CFG = AREA_DATA[AREA];
var SCENIC_SPOTS = CFG.spots;
var RECOMMENDED_ROUTES = CFG.routes;
var KB = CFG.knowledgeBase;
window.knowledgeBase = KB;
window.scenicSpots = SCENIC_SPOTS;
window.recommendedRoutes = RECOMMENDED_ROUTES;
document.title = CFG.name + ' · 智慧导览';

var map, currentTransportMode='walking', currentRouteLayers=[], userLocation=null, userMarker=null;
var AMAP_KEY = '98f5d1a50ab81a49276c43dd9a120f39'.trim();

function initMap() {
    map = L.map('eastLakeMap', {
        center: CFG.center, zoom: CFG.zoom,
        zoomControl: false, attributionControl: false,
        fadeAnimation: true, zoomAnimation: true
    });
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.attribution({ position: 'bottomleft', prefix: '© '+CFG.name+'智慧导览' }).addTo(map);
    L.tileLayer('https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}', {
        subdomains: ['1','2','3','4'], maxZoom: 18
    }).addTo(map);
    addMarkers();
    initLocateBtn();
    setTimeout(function(){ var el=document.getElementById('mapLoading'); if(el)el.classList.add('hidden'); }, 1500);
}

function addMarkers() {
    SCENIC_SPOTS.forEach(function(s) {
        var size = s.type==='main'?42:34;
        var color = s.type==='main'?'#4facfe':s.type==='garden'?'#ff6b9d':s.type==='culture'?'#ffa502':s.type==='entertainment'?'#7bed9f':s.type==='entrance'?'#70a1ff':'#a29bfe';
        var svg = '<svg width="'+size+'" height="'+(size+12)+'" viewBox="0 0 '+size+' '+(size+12)+'" xmlns="http://www.w3.org/2000/svg">'+
        '<defs><filter id="sd_'+s.id+'"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="'+color+'" flood-opacity="0.45"/></filter>'+
        '<linearGradient id="g_'+s.id+'"><stop offset="0%" stop-color="'+color+'"/><stop offset="100%" stop-color="'+color+'" stop-opacity="0.85"/></linearGradient></defs>'+
        '<path d="M'+(size/2)+' 0 C'+(size/2-9)+' '+(size/2-10)+' 0 '+(size/2)+' '+(size/2)+' '+(size+10)+' C'+size+' '+(size/2)+' '+(size/2+9)+' '+(size/2-10)+' '+(size/2)+' 0Z" fill="url(#g_'+s.id+')" filter="url(#sd_'+s.id+')" stroke="white" stroke-width="2"/>'+
        '<circle cx="'+(size/2)+'" cy="'+(size/2-3)+'" r="'+(size/4-1)+'" fill="white" opacity="0.95"/>'+
        '<text x="'+(size/2)+'" y="'+(size/2+2)+'" text-anchor="middle" font-size="'+(size/3)+'" style="font-family:Segoe UI Emoji,sans-serif">'+s.icon+'</text></svg>';
        var icon = L.divIcon({ className:'custom-marker', html:svg, iconSize:[size,size+12], iconAnchor:[size/2,size+12], popupAnchor:[0,-(size+14)] });
        var m = L.marker([s.lat, s.lng], { icon:icon }).addTo(map);
        m.bindTooltip(s.name, { direction:'top', offset:[0, -(s.type==='main'?52:44)], className:'spot-tooltip', opacity:0.9 });
        var hasSub = CFG.subSpots && CFG.subSpots[s.id];
        var popup = '<div class="popup-content"><h3>'+s.icon+' '+s.name+'</h3><p>'+s.desc+'</p>'+
        '<div class="popup-tags">'+s.tags.map(function(t){return '<span class="popup-tag">#'+t+'</span>';}).join('')+'</div>'+
        '<div class="popup-actions"><button onclick="navTo('+s.lat+','+s.lng+')" class="popup-btn popup-btn-primary"> 导航到此</button>'+
        (hasSub ? '<button onclick="showAreaGuide('+s.id+')" class="popup-btn popup-btn-secondary">📍 景区导览</button>' : '')+
        '<button onclick="askAbout(\''+s.name.replace(/'/g,"\\'")+'\')" class="popup-btn popup-btn-secondary"> 问问小智</button></div></div>';
        m.bindPopup(popup, { className:'spot-popup', maxWidth:320, closeButton:true });
        m.on('click', function(){ map.flyTo([s.lat, s.lng], 16, { duration:1.2 }); });
    });
}

function initLocateBtn() {
    var LocateControl = L.Control.extend({
        options: { position:'bottomright' },
        onAdd: function(){
            var div = L.DomUtil.create('div','locate-control');
            div.innerHTML = '<button class="locate-btn" id="locateBtn">📍</button>';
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
    if (locationWatchId !== null) { stopGPS(); btn.classList.remove('active'); return; }
    if (!navigator.geolocation) { alert('浏览器不支持地理定位'); return; }
    btn.classList.add('active'); btn.textContent = '⏳';
    navigator.geolocation.getCurrentPosition(function(pos){
        updateUserLocation(pos); btn.textContent = '📍';
        map.setView([pos.coords.latitude, pos.coords.longitude], 16, { animate:true });
        locationWatchId = navigator.geolocation.watchPosition(updateUserLocation, function(){}, { enableHighAccuracy:true, timeout:15000, maximumAge:5000 });
    }, function(){ btn.classList.remove('active'); btn.textContent = '📍'; alert('无法获取位置'); }, { enableHighAccuracy:true, timeout:15000 });
}
function updateUserLocation(pos) {
    var lat=pos.coords.latitude, lng=pos.coords.longitude;
    userLocation=[lat,lng];
    if (userMarker) { userMarker.setLatLng([lat,lng]); }
    else {
        var icon = L.divIcon({ className:'gps-marker', html:'<div class="gps-dot"></div><div class="gps-pulse"></div>', iconSize:[28,28], iconAnchor:[14,14] });
        userMarker = L.marker([lat,lng], { icon:icon, zIndexOffset:999 }).addTo(map);
    }
}
function stopGPS() {
    if (locationWatchId!==null){ navigator.geolocation.clearWatch(locationWatchId); locationWatchId=null; }
    if (userMarker){ map.removeLayer(userMarker); userMarker=null; }
    userLocation=null;
}

function navTo(lat, lng) {
    map.flyTo([lat, lng], 16, { duration:1.5 });
    setTimeout(function(){
        map.eachLayer(function(layer){
            if (layer instanceof L.Marker && layer.getLatLng) {
                var ll=layer.getLatLng();
                if (Math.abs(ll.lat-lat)<0.0001 && Math.abs(ll.lng-lng)<0.0001) layer.openPopup();
            }
        });
    }, 1600);
    drawRoute(lat, lng);
}

function drawRoute(destLat, destLng) {
    clearRouteLayers();
    var slat, slng;
    if (userLocation) { slat=userLocation[0]; slng=userLocation[1]; }
    else { var c=map.getCenter(); slat=c.lat; slng=c.lng; }
    if (AMAP_KEY) {
        var url = 'https://restapi.amap.com/v3/direction/walking?origin='+slng.toFixed(6)+','+slat.toFixed(6)+'&destination='+destLng.toFixed(6)+','+destLat.toFixed(6)+'&key='+AMAP_KEY;
        fetch(url).then(function(r){return r.json();}).then(function(d){
            if (d.status==='1' && d.route && d.route.paths && d.route.paths[0]) {
                showAmapRoute(d.route.paths[0]);
            } else { drawStraightLine(slat,slng,destLat,destLng); }
        }).catch(function(){ drawStraightLine(slat,slng,destLat,destLng); });
    } else { drawStraightLine(slat,slng,destLat,destLng); }
}

function drawStraightLine(slat,slng,dlat,dlng) {
    var line = L.polyline([[slat,slng],[dlat,dlng]], { color:'#ffa502', weight:4, opacity:0.6, dashArray:'10 6' }).addTo(map);
    currentRouteLayers.push(line);
    var endIcon = L.divIcon({ className:'route-endpoint', html:'<div class="endpoint-marker end">终</div>', iconSize:[30,30], iconAnchor:[15,15] });
    var endM = L.marker([dlat, dlng], { icon:endIcon }).addTo(map);
    currentRouteLayers.push(endM);
    var dist = getDistance(slat,slng,dlat,dlng);
    showRoutePanel(dist/1000, Math.round(dist/83), ['直线参考距离，景区内请沿步道行走']);
    document.getElementById('navClearBtn').style.display = 'flex';
}

function showAmapRoute(route) {
    var coords = [];
    route.steps.forEach(function(s){
        if (s.polyline) {
            s.polyline.split(';').forEach(function(p){
                var parts = p.split(',');
                if (parts.length>=2) coords.push([parseFloat(parts[1]), parseFloat(parts[0])]);
            });
        }
    });
    var line = L.polyline(coords, { color:'#4facfe', weight:5, opacity:0.8, lineCap:'round', lineJoin:'round' }).addTo(map);
    currentRouteLayers.push(line);
    var last = coords[coords.length-1];
    var endIcon = L.divIcon({ className:'route-endpoint', html:'<div class="endpoint-marker end">终</div>', iconSize:[30,30], iconAnchor:[15,15] });
    var endM = L.marker(last, { icon:endIcon }).addTo(map);
    currentRouteLayers.push(endM);
    try { map.fitBounds(line.getBounds().pad(0.15), { animate:true, duration:1 }); } catch(e){}
    var steps = [];
    route.steps.forEach(function(s){
        var txt = s.instruction || '';
        if (txt.length>50) txt = txt.substring(0,47)+'...';
        var d = s.distance>=1000?(s.distance/1000).toFixed(1)+'km':Math.round(s.distance)+'m';
        steps.push({ text:txt, dist:d });
    });
    var distKm = (route.distance/1000).toFixed(1);
    var durMin = Math.round(route.duration/60);
    var durStr = durMin<60?durMin+'分钟':Math.floor(durMin/60)+'h'+(durMin%60)+'min';
    showRoutePanel(distKm, durStr, steps);
    document.getElementById('navClearBtn').style.display = 'flex';
}

function showRoutePanel(dist, dur, steps) {
    var panel = document.getElementById('routeInfoPanel');
    if (!panel) {
        panel = document.createElement('div'); panel.id='routeInfoPanel'; panel.className='route-info-panel';
        document.getElementById('mapPanel').appendChild(panel);
    }
    var modeLabel = currentTransportMode==='walking'?'步行':currentTransportMode==='cycling'?'骑行':'驾车';
    var stepsHtml = '';
    if (Array.isArray(steps) && steps.length>0 && typeof steps[0] === 'object') {
        steps.forEach(function(s,i){
            stepsHtml += '<div class="route-step"><span class="step-num">'+(i+1)+'</span><span class="step-text">'+s.text+'</span><span class="step-meta">'+s.dist+'</span></div>';
        });
    } else if (Array.isArray(steps)) {
        stepsHtml = '<div class="route-error">'+steps.join('；')+'</div>';
    }
    panel.innerHTML = '<button class="route-panel-close" onclick="clearNavLine()">✕</button>'+
    '<div class="route-summary"><span class="route-mode-badge">'+modeLabel+'导航</span>'+
    '<div class="route-stats"><span class="route-stat">'+dist+' km</span><span class="route-stat">约'+dur+'</span></div></div>'+
    '<div class="route-steps">'+stepsHtml+'</div>';
    panel.style.display='block'; panel.classList.add('visible');
}

function clearRouteLayers() {
    currentRouteLayers.forEach(function(l){ map.removeLayer(l); });
    currentRouteLayers = [];
}
function clearNavLine() {
    clearRouteLayers();
    var panel = document.getElementById('routeInfoPanel');
    if (panel) { panel.classList.remove('visible'); panel.style.display='none'; }
    document.getElementById('navClearBtn').style.display = 'none';
}

function getDistance(lat1,lng1,lat2,lng2) {
    var R=6371, dLat=(lat2-lat1)*Math.PI/180, dLng=(lng2-lng1)*Math.PI/180;
    var a=Math.sin(dLat/2)*Math.sin(dLat/2)+Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)*Math.sin(dLng/2);
    return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a))*1000;
}

function askAbout(name) {
    var input = document.getElementById('chatInput');
    if (input) { input.value = '介绍一下'+name; document.getElementById('sendBtn').click(); }
}

function setMapView(mode) {
    var mp = document.getElementById('mapPanel');
    var me = document.getElementById('eastLakeMap');
    me.style.transition = 'all 0.8s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
    if (mode === '3d') {
        mp.classList.add('perspective-3d');
    } else {
        mp.classList.remove('perspective-3d');
        me.style.transform = '';
        me.style.borderRadius = '';
        me.style.boxShadow = '';
        me.style.filter = '';
    }
    setTimeout(function() { if (map) map.invalidateSize(); }, 900);
}

window.navTo = navTo;
window.askAbout = askAbout;
window.clearNavLine = clearNavLine;
window.setMapView = setMapView;

var subMarkers = [];
function showSubSpots(spotId) {
    clearSubSpots();
    var subs = CFG.subSpots && CFG.subSpots[spotId];
    if (!subs) return;
    subs.forEach(function(sub) {
        var svg = '<svg width="36" height="46" viewBox="0 0 36 46" xmlns="http://www.w3.org/2000/svg">'+
        '<defs><filter id="ss_'+sub.name+'"><feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#ff6b6b" flood-opacity="0.4"/></filter></defs>'+
        '<path d="M18 0 C10 8 0 18 0 30 C0 38 8 46 18 46 C28 46 36 38 36 30 C36 18 26 8 18 0Z" fill="#ff6b6b" filter="url(#ss_'+sub.name+')" stroke="white" stroke-width="2"/>'+
        '<circle cx="18" cy="26" r="10" fill="white" opacity="0.95"/>'+
        '<text x="18" y="30" text-anchor="middle" font-size="12" style="font-family:Segoe UI Emoji,sans-serif">'+sub.icon+'</text></svg>';
        var icon = L.divIcon({ className:'custom-marker', html:svg, iconSize:[36,46], iconAnchor:[18,46], popupAnchor:[0,-48] });
        var m = L.marker([sub.lat, sub.lng], { icon:icon }).addTo(map);
        m.bindTooltip(sub.name, { direction:'top', offset:[0,-44], className:'spot-tooltip', opacity:0.95 });
        m.bindPopup('<div class="popup-content"><h3>'+sub.icon+' '+sub.name+'</h3><p>'+sub.desc+'</p>'+
        '<div class="popup-actions"><button onclick="navTo('+sub.lat+','+sub.lng+')" class="popup-btn popup-btn-primary"> 步行到此</button></div></div>', { className:'spot-popup', maxWidth:280 });
        subMarkers.push(m);
    });
    if (subs.length>0) {
        var bounds = subs.map(function(s){ return [s.lat, s.lng]; });
        map.flyToBounds(L.latLngBounds(bounds).pad(0.2), { duration:1, maxZoom:16 });
    }
}
function clearSubSpots() {
    subMarkers.forEach(function(m){ map.removeLayer(m); });
    subMarkers = [];
}
window.showSubSpots = showSubSpots;
window.clearSubSpots = clearSubSpots;

function showAreaGuide(spotId) {
    var subs = CFG.subSpots && CFG.subSpots[spotId];
    if (!subs) return;
    showSubSpots(spotId);
    var panel = document.getElementById('chatPanel');
    panel.classList.remove('collapsed');
    var msgs = document.getElementById('chatMessages');
    var spot = SCENIC_SPOTS.find(function(s){ return s.id===spotId; });
    var html = '<div class="area-guide"><div class="area-guide-header"><span class="area-guide-icon">'+spot.icon+'</span>'+
    '<div><strong class="area-guide-name">'+spot.name+'</strong><span class="area-guide-badge">内部导览</span></div>'+
    '<button class="area-guide-close" onclick="closeAreaGuide()">✕</button></div>'+
    '<p class="area-guide-desc">'+spot.desc+'</p>'+
    '<div class="area-guide-spots"><strong>景点分布（'+subs.length+'处）</strong>';
    subs.forEach(function(sub,i){
        html += '<div class="area-spot-item" onclick="navTo('+sub.lat+','+sub.lng+')" style="cursor:pointer;">'+
        '<span class="area-spot-num">'+(i+1)+'</span><div class="area-spot-info"><strong>'+sub.icon+' '+sub.name+'</strong>'+
        '<p>'+sub.desc.substring(0,45)+'...</p></div><span class="area-spot-arrow">→</span></div>';
    });
    html += '</div><div class="area-guide-actions">'+
    '<button class="area-btn" onclick="planAreaTour('+spotId+')"> 一键游览路线</button>'+
    '<button class="area-btn secondary" onclick="closeAreaGuide()"> 返回全景地图</button></div></div>';
    msgs.innerHTML = html;
    msgs.scrollTop = 0;
}
function closeAreaGuide() {
    clearSubSpots();
    document.getElementById('chatMessages').innerHTML = '';
    map.setView(CFG.center, CFG.zoom, { animate:true, duration:1 });
}
function planAreaTour(spotId) {
    var subs = CFG.subSpots && CFG.subSpots[spotId];
    if (!subs || subs.length<2) return;
    for (var i=0; i<subs.length-1; i++) {
        navTo(subs[i+1].lat, subs[i+1].lng);
    }
    navTo(subs[0].lat, subs[0].lng);
}
window.planAreaTour = planAreaTour;
window.closeAreaGuide = closeAreaGuide;

document.addEventListener('DOMContentLoaded', function() {
    initMap();
    setMapView('2d');
    var el = document.querySelector('.brand-name');
    if (el) el.textContent = CFG.name + '智慧导览';
    var re = document.getElementById('robotName');
    if (re) re.textContent = CFG.name.substring(0,4) + '小智 AI';
});
