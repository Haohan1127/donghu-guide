var http = require('http');
var https = require('https');
var fs = require('fs');
var path = require('path');
var url = require('url');
var zlib = require('zlib');

var PORT = 3000;

var MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.svg':  'image/svg+xml',
  '.json': 'application/json',
  '.ico':  'image/x-icon'
};

var server = http.createServer(function(req, res) {
  var parsed = url.parse(req.url, true);

  // ===== Amap API 代理：绕过 CORS / JSONP 限制 =====
  if (parsed.pathname === '/api/amap/walking') {
    var amapUrl = 'https://restapi.amap.com/v3/direction/walking?origin=' + parsed.query.origin +
      '&destination=' + parsed.query.destination + '&key=' + (parsed.query.key || '');
    https.get(amapUrl, function(proxyRes) {
      var chunks = [];
      var encoding = proxyRes.headers['content-encoding'];
      var stream = proxyRes;
      if (encoding === 'gzip') stream = proxyRes.pipe(zlib.createGunzip());
      else if (encoding === 'deflate') stream = proxyRes.pipe(zlib.createInflate());
      stream.on('data', function(c) { chunks.push(c); });
      stream.on('end', function() {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
        res.end(Buffer.concat(chunks));
      });
      stream.on('error', function(err) {
        console.error('[Amap Proxy] Decompress error:', err.message);
        res.writeHead(502, { 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify({ status: '0', info: 'DECOMPRESS_ERROR' }));
      });
    }).on('error', function(err) {
      console.error('[Amap Proxy] Error:', err.message);
      res.writeHead(502, { 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ status: '0', info: 'PROXY_ERROR' }));
    });
    return;
  }

  // ===== TTS 代理：转发到火山引擎 =====
  if (parsed.pathname === '/api/tts' && req.method === 'POST') {
    var bodyChunks = [];
    req.on('data', function(chunk) { bodyChunks.push(chunk); });
    req.on('end', function() {
      var body = Buffer.concat(bodyChunks).toString();

      var proxyReq = https.request({
        hostname: 'openspeech.bytedance.com',
        path: '/api/v1/tts',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': req.headers['authorization'] || ''
        }
      }, function(proxyRes) {
        console.log('[TTS Proxy] 火山引擎响应状态:', proxyRes.statusCode);
        // 收集完整响应体
        var bodyChunks = [];
        proxyRes.on('data', function(c) { bodyChunks.push(c); });
        proxyRes.on('end', function() {
          var body = Buffer.concat(bodyChunks).toString();
          if (proxyRes.statusCode !== 200) {
            console.error('[TTS Proxy] 火山引擎返回错误:', body.substring(0, 500));
          } else {
            console.log('[TTS Proxy] 火山引擎返回成功, 数据长度:', body.length);
          }
          // 转发 CORS 头 + 收集到的响应体
          var headers = {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization',
            'Content-Type': proxyRes.headers['content-type'] || 'application/json'
          };
          res.writeHead(proxyRes.statusCode, headers);
          res.end(body);
        });
      });

      proxyReq.on('error', function(err) {
        console.error('[TTS Proxy] 转发失败:', err.message);
        res.writeHead(502, { 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify({ error: 'TTS proxy error: ' + err.message }));
      });

      proxyReq.write(body);
      proxyReq.end();
    });
    return;
  }

  // CORS 预检请求
  if (parsed.pathname === '/api/tts' && req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
    res.end();
    return;
  }

  // ===== 静态文件服务 =====
  var filePath = parsed.pathname === '/'
    ? '/index.html'
    : parsed.pathname;

  // 去掉 query string
  filePath = filePath.split('?')[0];

  // 无后缀的路径自动补 .html
  if (filePath.indexOf('.') === -1) {
    filePath = filePath + '.html';
  }

  var fullPath = path.join(__dirname, filePath);

  console.log('[Static] ' + req.method + ' ' + parsed.pathname + ' -> ' + filePath);

  // 安全检查：禁止访问上级目录
  if (fullPath.indexOf(__dirname) !== 0) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(fullPath, function(err, data) {
    if (err) {
      // 404 时尝试返回 index.html（SPA 回退）
      if (err.code === 'ENOENT') {
        fs.readFile(path.join(__dirname, 'index.html'), function(err2, data2) {
          if (err2) {
            res.writeHead(404);
            res.end('404 Not Found');
          } else {
            res.writeHead(200, { 'Content-Type': 'text/html' });
            res.end(data2);
          }
        });
      } else {
        res.writeHead(500);
        res.end('500 Internal Error');
      }
      return;
    }

    var ext = path.extname(fullPath).toLowerCase();
    var contentType = MIME[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
});

server.listen(PORT, function() {
  console.log('');
  console.log('  导览机器人服务已启动！');
  console.log('  游览器打开: http://localhost:' + PORT);
  console.log('  TTS 代理已就绪: /api/tts -> 火山引擎');
  console.log('');
  console.log('  按 Ctrl+C 停止');
  console.log('');
});
