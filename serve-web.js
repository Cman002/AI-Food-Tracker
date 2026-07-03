// Minimal static server for the exported web build (`dist/`).
// Sets the COOP/COEP headers required for SharedArrayBuffer, which
// expo-sqlite's WebAssembly build needs on the web.
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, 'dist');
const PORT = process.env.PORT ? Number(process.env.PORT) : 8080;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.map': 'application/json; charset=utf-8',
};

function setCommonHeaders(res) {
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
}

function send(res, status, body, contentType) {
  setCommonHeaders(res);
  if (contentType) res.setHeader('Content-Type', contentType);
  res.statusCode = status;
  res.end(body);
}

const server = http.createServer((req, res) => {
  try {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    let filePath = path.join(ROOT, urlPath);

    // Prevent path traversal.
    if (!filePath.startsWith(ROOT)) {
      return send(res, 403, 'Forbidden', 'text/plain');
    }

    let stat = fs.existsSync(filePath) ? fs.statSync(filePath) : null;

    // Directory -> index.html
    if (stat && stat.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
      stat = fs.existsSync(filePath) ? fs.statSync(filePath) : null;
    }

    // SPA fallback: unknown non-asset routes -> index.html
    if (!stat) {
      if (path.extname(filePath)) {
        return send(res, 404, 'Not found', 'text/plain');
      }
      filePath = path.join(ROOT, 'index.html');
      if (!fs.existsSync(filePath)) {
        return send(res, 404, 'Not found', 'text/plain');
      }
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME[ext] || 'application/octet-stream';
    setCommonHeaders(res);
    res.setHeader('Content-Type', contentType);
    res.statusCode = 200;
    fs.createReadStream(filePath).pipe(res);
  } catch (e) {
    send(res, 500, `Server error: ${e.message}`, 'text/plain');
  }
});

server.listen(PORT, () => {
  console.log(`SnapCal web preview running at http://localhost:${PORT}`);
});
