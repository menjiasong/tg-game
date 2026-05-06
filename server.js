const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3001;
const GAME_DIR = __dirname;
const DUELYST_DIR = 'd:/w/duelyst-assets/app/resources';

const MIME = {
  '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.gif': 'image/gif',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml',
};

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url).split('?')[0];
  let filePath;

  // Route /duelyst/* to Duelyst assets
  if (url.startsWith('/duelyst/')) {
    filePath = path.join(DUELYST_DIR, url.replace('/duelyst/', ''));
  } else {
    filePath = path.join(GAME_DIR, url === '/' ? 'index.html' : url);
  }

  const ext = path.extname(filePath).toLowerCase();
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(err.code === 'ENOENT' ? 404 : 500); res.end(err.code === 'ENOENT' ? 'Not Found' : 'Error'); return; }
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

server.listen(PORT, () => console.log(`TD Game server: http://localhost:${PORT}`));
