var currentArea = (function() {
    var m = location.search.match(/area=(\w+)/);
    return (m && window.areaData && window.areaData[m[1]]) ? m[1] : 'donghu';
})();
var areaConfig = (window.areaData || {})[currentArea] || {};
document.title = (areaConfig.name || '景区') + ' · 智慧导览';
document.addEventListener('DOMContentLoaded', function() {
    var el = document.querySelector('.brand-name');
    if (el && areaConfig.name) el.textContent = areaConfig.name + '智慧导览';
    var robotEl = document.getElementById('robotName');
    if (robotEl && areaConfig.name) robotEl.textContent = areaConfig.name.substring(0,4) + '小智 AI';
});

function wgs84ToGcj02(lng, lat) {
    var a = 6378245.0;
    var ee = 0.00669342162296594323;
    var dLat = transformLat(lng - 105.0, lat - 35.0);
    var dLng = transformLng(lng - 105.0, lat - 35.0);
    var radLat = lat / 180.0 * Math.PI;
    var magic = Math.sin(radLat);
    magic = 1 - ee * magic * magic;
    var sqrtMagic = Math.sqrt(magic);
    dLat = (dLat * 180.0) / ((a * (1 - ee)) / (magic * sqrtMagic) * Math.PI);
    dLng = (dLng * 180.0) / (a / sqrtMagic * Math.cos(radLat) * Math.PI);
    return [lng + dLng, lat + dLat];
}

function transformLat(x, y) {
    var ret = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
    ret += (20.0 * Math.sin(6.0 * x * Math.PI) + 20.0 * Math.sin(2.0 * x * Math.PI)) * 2.0 / 3.0;
    ret += (20.0 * Math.sin(y * Math.PI) + 40.0 * Math.sin(y / 3.0 * Math.PI)) * 2.0 / 3.0;
    ret += (160.0 * Math.sin(y / 12.0 * Math.PI) + 320.0 * Math.sin(y * Math.PI / 30.0)) * 2.0 / 3.0;
    return ret;
}

function transformLng(x, y) {
    var ret = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
    ret += (20.0 * Math.sin(6.0 * x * Math.PI) + 20.0 * Math.sin(2.0 * x * Math.PI)) * 2.0 / 3.0;
    ret += (20.0 * Math.sin(x * Math.PI) + 40.0 * Math.sin(x / 3.0 * Math.PI)) * 2.0 / 3.0;
    ret += (150.0 * Math.sin(x / 12.0 * Math.PI) + 300.0 * Math.sin(x / 30.0 * Math.PI)) * 2.0 / 3.0;
    return ret;
}

function gcj(wgsLng, wgsLat) {
    var r = wgs84ToGcj02(wgsLng, wgsLat);
    return [r[1], r[0]];
}

function gcjToWgs84(gcjLng, gcjLat) {
    var a = 6378245.0;
    var ee = 0.00669342162296594323;
    var wgsLng = gcjLng, wgsLat = gcjLat;
    for (var i = 0; i < 3; i++) {
        var dLat = transformLat(wgsLng - 105.0, wgsLat - 35.0);
        var dLng = transformLng(wgsLng - 105.0, wgsLat - 35.0);
        var radLat = wgsLat / 180.0 * Math.PI;
        var magic = Math.sin(radLat);
        magic = 1 - ee * magic * magic;
        var sqrtMagic = Math.sqrt(magic);
        dLat = (dLat * 180.0) / ((a * (1 - ee)) / (magic * sqrtMagic) * Math.PI);
        dLng = (dLng * 180.0) / (a / sqrtMagic * Math.cos(radLat) * Math.PI);
        wgsLng = gcjLng - dLng;
        wgsLat = gcjLat - dLat;
    }
    return [wgsLng, wgsLat];
}

const AMAP_KEY = '98f5d1a50ab81a49276c43dd9a120f39'.trim();

var eastLakeCenter = areaConfig.center ? gcj(areaConfig.center[1], areaConfig.center[0]) : [30.556, 114.395];
var scenicSpots = areaConfig.scenicSpots || [];
var recommendedRoutes = areaConfig.recommendedRoutes || [];
var subSpotsData = areaConfig.subSpotsData || {};

var mainSpotGcj = {};
scenicSpots.forEach(function(s) {
    s.lat = s.wgsLat;
    s.lng = s.wgsLng;
    mainSpotGcj[s.id] = { lat: s.wgsLat, lng: s.wgsLng };
});

if (AMAP_KEY) {
    var mapInitCalled = false;
    var geoTimeout = setTimeout(function() {
        if (!mapInitCalled) { mapInitCalled = true; fixSubSpotCoords(); if (typeof initMap === 'function') initMap(); setMapView('2d'); console.log('[geocode] timeout, init with fallback coords'); }
    }, 10000);
    var pendingGeocode = scenicSpots.length;
    scenicSpots.forEach(function(s) {
        var url = 'https://restapi.amap.com/v3/geocode/geo?address=' + encodeURIComponent(s.name) + '&city=武汉&key=' + AMAP_KEY;
        var xhr = new XMLHttpRequest();
        xhr.open('GET', url, true);
        xhr.timeout = 8000;
        xhr.onload = function() {
            if (xhr.status === 200) {
                try {
                    var data = JSON.parse(xhr.responseText);
                    if (data.status === '1' && data.geocodes && data.geocodes.length > 0) {
                        var loc = data.geocodes[0].location.split(',');
                        s.lat = parseFloat(loc[1]);
                        s.lng = parseFloat(loc[0]);
                        mainSpotGcj[s.id] = { lat: s.lat, lng: s.lng };
                        console.log('[geocode] ' + s.name + ' -> ' + s.lat.toFixed(5) + ',' + s.lng.toFixed(5));
                    }
                } catch(e) { console.log('[geocode] parse error for', s.name, e); }
            }
            pendingGeocode--;
            if (pendingGeocode === 0 && !mapInitCalled) {
                mapInitCalled = true;
                clearTimeout(geoTimeout);
                fixSubSpotCoords();
                if (subSpotsData[2]) console.log('[subSpots] geocoded, spots:', JSON.stringify(subSpotsData[2].spots.map(function(s){return s.name;})));
                if (typeof initMap === 'function') initMap();
                setMapView('2d');
            }
        };
        xhr.onerror = function() { console.log('[geocode] error for', s.name); pendingGeocode--; if (pendingGeocode === 0 && !mapInitCalled) { mapInitCalled = true; clearTimeout(geoTimeout); fixSubSpotCoords(); if (typeof initMap === 'function') initMap(); setMapView('2d'); } };
        xhr.ontimeout = function() { console.log('[geocode] timeout for', s.name); pendingGeocode--; if (pendingGeocode === 0 && !mapInitCalled) { mapInitCalled = true; clearTimeout(geoTimeout); fixSubSpotCoords(); if (typeof initMap === 'function') initMap(); setMapView('2d'); } };
        xhr.send();
    });
}

const lakeWgsCoords = [
    [30.585,114.370],[30.583,114.385],[30.582,114.400],[30.580,114.420],[30.575,114.430],
    [30.565,114.432],[30.555,114.430],[30.540,114.425],[30.535,114.418],[30.532,114.408],
    [30.535,114.395],[30.538,114.385],[30.542,114.370],[30.548,114.360],[30.555,114.358],
    [30.562,114.360],[30.570,114.358],[30.578,114.362],[30.585,114.370]
];
const lakeCoords = lakeWgsCoords.map(function(p) { return gcj(p[1], p[0]); });

const maxBoundsSW = gcj(114.32, 30.49);
const maxBoundsNE = gcj(114.46, 30.63);

const AMAP_URLS = {
    walking: 'https://restapi.amap.com/v3/direction/walking',
    cycling: 'https://restapi.amap.com/v4/direction/bicycling',
    driving: 'https://restapi.amap.com/v3/direction/driving'
};

function amapPhotoUrl(wgsLng, wgsLat) {
    if (!AMAP_KEY) return '';
    var gc = gcj(wgsLng, wgsLat);
    return 'https://restapi.amap.com/v3/staticmap?location=' + gc[1].toFixed(6) + ',' + gc[0].toFixed(6) + '&zoom=15&size=360*200&markers=mid,,A:' + gc[1].toFixed(6) + ',' + gc[0].toFixed(6) + '&scale=2&key=' + AMAP_KEY;
}

window.subSpotsData = subSpotsData;

function fixSubSpotCoords() {
    var areaOffsets = {
        1: { baseId: 1, spots: { s1:[0.000,-0.002], s2:[-0.001,-0.001], s3:[0.001,0.001], s4:[-0.002,0.002], s5:[-0.001,-0.003] } },
        2: { baseId: 2, spots: { s6:[0.001,0.001], s7:[-0.001,0.000], s8:[-0.002,0.001], s9:[0.002,0.000], s10:[0.000,0.002], s11:[0.003,-0.001] } },
        3: { baseId: 3, spots: { s12:[0.001,0.001], s13:[-0.001,0.000], s14:[0.000,0.002], s15:[0.002,-0.001] } },
        4: { baseId: 4, spots: { s16:[0.001,0.001], s17:[0.003,-0.001], s18:[0.001,0.000] } },
        5: { baseId: 5, spots: { s19:[0.000,0.000], s20:[0.001,-0.001], s21:[0.002,-0.002] } },
        6: { baseId: 6, spots: { s36:[-0.002,0.004], s37:[0.001,0.001], s38:[0.003,-0.002], s39:[0.006,0.003] } },
        7: { baseId: 7, spots: { s22:[0.000,0.000], s23:[0.000,0.001], s24:[0.001,0.000], s25:[-0.001,0.000] } },
        8: { baseId: 8, spots: { s26:[0.000,0.001], s27:[0.001,0.000], s28:[0.000,-0.001], s29:[0.002,0.000] } },
        9: { baseId: 9, spots: { s30:[0.000,0.001], s31:[-0.001,0.000], s32:[0.001,0.000] } },
        13: { baseId: 13, spots: { s33:[0.000,0.000], s34:[-0.001,0.001], s35:[0.001,0.001] } }
    };

    Object.keys(subSpotsData).forEach(function(areaId) {
        var cfg = areaOffsets[areaId];
        if (!cfg) return;
        var base = mainSpotGcj[cfg.baseId];
        if (!base) return;
        var area = subSpotsData[areaId];
        area.spots.forEach(function(sub) {
            var off = cfg.spots[sub.id];
            if (off) {
                sub.lat = base.lat + off[0];
                sub.lng = base.lng + off[1];
            }
        });
    });
}

var currentSubMarkers = [];
var currentSubAreaId = null;

function showSubSpotMarkers(areaId) {
    clearSubSpotMarkers();
    var data = subSpotsData[areaId];
    if (!data) return;
    currentSubAreaId = areaId;

    var bounds = [];
    data.spots.forEach(function(sub) {
        var lat = sub.lat;
        var lng = sub.lng;
        var color = '#ff6b6b';
        var svgIcon =
        '<svg width="36" height="46" viewBox="0 0 36 46" xmlns="http://www.w3.org/2000/svg">' +
        '<defs><filter id="ssd_' + sub.id + '"><feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="' + color + '" flood-opacity="0.4"/></filter></defs>' +
        '<path d="M18 0 C10 8 0 18 0 30 C0 38 8 46 18 46 C28 46 36 38 36 30 C36 18 26 8 18 0Z" fill="' + color + '" filter="url(#ssd_' + sub.id + ')" stroke="white" stroke-width="2"/>' +
        '<circle cx="18" cy="26" r="10" fill="white" opacity="0.95"/>' +
        '<text x="18" y="30" text-anchor="middle" font-size="12" style="font-family:Segoe UI Emoji,Apple Color Emoji,sans-serif">' + sub.icon + '</text></svg>';

        var icon = L.divIcon({ className: 'custom-marker', html: svgIcon, iconSize: [36, 46], iconAnchor: [18, 46], popupAnchor: [0, -48] });
        var marker = L.marker([lat, lng], { icon: icon }).addTo(map);
        marker.bindTooltip(sub.name, { direction: 'top', offset: [0, -44], className: 'spot-tooltip', opacity: 0.95 });

        var popupHtml =
        '<div class="popup-content"><h3>' + sub.icon + ' ' + sub.name + '</h3>' +
        '<p>' + sub.desc + '</p>' +
        '<div class="popup-tags">' + sub.tags.map(function(t){ return '<span class="popup-tag">#'+t+'</span>'; }).join('') + '</div>' +
        '<div class="popup-actions">' +
        '<button onclick="window._navToSub(' + lat + ',' + lng + ')" class="popup-btn popup-btn-primary"> 步行到此</button>' +
        '</div></div>';
        marker.bindPopup(popupHtml, { className: 'spot-popup', maxWidth: 280, closeButton: true });
        marker.on('click', function() { map.flyTo([lat, lng], 17, { duration: 0.8 }); });
        currentSubMarkers.push(marker);
        bounds.push([lat, lng]);
    });

    if (bounds.length > 0) {
        var b = L.latLngBounds(bounds);
        map.flyToBounds(b.pad(0.2), { duration: 1, maxZoom: 16 });
    }
}

function clearSubSpotMarkers() {
    currentSubMarkers.forEach(function(m) { map.removeLayer(m); });
    currentSubMarkers = [];
    currentSubAreaId = null;
}

window._navToSub = function(lat, lng) {
    if (typeof navigateToSpot === 'function') navigateToSpot(lat, lng);
};

window._showAreaDetail = function(areaId) {
    showSubSpotMarkers(areaId);
    if (typeof showAreaGuide === 'function') showAreaGuide(areaId);
};

window.showSubSpotMarkers = showSubSpotMarkers;
window.clearSubSpotMarkers = clearSubSpotMarkers;

window.planAreaSubRoute = function(areaId) {
    var data = subSpotsData[areaId];
    if (!data || !data.spots || data.spots.length < 2) return;

    var gcjWaypoints = [];
    data.spots.forEach(function(sub) {
        gcjWaypoints.push([sub.lng, sub.lat]);
    });

    currentRouteWaypoints = gcjWaypoints;

    if (AMAP_KEY) {
        console.log('[AreaRoute] planning route through', gcjWaypoints.length, 'sub-spots');
        doFetchAmapRouteMulti(gcjWaypoints, 'walking', function(err, route) {
            if (err) {
                console.log('[AreaRoute] Amap failed:', err);
                drawFallbackLine(gcjWaypoints[0][1], gcjWaypoints[0][0], gcjWaypoints[gcjWaypoints.length - 1][1], gcjWaypoints[gcjWaypoints.length - 1][0]);
                return;
            }
            console.log('[AreaRoute] route received, distance:', route.distance, 'coords:', route.geometry.coordinates.length);
            displayRouteOnMap(route);
            showRouteInstructions(route);
        });
    } else {
        var wgsWaypoints = gcjWaypoints.map(function(wp) { return gcjToWgs84(wp[0], wp[1]); });
        doFetchOSRMRouteMulti(wgsWaypoints, 'walking', function(err, route) {
            if (err) {
                drawFallbackLine(gcjWaypoints[0][1], gcjWaypoints[0][0], gcjWaypoints[gcjWaypoints.length - 1][1], gcjWaypoints[gcjWaypoints.length - 1][0]);
                return;
            }
            displayRouteOnMap(route);
            showRouteInstructions(route);
        });
    }
};

var map;
var currentView = '2d';
var userLocationMarker = null;
var userAccuracyCircle = null;
var userLocation = null;
var locationWatchId = null;
var navLine = null;
var navEndMarker = null;
var currentDestination = null;
var currentRouteLayers = [];
var currentTransportMode = 'walking';
var currentRouteData = null;

function initMap() {
    var mapOpts = {
        center: eastLakeCenter,
        zoom: areaConfig.zoom || 13,
        zoomControl: false,
        attributionControl: false,
        fadeAnimation: true,
        zoomAnimation: true
    };
    if (currentArea === 'donghu') {
        mapOpts.maxBounds = [maxBoundsSW, maxBoundsNE];
        mapOpts.maxBoundsViscosity = 0.5;
    }
    map = L.map('eastLakeMap', mapOpts);

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.attribution({ position: 'bottomleft', prefix: '© ' + (areaConfig.name || '景区') + '智慧导览' }).addTo(map);

    L.tileLayer('https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}', {
        subdomains: ['1', '2', '3', '4'],
        maxZoom: 18,
        className: 'amap-tile'
    }).addTo(map);

    addScenicMarkers();
    addLakePolygon();
    initLocateButton();

    setTimeout(function() {
        var el = document.getElementById('mapLoading');
        if (el) el.classList.add('hidden');
    }, 2000);
}

function addLakePolygon() {
    var poly = L.polygon(lakeCoords, {
        color: 'rgba(79,172,254,0.35)',
        fillColor: 'rgba(79,172,254,0.06)',
        fillOpacity: 0.5,
        weight: 2.5,
        dashArray: '8 10'
    }).addTo(map);
    poly.bindPopup('<strong style="color:#4facfe;">' + (areaConfig.name || '') + '</strong><br><span style="font-size:0.85rem;">5A级旅游景区</span>');
}

function createCustomIcon(spot) {
    var size = spot.type === 'main' ? 42 : 34;
    var color = spot.type === 'main' ? '#4facfe' :
                spot.type === 'garden' ? '#ff6b9d' :
                spot.type === 'culture' ? '#ffa502' :
                spot.type === 'entertainment' ? '#7bed9f' :
                spot.type === 'entrance' ? '#70a1ff' : '#a29bfe';

    var svgIcon =
    '<svg width="' + size + '" height="' + (size+12) + '" viewBox="0 0 ' + size + ' ' + (size+12) + '" xmlns="http://www.w3.org/2000/svg">' +
    '<defs>' +
    '<filter id="sd_' + spot.id + '"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="' + color + '" flood-opacity="0.45"/></filter>' +
    '<linearGradient id="g_' + spot.id + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
    '<stop offset="0%" stop-color="' + color + '" stop-opacity="1"/>' +
    '<stop offset="100%" stop-color="' + color + '" stop-opacity="0.85"/>' +
    '</linearGradient></defs>' +
    '<path d="M' + (size/2) + ' 0 C' + (size/2-9) + ' ' + (size/2-10) + ' 0 ' + (size/2) + ' ' + (size/2) + ' ' + (size+10) +
    ' C' + size + ' ' + (size/2) + ' ' + (size/2+9) + ' ' + (size/2-10) + ' ' + (size/2) + ' 0Z" fill="url(#g_' + spot.id + ')" filter="url(#sd_' + spot.id + ')" stroke="white" stroke-width="2"/>' +
    '<circle cx="' + (size/2) + '" cy="' + (size/2-3) + '" r="' + (size/4-1) + '" fill="white" opacity="0.95"/>' +
    '<text x="' + (size/2) + '" y="' + (size/2+2) + '" text-anchor="middle" font-size="' + (size/3) + '" style="font-family:Segoe UI Emoji,Apple Color Emoji,sans-serif">' + spot.icon + '</text></svg>';

    return L.divIcon({
        className: 'custom-marker',
        html: svgIcon,
        iconSize: [size, size+12],
        iconAnchor: [size/2, size+12],
        popupAnchor: [0, -(size+14)]
    });
}

function addScenicMarkers() {
    scenicSpots.forEach(function(spot) {
        var marker = L.marker([spot.lat, spot.lng], { icon: createCustomIcon(spot) }).addTo(map);

        var photoUrl = spot.photo || amapPhotoUrl(spot.wgsLng, spot.wgsLat);
        var photoHtml = photoUrl ? '<img src="' + photoUrl + '" alt="' + spot.name + '" class="popup-photo" onerror="this.style.display=\'none\'" />' : '<div class="popup-photo-placeholder">' + spot.icon + ' ' + spot.name + '</div>';

        var popupHtml =
        '<div class="popup-content">' +
        photoHtml +
        '<h3>' + spot.icon + ' ' + spot.name + '</h3>' +
        '<p>' + spot.desc + '</p>' +
        '<div class="popup-tags">' + spot.tags.map(function(t){ return '<span class="popup-tag">#' + t + '</span>'; }).join('') + '</div>' +
        '<div class="popup-actions">' +
        '<button onclick="window._navTo(' + spot.lat + ',' + spot.lng + ')" class="popup-btn popup-btn-primary"> 导航到此</button>' +
        (subSpotsData[spot.id] ? '<button onclick="window._showAreaDetail(' + spot.id + ')" class="popup-btn popup-btn-secondary">📍 景区导览</button>' : '') +
        '</div></div>';

        marker.bindPopup(popupHtml, { className: 'spot-popup', maxWidth: 320, closeButton: true });

        marker.on('click', function() {
            map.flyTo([spot.lat, spot.lng], 16, { duration: 1.2 });
        });

        marker.bindTooltip(spot.name, {
            direction: 'top',
            offset: [0, -(spot.type === 'main' ? 52 : 44)],
            className: 'spot-tooltip',
            opacity: 0.9
        });
    });
}

window._navTo = function(lat, lng) {
    navigateToSpot(lat, lng);
};

window._askAI = function(wgsLng, wgsLat, name) {
    if (typeof addBotMessage === 'function') {
        var spot = scenicSpots.find(function(s) { return s.name === name; });
        if (spot) addBotMessage('关于【' + spot.name + '】' + spot.desc);
    }
    var input = document.getElementById('chatInput');
    if (input) {
        input.value = '介绍一下' + name;
        document.getElementById('chatPanel').classList.remove('collapsed');
        var btn = document.getElementById('sendBtn');
        if (btn) btn.click();
    }
};

function initLocateButton() {
    var LocateControl = L.Control.extend({
        options: { position: 'bottomright' },
        onAdd: function() {
            var div = L.DomUtil.create('div', 'locate-control');
            div.innerHTML = '<button class="locate-btn" id="locateBtn" title="">📍</button>';
            L.DomEvent.disableClickPropagation(div);
            L.DomEvent.on(div.querySelector('button'), 'click', toggleGPS);
            return div;
        }
    });
    new LocateControl().addTo(map);
}

function toggleGPS() {
    var btn = document.getElementById('locateBtn');
    if (locationWatchId !== null) {
        stopGPS();
        btn.classList.remove('active');
        return;
    }
    if (!navigator.geolocation) { alert('浏览器不支持地理定位'); return; }

    btn.classList.add('active');
    btn.textContent = '⏳';

    navigator.geolocation.getCurrentPosition(function(pos) {
        updateUserLocation(pos);
        btn.textContent = '📍';
        map.setView([pos.coords.latitude, pos.coords.longitude], 16, { animate: true });
        locationWatchId = navigator.geolocation.watchPosition(updateUserLocation, function(){}, { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 });
    }, function(err) {
        btn.classList.remove('active');
        btn.textContent = '📍';
        alert('无法获取位置，请检查GPS权限');
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
}

function updateUserLocation(pos) {
    var lat = pos.coords.latitude, lng = pos.coords.longitude, accuracy = pos.coords.accuracy;
    userLocation = [lat, lng];
    if (userLocationMarker) {
        userLocationMarker.setLatLng([lat, lng]);
    } else {
        var icon = L.divIcon({ className: 'gps-marker', html: '<div class="gps-dot"></div><div class="gps-pulse"></div>', iconSize: [28,28], iconAnchor: [14,14] });
        userLocationMarker = L.marker([lat, lng], { icon: icon, zIndexOffset: 999 }).addTo(map);
    }
    if (userAccuracyCircle) {
        userAccuracyCircle.setLatLng([lat, lng]);
        userAccuracyCircle.setRadius(accuracy);
    } else {
        userAccuracyCircle = L.circle([lat, lng], { radius: accuracy, color: 'rgba(79,172,254,0.3)', fillColor: 'rgba(79,172,254,0.08)', fillOpacity: 0.5, weight: 1, interactive: false }).addTo(map);
    }
}

function stopGPS() {
    if (locationWatchId !== null) { navigator.geolocation.clearWatch(locationWatchId); locationWatchId = null; }
    if (userLocationMarker) { map.removeLayer(userLocationMarker); userLocationMarker = null; }
    if (userAccuracyCircle) { map.removeLayer(userAccuracyCircle); userAccuracyCircle = null; }
    userLocation = null;
}

function navigateToSpot(lat, lng) {
    currentDestination = [lat, lng];
    map.flyTo([lat, lng], 16, { duration: 1.5 });

    setTimeout(function() {
        map.eachLayer(function(layer) {
            if (layer instanceof L.Marker && layer.getLatLng) {
                var ll = layer.getLatLng();
                if (Math.abs(ll.lat - lat) < 0.0001 && Math.abs(ll.lng - lng) < 0.0001) {
                    layer.openPopup();
                }
            }
        });
    }, 1600);

    var startLat, startLng;
    if (userLocation) { startLat = userLocation[0]; startLng = userLocation[1]; }
    else { var c = map.getCenter(); startLat = c.lat; startLng = c.lng; }

    currentRouteWaypoints = [[startLng, startLat], [lng, lat]];

    doFetchRoute(startLng, startLat, lng, lat, currentTransportMode, function(err, route) {
        if (err) {
            drawFallbackLine(startLat, startLng, lat, lng);
            return;
        }
        displayRouteOnMap(route);
        showRouteInstructions(route);
    });
}

function parseAmapPolyline(poly) {
    if (!poly) return [];
    var result = [];
    var pairs = poly.split(';');
    for (var i = 0; i < pairs.length; i++) {
        var parts = pairs[i].split(',');
        if (parts.length >= 2) {
            result.push([parseFloat(parts[1]), parseFloat(parts[0])]);
        }
    }
    return result;
}

function doFetchRoute(startLng, startLat, endLng, endLat, mode, callback) {
    if (AMAP_KEY) {
        doFetchAmapRoute(startLng, startLat, endLng, endLat, mode, callback);
    } else {
        var startWgs = gcjToWgs84(startLng, startLat);
        var endWgs = gcjToWgs84(endLng, endLat);
        doFetchOSRMRoute(startWgs[0], startWgs[1], endWgs[0], endWgs[1], mode, callback);
    }
}

function doFetchAmapRoute(startLng, startLat, endLng, endLat, mode, callback) {
    var baseUrl = AMAP_URLS[mode] || AMAP_URLS.walking;
    var url = baseUrl + '?origin=' + startLng.toFixed(6) + ',' + startLat.toFixed(6) +
        '&destination=' + endLng.toFixed(6) + ',' + endLat.toFixed(6) +
        '&key=' + AMAP_KEY;

    var xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.timeout = 15000;
    xhr.onload = function() {
        if (xhr.status !== 200) { callback('HTTP ' + xhr.status); return; }
        try {
            var data = JSON.parse(xhr.responseText);
            var route;
            if (data.status === '1') {
                route = data.route && data.route.paths && data.route.paths[0];
            } else if (data.errcode === 0) {
                route = data.data && data.data.paths && data.data.paths[0];
            }
            if (route) {
                route.geometry = { coordinates: [] };
                if (route.steps) {
                    route.steps.forEach(function(step) {
                        var pts = parseAmapPolyline(step.polyline);
                        pts.forEach(function(p) { route.geometry.coordinates.push(p); });
                    });
                }
                route.duration = Number(route.duration);
                route.distance = Number(route.distance);
                callback(null, route);
            } else {
                callback('无可行路线');
            }
        } catch(e) { callback('解析失败'); }
    };
    xhr.onerror = function() { callback('网络错误'); };
    xhr.ontimeout = function() { callback('请求超时'); };
    xhr.send();
}

function doFetchAmapRouteMulti(waypointGcjList, mode, callback) {
    var baseUrl = AMAP_URLS[mode] || AMAP_URLS.walking;

    if (mode === 'driving' && waypointGcjList.length > 2) {
        var origin = waypointGcjList[0][0].toFixed(6) + ',' + waypointGcjList[0][1].toFixed(6);
        var dest = waypointGcjList[waypointGcjList.length - 1][0].toFixed(6) + ',' + waypointGcjList[waypointGcjList.length - 1][1].toFixed(6);
        var wps = [];
        for (var i = 1; i < waypointGcjList.length - 1; i++) {
            wps.push(waypointGcjList[i][0].toFixed(6) + ',' + waypointGcjList[i][1].toFixed(6));
        }
        var url = baseUrl + '?origin=' + origin + '&destination=' + dest + '&waypoints=' + wps.join(';') + '&key=' + AMAP_KEY;
        fetchSingleAmapRoute(url, callback);
        return;
    }

    var combinedRoute = { distance: 0, duration: 0, geometry: { coordinates: [] }, steps: [], legs: [] };
    var idx = 0;
    var totalSegments = waypointGcjList.length - 1;

    function fetchNext() {
        if (idx >= totalSegments) {
            console.log('[MultiRoute] all', totalSegments, 'segments done, combined distance:', combinedRoute.distance, 'coords:', combinedRoute.geometry.coordinates.length);
            callback(null, combinedRoute);
            return;
        }
        var origin = waypointGcjList[idx][0].toFixed(6) + ',' + waypointGcjList[idx][1].toFixed(6);
        var dest = waypointGcjList[idx + 1][0].toFixed(6) + ',' + waypointGcjList[idx + 1][1].toFixed(6);
        var url = baseUrl + '?origin=' + origin + '&destination=' + dest + '&key=' + AMAP_KEY;
        console.log('[MultiRoute] fetching segment', idx + 1, '/', totalSegments);
        fetchSingleAmapRoute(url, function(err, seg) {
            if (err) { console.log('[MultiRoute] segment', idx + 1, 'failed:', err); callback(err); return; }
            combinedRoute.distance += seg.distance;
            combinedRoute.duration += seg.duration;
            seg.geometry.coordinates.forEach(function(c) { combinedRoute.geometry.coordinates.push(c); });
            if (seg.steps) seg.steps.forEach(function(s) { combinedRoute.steps.push(s); });
            combinedRoute.legs.push(seg);
            idx++;
            fetchNext();
        });
    }
    fetchNext();
}

function fetchSingleAmapRoute(url, callback) {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.timeout = 15000;
    xhr.onload = function() {
        if (xhr.status !== 200) { callback('HTTP ' + xhr.status); return; }
        try {
            var data = JSON.parse(xhr.responseText);
            var route;
            if (data.status === '1') {
                route = data.route && data.route.paths && data.route.paths[0];
            } else if (data.errcode === 0) {
                route = data.data && data.data.paths && data.data.paths[0];
            }
            if (route) {
                route.geometry = { coordinates: [] };
                if (route.steps) {
                    route.steps.forEach(function(step) {
                        var pts = parseAmapPolyline(step.polyline);
                        pts.forEach(function(p) { route.geometry.coordinates.push(p); });
                    });
                }
                route.distance = Number(route.distance);
                route.duration = Number(route.duration);
                callback(null, route);
            } else {
                callback('无可行路线');
            }
        } catch(e) { callback('解析失败'); }
    };
    xhr.onerror = function() { callback('网络错误'); };
    xhr.ontimeout = function() { callback('请求超时'); };
    xhr.send();
}

function doFetchOSRMRoute(startLng, startLat, endLng, endLat, mode, callback) {
    var coords = startLng + ',' + startLat + ';' + endLng + ',' + endLat;
    var url = 'https://router.project-osrm.org/route/v1/' + mode + '/' + coords +
        '?overview=full&geometries=geojson&steps=true&alternatives=false';

    var xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.timeout = 15000;
    xhr.onload = function() {
        if (xhr.status !== 200) { callback('HTTP ' + xhr.status); return; }
        try {
            var data = JSON.parse(xhr.responseText);
            if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
                callback(null, data.routes[0]);
            } else {
                callback('无可行路线');
            }
        } catch(e) { callback('解析失败'); }
    };
    xhr.onerror = function() { callback('网络错误'); };
    xhr.ontimeout = function() { callback('请求超时'); };
    xhr.send();
}

function displayRouteOnMap(route) {
    clearRouteLayers();
    currentRouteData = route;

    var coords;
    if (AMAP_KEY) {
        coords = route.geometry.coordinates;
    } else {
        coords = route.geometry.coordinates.map(function(c) {
            var gc = gcj(c[0], c[1]);
            return [gc[0], gc[1]];
        });
    }

    navLine = L.polyline(coords, {
        color: '#4facfe', weight: 5, opacity: 0.8, lineCap: 'round', lineJoin: 'round'
    }).addTo(map);
    currentRouteLayers.push(navLine);

    var lastCoord = coords[coords.length - 1];
    var endIcon = L.divIcon({ className: 'route-endpoint', html: '<div class="endpoint-marker end">终</div>', iconSize: [30,30], iconAnchor: [15,15] });
    navEndMarker = L.marker(lastCoord, { icon: endIcon }).addTo(map);
    currentRouteLayers.push(navEndMarker);

    try { map.fitBounds(navLine.getBounds().pad(0.15), { animate: true, duration: 1 }); } catch(e) {}

    var clearBtn = document.getElementById('navClearBtn');
    if (clearBtn) clearBtn.style.display = 'flex';
}

var maneuverTextMap = {
    'turn-left': '左转', 'turn-right': '右转', 'turn-sharp-left': '向左后方转弯', 'turn-sharp-right': '向右后方转弯',
    'turn-slight-left': '向左前方行驶', 'turn-slight-right': '向右前方行驶', 'straight': '直行', 'uturn': '掉头',
    'arrive': '到达目的地', 'depart': '出发', 'roundabout': '进入环岛',
    'continue': '继续直行', 'new name': '继续直行', 'merge': '并道', 'fork': '靠右行驶',
    'end of road': '到达', 'off ramp': '驶出匝道', 'on ramp': '驶入匝道',
    'rotary': '通过环岛', 'exit rotary': '驶出环岛', 'notification': '继续行驶'
};

function getStepText(step, isAmap) {
    if (isAmap) {
        if (step.instruction) return step.instruction;
        var text = '';
        if (step.action) text += step.action;
        if (step.assistant_action && step.assistant_action !== step.action) text += text ? '，' + step.assistant_action : step.assistant_action;
        if (step.road) text += ' 进入' + step.road;
        if (!text) text = '沿道路行驶';
        return text;
    }
    var instr = step.maneuver.instruction || '';
    instr = instr.replace(/<[^>]+>/g, '');
    var cnLabel = maneuverTextMap[step.maneuver.type] || '';
    if (cnLabel && instr) {
        if (instr.indexOf(cnLabel) === -1) instr = cnLabel + '，' + instr;
    }
    if (!cnLabel && !instr) instr = '继续行驶';
    if (instr.length > 50) instr = instr.substring(0, 47) + '...';
    return instr;
}

function showRouteInstructions(route) {
    var distKm = (route.distance / 1000).toFixed(1);
    var durationMin = Math.round(route.duration / 60);
    var durationStr = durationMin < 60 ? durationMin + '分钟' : Math.floor(durationMin/60) + '小时' + (durationMin%60) + '分钟';

    var modeLabels = { walking: '步行', cycling: '骑行', driving: '驾车' };
    var modeLabel = modeLabels[currentTransportMode] || currentTransportMode;
    var isAmap = !!AMAP_KEY;

    var panel = document.getElementById('routeInfoPanel');
    if (!panel) {
        panel = document.createElement('div');
        panel.id = 'routeInfoPanel';
        panel.className = 'route-info-panel';
        document.getElementById('mapPanel').appendChild(panel);
    }

    var stepsHtml = '';
    var stepsList = route.steps;
    if (!stepsList && route.legs) {
        stepsList = [];
        route.legs.forEach(function(leg) { if (leg.steps) leg.steps.forEach(function(s) { stepsList.push(s); }); });
    }

    var stepCount = 0;
    (stepsList || []).forEach(function(step) {
        stepCount++;
        var text = getStepText(step, isAmap);
        var stepDist = step.distance >= 1000 ? (step.distance/1000).toFixed(1)+'km' : Math.round(step.distance)+'m';
        stepsHtml +=
        '<div class="route-step">' +
        '<span class="step-num">' + stepCount + '</span>' +
        '<span class="step-text">' + text + '</span>' +
        '<span class="step-meta">' + stepDist + '</span>' +
        '</div>';
    });

    var modeBtnsHtml = '';
    ['walking','cycling','driving'].forEach(function(m) {
        var active = currentTransportMode === m ? ' active' : '';
        modeBtnsHtml += '<button class="rp-mode-btn' + active + '" data-mode="' + m + '" onclick="window._switchTransportMode(\'' + m + '\')">' + (m === 'walking' ? '🚶 步行' : m === 'cycling' ? '🚴 骑行' : '🚗 驾车') + '</button>';
    });

    panel.innerHTML =
    '<button class="route-panel-close" onclick="window._clearNav()">✕</button>' +
    '<div class="route-summary">' +
    '<span class="route-mode-badge">' + modeLabel + '导航</span>' +
    '<div class="route-stats"><span class="route-stat">' + distKm + ' km</span><span class="route-stat">约' + durationStr + '</span></div>' +
    '</div>' +
    '<div class="route-mode-switch">' + modeBtnsHtml + '</div>' +
    '<div class="route-steps">' + stepsHtml + '</div>';

    panel.style.display = 'block';
    panel.classList.add('visible');
}

function drawFallbackLine(startLat, startLng, endLat, endLng) {
    clearRouteLayers();

    navLine = L.polyline([[startLat, startLng], [endLat, endLng]], {
        color: '#ffa502', weight: 4, opacity: 0.6, dashArray: '10 6', lineCap: 'round'
    }).addTo(map);
    currentRouteLayers.push(navLine);

    var endIcon = L.divIcon({ className: 'route-endpoint', html: '<div class="endpoint-marker end">终</div>', iconSize: [30,30], iconAnchor: [15,15] });
    navEndMarker = L.marker([endLat, endLng], { icon: endIcon }).addTo(map);
    currentRouteLayers.push(navEndMarker);

    var distM = haversineDistance(startLat, startLng, endLat, endLng);
    var distKm = (distM / 1000).toFixed(1);
    var walkMin = Math.round(distM / 83);

    var panel = document.getElementById('routeInfoPanel');
    if (!panel) {
        panel = document.createElement('div');
        panel.id = 'routeInfoPanel';
        panel.className = 'route-info-panel';
        document.getElementById('mapPanel').appendChild(panel);
    }

    panel.innerHTML =
    '<button class="route-panel-close" onclick="window._clearNav()">✕</button>' +
    '<div class="route-summary">' +
    '<span class="route-mode-badge">⚠ 直线参考</span>' +
    '<div class="route-stats"><span class="route-stat">' + distKm + ' km（直线）</span><span class="route-stat">步行约' + walkMin + '分钟</span></div>' +
    '</div>' +
    '<div class="route-error">路径规划服务暂不可用，显示为直线参考。请检查网络后重试。</div>';

    panel.style.display = 'block';
    panel.classList.add('visible');

    var clearBtn = document.getElementById('navClearBtn');
    if (clearBtn) clearBtn.style.display = 'flex';
}

function haversineDistance(lat1, lng1, lat2, lng2) {
    var R = 6371;
    var dLat = (lat2 - lat1) * Math.PI / 180;
    var dLng = (lng2 - lng1) * Math.PI / 180;
    var a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) * Math.sin(dLng/2) * Math.sin(dLng/2);
    var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return (R * c * 1000);
}

function clearRouteLayers() {
    currentRouteLayers.forEach(function(layer) { map.removeLayer(layer); });
    currentRouteLayers = [];
    if (navLine) navLine = null;
    if (navEndMarker) navEndMarker = null;
    currentRouteData = null;
}

function clearNavLine() {
    clearRouteLayers();
    currentDestination = null;
    currentRouteWaypoints = [];
    var panel = document.getElementById('routeInfoPanel');
    if (panel) { panel.classList.remove('visible'); panel.style.display = 'none'; }
    var clearBtn = document.getElementById('navClearBtn');
    if (clearBtn) clearBtn.style.display = 'none';
}

window._clearNav = clearNavLine;

function planRoute(startSpotId, endSpotId, waypointSpotIds, transportMode) {
    if (currentTransportMode !== transportMode) {
        currentTransportMode = transportMode;
    }

    var gcjWaypoints = [];
    var spotIds = [startSpotId].concat(waypointSpotIds || []).concat([endSpotId]);

    spotIds.forEach(function(id) {
        var spot = scenicSpots.find(function(s) { return s.id === id; });
        if (spot) {
            gcjWaypoints.push([spot.lng, spot.lat]);
        }
    });

    if (gcjWaypoints.length < 2) return;

    currentRouteWaypoints = gcjWaypoints;

    var firstSpot = scenicSpots.find(function(s) { return s.id === startSpotId; });
    if (firstSpot) {
        map.flyTo([firstSpot.lat, firstSpot.lng], 14, { duration: 1 });
    }

    if (AMAP_KEY) {
        doFetchAmapRouteMulti(gcjWaypoints, currentTransportMode, function(err, route) {
            if (err) {
                clearRouteLayers();
                drawFallbackLine(gcjWaypoints[0][1], gcjWaypoints[0][0], gcjWaypoints[gcjWaypoints.length - 1][1], gcjWaypoints[gcjWaypoints.length - 1][0]);
                return;
            }
            displayRouteOnMap(route);
            showRouteInstructions(route);
        });
    } else {
        var wgsWaypoints = gcjWaypoints.map(function(wp) { return gcjToWgs84(wp[0], wp[1]); });
        doFetchOSRMRouteMulti(wgsWaypoints, currentTransportMode, function(err, route) {
            if (err) {
                clearRouteLayers();
                drawFallbackLine(gcjWaypoints[0][1], gcjWaypoints[0][0], gcjWaypoints[gcjWaypoints.length - 1][1], gcjWaypoints[gcjWaypoints.length - 1][0]);
                return;
            }
            displayRouteOnMap(route);
            showRouteInstructions(route);
        });
    }
}

function doFetchOSRMRouteMulti(waypointWgsList, mode, callback) {
    var coords = waypointWgsList.map(function(wp) { return wp[0] + ',' + wp[1]; }).join(';');
    var url = 'https://router.project-osrm.org/route/v1/' + mode + '/' + coords +
        '?overview=full&geometries=geojson&steps=true&alternatives=false';

    var xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.timeout = 15000;
    xhr.onload = function() {
        if (xhr.status !== 200) { callback('HTTP ' + xhr.status); return; }
        try {
            var data = JSON.parse(xhr.responseText);
            if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
                callback(null, data.routes[0]);
            } else {
                callback('无可行路线');
            }
        } catch(e) { callback('解析失败'); }
    };
    xhr.onerror = function() { callback('网络错误'); };
    xhr.ontimeout = function() { callback('请求超时'); };
    xhr.send();
}

var currentRouteWaypoints = [];

function setTransportMode(mode) {
    currentTransportMode = mode;
}

window._switchTransportMode = function(mode) {
    if (!currentRouteWaypoints || currentRouteWaypoints.length < 2) return;
    currentTransportMode = mode;

    if (AMAP_KEY) {
        doFetchAmapRouteMulti(currentRouteWaypoints, mode, function(err, route) {
            if (err) return;
            clearRouteLayers();
            displayRouteOnMap(route);
            showRouteInstructions(route);
        });
    } else {
        var wgsWaypoints = currentRouteWaypoints.map(function(wp) { return gcjToWgs84(wp[0], wp[1]); });
        doFetchOSRMRouteMulti(wgsWaypoints, mode, function(err, route) {
            if (err) return;
            clearRouteLayers();
            displayRouteOnMap(route);
            showRouteInstructions(route);
        });
    }
};

window.navigateToSpot = navigateToSpot;
window.scenicSpots = scenicSpots;
window.recommendedRoutes = recommendedRoutes;
window.setMapView = setMapView;
window.clearNavLine = clearNavLine;
window.planRoute = planRoute;
window.setTransportMode = setTransportMode;

function setMapView(mode) {
    var mapPanel = document.getElementById('mapPanel');
    var mapEl = document.getElementById('eastLakeMap');
    mapEl.style.transition = 'all 0.6s cubic-bezier(0.25,0.46,0.45,0.94)';
    mapPanel.classList.remove('perspective-3d');

    if (mode === '3d') {
        mapPanel.classList.add('perspective-3d');
        mapEl.style.transform = '';
        mapEl.style.filter = 'none';
        mapEl.style.boxShadow = '0 20px 60px rgba(0,0,0,0.5)';
        mapEl.style.borderRadius = '12px';
    } else {
        mapEl.style.transform = 'none';
        mapEl.style.filter = 'none';
        mapEl.style.borderRadius = '0';
        mapEl.style.boxShadow = 'none';
    }
    currentView = mode;
}

document.addEventListener('DOMContentLoaded', function() {
    if (!AMAP_KEY) {
        initMap();
        setMapView('2d');
    }
});
