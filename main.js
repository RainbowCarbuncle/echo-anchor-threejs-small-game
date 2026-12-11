// 残响 · 锚点 桌面版主进程
// 关键点：内置一个只监听 127.0.0.1 的静态服务器，窗口用 http:// 加载页面。
// 这样立绘等素材是同源的，Canvas / 贴图可以正常读取，大世界模型才能绑定手绘立绘。
const { app, BrowserWindow, shell } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff2': 'font/woff2'
};

let server = null;
let win = null;

function startServer() {
  return new Promise(function (resolve, reject) {
    server = http.createServer(function (req, res) {
      var p;
      try { p = decodeURIComponent(req.url.split('?')[0]); } catch (e) { res.writeHead(400); res.end('bad request'); return; }
      if (p === '/' || p === '') p = '/index.html';
      var file = path.join(ROOT, path.normalize(p));
      if (file.indexOf(ROOT) !== 0) { res.writeHead(403); res.end('forbidden'); return; }
      fs.readFile(file, function (err, data) {
        if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('404 ' + p); return; }
        res.writeHead(200, {
          'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
          'Cache-Control': 'no-cache'
        });
        res.end(data);
      });
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', function () { resolve(server.address().port); });
  });
}

function createWindow(port) {
  win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    backgroundColor: '#0b0e14',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  win.setMenuBarVisibility(false);
  win.once('ready-to-show', function () { win.show(); });
  win.loadURL('http://127.0.0.1:' + port + '/' + (process.env.EA_DEBUG === '1' ? '?debug=1' : ''));
  // 站外链接交给系统浏览器
  win.webContents.setWindowOpenHandler(function (info) {
    try { if (/^https?:/.test(info.url)) shell.openExternal(info.url); } catch (e) { }
    return { action: 'deny' };
  });
  win.on('closed', function () { win = null; });
}

app.whenReady().then(function () {
  return startServer().then(function (port) { createWindow(port); });
}).catch(function (err) {
  console.error('启动失败：', err);
  app.quit();
});

app.on('activate', function () {
  if (!win && server) createWindow(server.address().port);
});

app.on('window-all-closed', function () {
  if (server) { try { server.close(); } catch (e) { } }
  app.quit();
});

app.on('before-quit', function () {
  if (server) { try { server.close(); } catch (e) { } }
});
