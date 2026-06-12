if (typeof scenicSpots === 'undefined') { var scenicSpots; }
if (typeof recommendedRoutes === 'undefined') { var recommendedRoutes; }
if (typeof subSpotsData === 'undefined') { var subSpotsData; }
if (typeof areaConfig !== 'undefined') {
    document.title = (areaConfig.name || '景区') + ' · 智慧导览';
    document.addEventListener('DOMContentLoaded', function() {
        var el = document.querySelector('.brand-name');
        if (el) el.textContent = areaConfig.name + '智慧导览';
        var r = document.getElementById('robotName');
        if (r) r.textContent = areaConfig.name.substring(0,4) + '小智 AI';
    });
}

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

var eastLakeCenter = (typeof areaConfig !== 'undefined' && areaConfig.center) ? gcj(areaConfig.center[1], areaConfig.center[0]) : gcj(114.395, 30.556);

if (typeof scenicSpots === 'undefined') { var scenicSpots = [
    { id: 1,  name: '听涛景区',   wgsLng: 114.378, wgsLat: 30.562, type: 'main', icon: '🏛️', tags: ['楚文化','屈原','免费'],
      desc: '东湖最早开发的景区，以纪念屈原为主题。内有行吟阁、屈原纪念馆、鲁迅广场等文化景点，湖岸线曲折，绿树成荫，是感受楚文化的最佳去处。',
      photo: '' },
    { id: 2,  name: '磨山景区',   wgsLng: 114.408, wgsLat: 30.548, type: 'main', icon: '⛰️', tags: ['登山','楚天台','花海'],
      desc: '东湖核心景区，三面环水，六峰相连。拥有楚天台、朱碑亭、杜鹃园等著名景点。"十里磨山，八里花海"是春日磨山的真实写照。',
      photo: '' },
    { id: 3,  name: '落雁景区',   wgsLng: 114.415, wgsLat: 30.578, type: 'main', icon: '🦆', tags: ['湿地','观鸟','浪漫'],
      desc: '以湿地生态闻名，是候鸟迁徙的重要栖息地。景区内芦苇荡漾，水鸟翩跹，鹊桥相会、雁洲索桥是必打卡的浪漫景点。',
      photo: '' },
    { id: 4,  name: '吹笛景区',   wgsLng: 114.425, wgsLat: 30.538, type: 'main', icon: '🌲', tags: ['森林','亲子','动物'],
      desc: '原名马鞍山森林公园，山林野趣浓郁。太渔桥畔听松涛，猴山上看群猴嬉戏，是亲子游玩的绝佳选择。',
      photo: '' },
    { id: 5,  name: '珞洪景区',   wgsLng: 114.365, wgsLat: 30.543, type: 'main', icon: '🏫', tags: ['武汉大学','樱花','人文'],
      desc: '武汉大学与东湖交汇处，人文与自然完美融合。樱花大道、老斋舍、凌波门栈桥，每一步都是风景。',
      photo: '' },
    { id: 6,  name: '东湖绿道',   wgsLng: 114.392, wgsLat: 30.565, type: 'route', icon: '🚴', tags: ['骑行','徒步','健身'],
      desc: '全长101.98公里的世界级滨湖绿道，串联东湖五大景区。可骑行、徒步、慢跑，被誉为"武汉最美绿道"。',
      photo: '' },
    { id: 7,  name: '湖北省博物馆', wgsLng: 114.368, wgsLat: 30.564, type: 'culture', icon: '🏛️', tags: ['博物馆','编钟','国宝','免费'],
      desc: '国家一级博物馆，馆藏曾侯乙编钟、越王勾践剑等国宝级文物。免费参观，需提前预约。位于东湖听涛景区旁。',
      photo: '' },
    { id: 8,  name: '东湖樱花园', wgsLng: 114.402, wgsLat: 30.552, type: 'garden', icon: '🌸', tags: ['樱花','春季','摄影'],
      desc: '世界三大樱花园之一，种植樱花树超万株。每年3月中下旬至4月上旬为最佳观赏期，夜樱赏花更是如梦如幻。',
      photo: '' },
    { id: 9,  name: '东湖梅园',   wgsLng: 114.405, wgsLat: 30.555, type: 'garden', icon: '🌺', tags: ['梅花','冬季','园林'],
      desc: '中国四大梅园之一，拥有梅花品种320余个。深冬至早春（1-3月）是赏梅佳期，"踏雪寻梅"别有韵味。',
      photo: '' },
    { id: 10, name: '楚城',       wgsLng: 114.410, wgsLat: 30.550, type: 'culture', icon: '🏯', tags: ['楚文化','仿古','观景'],
      desc: '磨山景区内的楚文化主题园区，有仿古楚国城楼、楚市、楚才园等。登城楼可俯瞰东湖全景，气势恢宏。',
      photo: '' },
    { id: 11, name: '梨园广场',   wgsLng: 114.380, wgsLat: 30.570, type: 'entrance', icon: '🚪', tags: ['入口','地铁','餐饮'],
      desc: '东湖听涛景区主入口，地铁8号线梨园站直达。广场宽敞，是游客集散和休憩的主要场所，周边餐饮配套齐全。',
      photo: '' },
    { id: 12, name: '磨山索道',   wgsLng: 114.412, wgsLat: 30.547, type: 'facility', icon: '🚡', tags: ['索道','观光','全景'],
      desc: '连接磨山南门至楚天台的观光索道，全长约800米。乘坐索道可俯瞰东湖全景和磨山花海。',
      photo: '' },
    { id: 13, name: '东湖海洋乐园', wgsLng: 114.374, wgsLat: 30.569, type: 'entertainment', icon: '🐬', tags: ['海洋馆','亲子','表演'],
      desc: '包含海底世界、飞鸟世界、水世界等场馆。海豚表演、企鹅馆、水母宫深受亲子家庭喜爱。',
      photo: '' },
    { id: 14, name: '行吟阁',     wgsLng: 114.382, wgsLat: 30.560, type: 'culture', icon: '🏯', tags: ['屈原','古建筑','打卡'],
      desc: '听涛景区核心建筑，为纪念屈原而建。三层方形阁楼，雄峙湖岸。"行吟"二字取自屈原《楚辞·渔父》。',
      photo: '' },
    { id: 15, name: '雁洲索桥',   wgsLng: 114.418, wgsLat: 30.580, type: 'scenic', icon: '🌉', tags: ['索桥','浪漫','拍照'],
      desc: '落雁景区标志性景点，长120米的铁索桥横跨湖面。桥上可赏湖光山色，常有情侣在此挂锁许愿。',
      photo: '' }
];
}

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
                if (subSpotsData && subSpotsData[2]) console.log('[subSpots] geocoded');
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

if (typeof recommendedRoutes === 'undefined') { var recommendedRoutes = [
    { name: '经典一日游', desc: '听涛景区 → 湖北省博物馆 → 东湖绿道骑行 → 磨山景区 → 樱花园/梅园', time: '约6-8小时', transport: '步行+骑行+观光车' },
    { name: '亲子欢乐游', desc: '东湖海洋乐园 → 吹笛景区猴山 → 磨山索道 → 东湖绿道亲子骑行', time: '约5-6小时', transport: '步行+索道+观光车' },
    { name: '文化深度游', desc: '湖北省博物馆 → 行吟阁 → 楚城 → 楚天台 → 屈原纪念馆', time: '约5-7小时', transport: '步行' },
    { name: '浪漫打卡游', desc: '凌波门日出 → 珞洪景区樱花 → 雁洲索桥 → 落雁景区落日', time: '约4-6小时', transport: '步行+骑行' },
    { name: '环湖骑行游', desc: '梨园广场出发 → 东湖绿道全程 → 途经五大景区 → 返回梨园', time: '约4-5小时（全程约30km）', transport: '骑行' }
];
}

if (typeof subSpotsData === 'undefined') { var subSpotsData = {
    1: {
        name: '听涛景区', desc: '东湖最早开发的景区，以纪念屈原为主题，楚文化氛围浓厚。湖岸线曲折蜿蜒，绿树成荫，亭台楼阁错落有致。',
        tips: '免费开放，建议游玩2-3小时。可乘地铁8号线至梨园站。',
        icon: '🏛️',
        spots: [
            { id: 's1', name: '行吟阁', lng: 114.383, lat: 30.559, icon: '🏯', desc: '听涛景区核心建筑，为纪念屈原而建的三层方形阁楼，雄峙湖岸。', tags: ['屈原','古建筑','打卡'] },
            { id: 's2', name: '屈原纪念馆', lng: 114.382, lat: 30.560, icon: '📜', desc: '展示屈原生平及楚辞文化的专题纪念馆，馆藏丰富。', tags: ['楚辞','文化','展览'] },
            { id: 's3', name: '鲁迅广场', lng: 114.384, lat: 30.562, icon: '📖', desc: '纪念鲁迅先生的广场，绿树环绕，环境清幽。', tags: ['鲁迅','休闲','广场'] },
            { id: 's4', name: '听涛轩', lng: 114.381, lat: 30.563, icon: '🏠', desc: '临湖而建的观景亭台，风吹湖水拍岸的声音如涛声阵阵。', tags: ['观湖','亭台','休憩'] },
            { id: 's5', name: '沧浪亭', lng: 114.380, lat: 30.558, icon: '🏯', desc: '取自"沧浪之水清兮"之意，倚栏远眺东湖碧波万顷。', tags: ['观景','古亭','拍照'] }
        ]
    },
    2: {
        name: '磨山景区', desc: '东湖核心景区，三面环水，六峰相连。拥有楚天台、朱碑亭、杜鹃园等著名景点。',
        tips: '门票60元/人，建议游玩3-4小时。春秋两季最美，可乘索道上山。',
        icon: '⛰️',
        spots: [
            { id: 's6', name: '楚天台', lng: 114.414, lat: 30.549, icon: '🏯', desc: '磨山顶峰标志性建筑，仿楚国宫殿风格，登台可360°俯瞰东湖全景。', tags: ['观景','地标','楚国'] },
            { id: 's7', name: '朱碑亭', lng: 114.412, lat: 30.548, icon: '🏯', desc: '为纪念朱德元帅题词而建，可远眺东湖与磨山全貌。', tags: ['历史','名人','观景'] },
            { id: 's8', name: '杜鹃园', lng: 114.411, lat: 30.549, icon: '🌺', desc: '春季杜鹃花盛开时节，满山遍野姹紫嫣红。', tags: ['花卉','春季','摄影'] },
            { id: 's9', name: '楚城', lng: 114.415, lat: 30.548, icon: '🏰', desc: '仿古楚国城楼建筑群，含楚市、楚才园等主题区。', tags: ['楚文化','仿古','城门'] },
            { id: 's10', name: '桂花园', lng: 114.413, lat: 30.550, icon: '🌼', desc: '秋季桂花飘香，金桂银桂丹桂争相绽放。', tags: ['花卉','秋季','园林'] },
            { id: 's11', name: '磨山索道', lng: 114.416, lat: 30.546, icon: '🚡', desc: '全长约800米观光索道，空中俯瞰东湖全景。', tags: ['索道','观光','全景'] }
        ]
    },
    3: {
        name: '落雁景区', desc: '以湿地生态闻名的浪漫景区，是候鸟迁徙的重要栖息地。',
        tips: '门票13元/人，建议游玩2-3小时。黄昏时分最美，适合拍照打卡。',
        icon: '🦆',
        spots: [
            { id: 's12', name: '雁洲索桥', lng: 114.421, lat: 30.579, icon: '🌉', desc: '长120米铁索桥横跨湖面，情侣常在此挂锁许愿。', tags: ['索桥','浪漫','拍照'] },
            { id: 's13', name: '鹊桥', lng: 114.419, lat: 30.578, icon: '💑', desc: '仿牛郎织女传说而建，七夕时节最受欢迎。', tags: ['爱情','打卡','传说'] },
            { id: 's14', name: '观鸟台', lng: 114.420, lat: 30.580, icon: '🔭', desc: '可观测白鹭、苍鹭等数十种水鸟，秋冬候鸟众多。', tags: ['观鸟','湿地','生态'] },
            { id: 's15', name: '湿地栈道', lng: 114.422, lat: 30.577, icon: '🚶', desc: '穿梭于芦苇荡中的木质栈道，近距离感受湿地生态。', tags: ['栈道','生态','漫步'] }
        ]
    },
    4: {
        name: '吹笛景区', desc: '原名马鞍山森林公园，山林野趣浓郁，是亲子游玩的绝佳选择。',
        tips: '免费开放（部分项目收费），建议游玩3-4小时。',
        icon: '🌲',
        spots: [
            { id: 's16', name: '猴山', lng: 114.428, lat: 30.539, icon: '🐒', desc: '数十只猕猴自由活动的山林，深受儿童喜爱。', tags: ['动物','亲子','猕猴'] },
            { id: 's17', name: '太渔桥', lng: 114.431, lat: 30.537, icon: '🌉', desc: '古色古香的石拱桥横跨溪流，桥畔松林密布。', tags: ['古桥','松林','野趣'] },
            { id: 's18', name: '森林步道', lng: 114.429, lat: 30.538, icon: '🚶', desc: '穿行于马尾松林中的步道，全长约3公里，天然氧吧。', tags: ['徒步','森林','健身'] }
        ]
    },
    5: {
        name: '珞洪景区', desc: '武汉大学与东湖交汇处，人文与自然完美融合。',
        tips: '免费区域为主，樱花季需预约进校。建议早晨前往凌波门看日出。',
        icon: '🏫',
        spots: [
            { id: 's19', name: '凌波门栈桥', lng: 114.369, lat: 30.541, icon: '🌅', desc: '东湖日出最美拍摄点，武汉经典城市名片。', tags: ['日出','栈桥','拍照'] },
            { id: 's20', name: '樱花大道', lng: 114.371, lat: 30.540, icon: '🌸', desc: '300米大道樱花夹道而立，每年3月吸引数十万游客。', tags: ['樱花','武大','春季'] },
            { id: 's21', name: '老斋舍', lng: 114.372, lat: 30.539, icon: '🏛️', desc: '武大标志性民国建筑群，樱花窗棂是经典构图元素。', tags: ['建筑','民国','历史'] }
        ]
    },
    7: {
        name: '湖北省博物馆', desc: '国家一级博物馆，馆藏曾侯乙编钟、越王勾践剑等国宝级文物。',
        tips: '免费参观需提前预约。开放时间9:00-17:00（周一闭馆）。建议游玩2-3小时。',
        icon: '🏛️',
        spots: [
            { id: 's22', name: '曾侯乙展厅', lng: 114.373, lat: 30.563, icon: '🎵', desc: '展出曾侯乙编钟等改写世界音乐史的国宝，每天有编钟演奏表演。', tags: ['编钟','国宝','演奏'] },
            { id: 's23', name: '越王勾践剑厅', lng: 114.373, lat: 30.564, icon: '🗡️', desc: '两千余年不锈的传奇宝剑，剑身菱形暗格花纹精美绝伦。', tags: ['宝剑','传奇','国宝'] },
            { id: 's24', name: '楚文化展厅', lng: 114.374, lat: 30.563, icon: '🏺', desc: '展示楚国青铜器、漆器、丝织品等，再现灿烂的楚文化。', tags: ['青铜器','漆器','楚文化'] },
            { id: 's25', name: '临展厅', lng: 114.372, lat: 30.563, icon: '🖼️', desc: '不定期举办国内外文物特展，每次都有不同主题。', tags: ['特展','临时','文化'] }
        ]
    },
    8: {
        name: '东湖樱花园', desc: '世界三大樱花园之一，种植樱花树超万株，涵盖50余个品种。',
        tips: '门票60元/人（樱花季），最佳观赏期3月中下旬至4月上旬。夜樱开放18:00-21:30。',
        icon: '🌸',
        spots: [
            { id: 's26', name: '早樱区', lng: 114.406, lat: 30.552, icon: '🌸', desc: '种植河津樱、寒绯樱等早开品种，2月底即可赏花。', tags: ['早樱','粉色','2-3月'] },
            { id: 's27', name: '染井吉野区', lng: 114.408, lat: 30.551, icon: '🌸', desc: '樱花园核心区，万株染井吉野同时盛放，如云似霞。', tags: ['主景区','白色','3月'] },
            { id: 's28', name: '夜樱观赏区', lng: 114.407, lat: 30.550, icon: '✨', desc: '夜间灯光秀下的樱花别具梦幻色彩，是摄影爱好者的天堂。', tags: ['夜樱','灯光','梦幻'] },
            { id: 's29', name: '樱花大道', lng: 114.409, lat: 30.551, icon: '🛤️', desc: '长约500米的樱花长廊，漫步其中仿佛置身粉色隧道。', tags: ['长廊','漫步','拍照'] }
        ]
    },
    9: {
        name: '东湖梅园', desc: '中国四大梅园之一，拥有梅花品种320余个、万余株。',
        tips: '门票40元/人（梅花季），最佳观赏期1月至3月。',
        icon: '🌺',
        spots: [
            { id: 's30', name: '古梅区', lng: 114.410, lat: 30.555, icon: '🌳', desc: '树龄超百年的古梅树群，枝干苍劲，花开时暗香浮动。', tags: ['古树','珍稀','百年'] },
            { id: 's31', name: '品种展示园', lng: 114.409, lat: 30.554, icon: '🌸', desc: '集中展示320余种梅花，含金钱绿萼、白须朱砂等名品。', tags: ['名品','学习','多样'] },
            { id: 's32', name: '赏梅亭', lng: 114.411, lat: 30.554, icon: '🏯', desc: '位于梅园高处的观景亭，俯瞰梅林花海的最佳位置。', tags: ['观景','拍照','亭台'] }
        ]
    },
    13: {
        name: '东湖海洋乐园', desc: '包含海底世界、飞鸟世界、水世界等场馆，亲子游玩首选。',
        tips: '门票120元/人，建议游玩3-4小时。海豚表演每天多场次。',
        icon: '🐬',
        spots: [
            { id: 's33', name: '海底世界', lng: 114.379, lat: 30.568, icon: '🐠', desc: '拥有海底隧道、鲨鱼馆、水母宫等区域，海豚表演最受欢迎。', tags: ['海豚','隧道','表演'] },
            { id: 's34', name: '飞鸟世界', lng: 114.378, lat: 30.569, icon: '🦜', desc: '开放式鸟类乐园，鹦鹉、孔雀自由飞翔，可近距离互动喂食。', tags: ['鸟类','互动','亲子'] },
            { id: 's35', name: '水世界', lng: 114.380, lat: 30.569, icon: '🌊', desc: '夏季开放的大型水上乐园，包含造浪池、水滑梯等设施。', tags: ['水上','夏季','娱乐'] }
        ]
    },
    6: {
        name: '东湖绿道', desc: '全长101.98公里的世界级滨湖绿道，串联东湖五大景区。',
        tips: '免费开放，共享单车随处可见（约1元/30分钟）。推荐早晨或傍晚骑行。',
        icon: '🚴',
        spots: [
            { id: 's36', name: '湖中道入口', lng: 114.385, lat: 30.569, icon: '▶', desc: '梨园广场出发，全长6km的湖心穿越路段，最经典的绿道段。', tags: ['起点','经典','梨园'] },
            { id: 's37', name: '爱心岛观景台', lng: 114.393, lat: 30.566, icon: '💚', desc: '湖中道中段观景平台，可俯瞰湖心岛屿，适合拍照打卡。', tags: ['观景','拍照','岛'] },
            { id: 's38', name: '湖山道交汇', lng: 114.400, lat: 30.561, icon: '🔀', desc: '湖中道与湖山道交汇处，可换线至磨山方向，沿途湖光山色。', tags: ['交汇','换线','分叉'] },
            { id: 's39', name: '郊野道入口', lng: 114.416, lat: 30.569, icon: '🌿', desc: '进入落雁方向的田园风光段，沿途可赏湿地、农舍、花田。', tags: ['田园','湿地','慢行'] }
        ]
    }
};
}

window.subSpotsData = subSpotsData;

function fixSubSpotCoords() {
    if (!subSpotsData || Object.keys(subSpotsData).length === 0) return;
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
    if (!subSpotsData) return;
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
    if (!subSpotsData) return;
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
    map = L.map('eastLakeMap', {
        center: eastLakeCenter,
        zoom: 13,
        zoomControl: false,
        attributionControl: false,
        maxBounds: [maxBoundsSW, maxBoundsNE],
        maxBoundsViscosity: 0.5,
        fadeAnimation: true,
        zoomAnimation: true
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.attribution({ position: 'bottomleft', prefix: '© 武汉东湖智慧导览' }).addTo(map);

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
    poly.bindPopup('<strong style="color:#4facfe;">武汉东湖</strong><br><span style="font-size:0.85rem;">水域面积约33平方公里</span>');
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
        (subSpotsData && subSpotsData[spot.id] ? '<button onclick="window._showAreaDetail(' + spot.id + ')" class="popup-btn popup-btn-secondary">📍 景区导览</button>' : '') +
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
    initMap();
    setMapView('2d');
    var el = document.querySelector('.brand-name');
    if (el && typeof areaConfig !== 'undefined' && areaConfig.name) el.textContent = areaConfig.name + '智慧导览';
    var robotEl = document.getElementById('robotName');
    if (robotEl && typeof areaConfig !== 'undefined' && areaConfig.name) robotEl.textContent = areaConfig.name.substring(0,4) + '小智 AI';
});
