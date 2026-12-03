const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 4173;
const HOST = process.env.HOST || '127.0.0.1';
const KEYMAP_PATH = process.env.KEYMAP_PATH ||
  path.resolve(__dirname, '..', '..', 'zmk-config-sofle', 'config', 'sofle.keymap');

const STATIC_FILES = {
  '/': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/index.html': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/styles.css': { file: 'styles.css', type: 'text/css; charset=utf-8' },
  '/keymap-parser.js': { file: 'keymap-parser.js', type: 'application/javascript; charset=utf-8' },
  '/app.js': { file: 'app.js', type: 'application/javascript; charset=utf-8' },
  '/data/zmk-keycodes.json': { file: 'data/zmk-keycodes.json', type: 'application/json; charset=utf-8' },
  '/data/zmk-behaviors.json': { file: 'data/zmk-behaviors.json', type: 'application/json; charset=utf-8' },
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function readRequestBody(req, limitBytes = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > limitBytes) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'GET' && urlPath === '/api/keymap') {
    try {
      const content = fs.readFileSync(KEYMAP_PATH, 'utf8');
      return sendJson(res, 200, { path: KEYMAP_PATH, content });
    } catch (err) {
      return sendJson(res, 500, { error: `Failed to read ${KEYMAP_PATH}: ${err.message}` });
    }
  }

  if (req.method === 'POST' && urlPath === '/api/keymap') {
    try {
      const raw = await readRequestBody(req);
      const parsed = JSON.parse(raw);
      if (typeof parsed.content !== 'string' || !parsed.content.includes('keymap')) {
        return sendJson(res, 400, { error: 'Invalid keymap content' });
      }
      fs.writeFileSync(KEYMAP_PATH, parsed.content, 'utf8');
      return sendJson(res, 200, { ok: true, path: KEYMAP_PATH });
    } catch (err) {
      return sendJson(res, 500, { error: `Failed to save ${KEYMAP_PATH}: ${err.message}` });
    }
  }

  if (req.method === 'GET' && STATIC_FILES[urlPath]) {
    const entry = STATIC_FILES[urlPath];
    const fullPath = path.join(__dirname, entry.file);
    try {
      const content = fs.readFileSync(fullPath);
      res.writeHead(200, {
        'Content-Type': entry.type,
        'Content-Length': content.length,
        'Cache-Control': 'no-store',
      });
      return res.end(content);
    } catch (err) {
      return sendJson(res, 404, { error: `Missing asset ${entry.file}` });
    }
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, HOST, () => {
  console.log(`Sofle Keymap Editor running at http://${HOST}:${PORT}`);
  console.log(`Reading/writing keymap: ${KEYMAP_PATH}`);
});
