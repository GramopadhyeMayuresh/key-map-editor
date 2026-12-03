const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

const PORT = Number(process.env.PORT) || 4173;
const HOST = process.env.HOST || '127.0.0.1';
const CONFIG_PATH = path.join(__dirname, '.repo-config.json');
const WORKSPACE_ROOT = path.join(__dirname, '.workspace');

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

function runGit(args, cwd) {
  return new Promise((resolve, reject) => {
    execFile('git', args, { cwd, maxBuffer: 4 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        const msg = (stderr || stdout || err.message || '').trim();
        reject(new Error(msg));
        return;
      }
      resolve({ stdout: stdout.trim(), stderr: stderr.trim() });
    });
  });
}

function normalizeRepoUrl(input) {
  const raw = (input || '').trim();
  if (!raw) throw new Error('Git repository URL is required');
  // Support owner/repo shorthand (e.g. GramopadhyeMayuresh/sofle)
  if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(raw)) {
    return `git@github.com:${raw}.git`;
  }
  if (/^(https?:\/\/|ssh:\/\/|git@|file:\/\/)/.test(raw)) {
    return raw;
  }
  throw new Error('Enter a valid git URL (https://..., git@..., or owner/repo)');
}

function getActionsUrl(repoUrl) {
  const sshMatch = repoUrl.match(/^git@github\.com:([^/]+)\/(.+?)(?:\.git)?$/);
  if (sshMatch) return `https://github.com/${sshMatch[1]}/${sshMatch[2]}/actions`;
  const httpsMatch = repoUrl.match(/^https?:\/\/github\.com\/([^/]+)\/(.+?)(?:\.git)?$/);
  if (httpsMatch) return `https://github.com/${httpsMatch[1]}/${httpsMatch[2]}/actions`;
  return '';
}

function repoSlug(repoUrl) {
  return repoUrl
    .replace(/^(https?:\/\/|ssh:\/\/|file:\/\/)/, '')
    .replace(/^git@/, '')
    .replace(/\.git$/, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .slice(0, 96);
}

function resolveInside(rootDir, relPath) {
  const cleanRel = (relPath || '').replace(/^\/+/, '');
  const resolved = path.resolve(rootDir, cleanRel);
  if (!resolved.startsWith(rootDir + path.sep)) {
    throw new Error('Keymap path must stay inside repository');
  }
  return { cleanRel, resolved };
}

function findKeymapInRepo(cloneDir, preferredRelPath) {
  if (preferredRelPath) {
    const { cleanRel, resolved } = resolveInside(cloneDir, preferredRelPath);
    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      return { relPath: cleanRel, fullPath: resolved };
    }
  }
  const configDir = path.join(cloneDir, 'config');
  if (fs.existsSync(configDir)) {
    const files = fs.readdirSync(configDir);
    const sofle = files.find((f) => f === 'sofle.keymap');
    if (sofle) return { relPath: path.join('config', sofle), fullPath: path.join(configDir, sofle) };
    const anyKeymap = files.find((f) => f.endsWith('.keymap'));
    if (anyKeymap) return { relPath: path.join('config', anyKeymap), fullPath: path.join(configDir, anyKeymap) };
  }
  throw new Error(
    preferredRelPath
      ? `Keymap file not found at "${preferredRelPath}" (and no config/*.keymap found)`
      : 'No .keymap file found in config/'
  );
}

function loadConfig() {
  if (!fs.existsSync(CONFIG_PATH)) return null;
  try {
    const cfg = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
    if (!cfg || !cfg.repoUrl || !cfg.cloneDir || !fs.existsSync(path.join(cfg.cloneDir, '.git'))) {
      return null;
    }
    return cfg;
  } catch {
    return null;
  }
}

function saveConfig(cfg) {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
}

async function syncClone(repoUrl, requestedBranch) {
  fs.mkdirSync(WORKSPACE_ROOT, { recursive: true });
  const cloneDir = path.join(WORKSPACE_ROOT, repoSlug(repoUrl));

  if (!fs.existsSync(path.join(cloneDir, '.git'))) {
    const args = ['clone'];
    if (requestedBranch) args.push('--branch', requestedBranch);
    args.push(repoUrl, cloneDir);
    await runGit(args, WORKSPACE_ROOT);
  } else {
    await runGit(['remote', 'set-url', 'origin', repoUrl], cloneDir);
    await runGit(['fetch', 'origin'], cloneDir);
    if (requestedBranch) {
      await runGit(['checkout', requestedBranch], cloneDir);
    }
    const { stdout: branchNow } = await runGit(['rev-parse', '--abbrev-ref', 'HEAD'], cloneDir);
    await runGit(['reset', '--hard', `origin/${branchNow}`], cloneDir);
  }

  const { stdout: branch } = await runGit(['rev-parse', '--abbrev-ref', 'HEAD'], cloneDir);
  const { stdout: commitHash } = await runGit(['rev-parse', '--short', 'HEAD'], cloneDir);
  return { cloneDir, branch, commitHash };
}

async function pullLatestForConfig(cfg) {
  await runGit(['fetch', 'origin', cfg.branch], cfg.cloneDir);
  await runGit(['reset', '--hard', `origin/${cfg.branch}`], cfg.cloneDir);
  const { stdout: commitHash } = await runGit(['rev-parse', '--short', 'HEAD'], cfg.cloneDir);
  return commitHash;
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'GET' && urlPath === '/api/repo') {
    const cfg = loadConfig();
    if (!cfg) return sendJson(res, 200, { linked: false });
    return sendJson(res, 200, {
      linked: true,
      repoUrl: cfg.repoUrl,
      branch: cfg.branch,
      keymapRelPath: cfg.keymapRelPath,
      actionsUrl: getActionsUrl(cfg.repoUrl),
    });
  }

  if (req.method === 'POST' && urlPath === '/api/repo/link') {
    try {
      const raw = await readRequestBody(req);
      const body = JSON.parse(raw);
      const repoUrl = normalizeRepoUrl(body.repoUrl);
      const requestedBranch = (body.branch || '').trim();
      const preferredPath = (body.keymapRelPath || '').trim();

      const { cloneDir, branch, commitHash } = await syncClone(repoUrl, requestedBranch);
      const { relPath, fullPath } = findKeymapInRepo(cloneDir, preferredPath);
      const content = fs.readFileSync(fullPath, 'utf8');

      const cfg = {
        repoUrl,
        branch,
        keymapRelPath: relPath,
        cloneDir,
      };
      saveConfig(cfg);

      return sendJson(res, 200, {
        linked: true,
        repoUrl,
        branch,
        commitHash,
        keymapRelPath: relPath,
        actionsUrl: getActionsUrl(repoUrl),
        content,
      });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (req.method === 'POST' && urlPath === '/api/repo/unlink') {
    try {
      if (fs.existsSync(CONFIG_PATH)) fs.unlinkSync(CONFIG_PATH);
      return sendJson(res, 200, { linked: false });
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  }

  if (req.method === 'GET' && urlPath === '/api/keymap') {
    const cfg = loadConfig();
    if (!cfg) {
      return sendJson(res, 200, { linked: false });
    }
    try {
      const commitHash = await pullLatestForConfig(cfg);
      const { resolved } = resolveInside(cfg.cloneDir, cfg.keymapRelPath);
      const content = fs.readFileSync(resolved, 'utf8');
      return sendJson(res, 200, {
        linked: true,
        repoUrl: cfg.repoUrl,
        branch: cfg.branch,
        commitHash,
        keymapRelPath: cfg.keymapRelPath,
        actionsUrl: getActionsUrl(cfg.repoUrl),
        content,
      });
    } catch (err) {
      return sendJson(res, 500, { error: `Failed to pull from ${cfg.repoUrl}: ${err.message}` });
    }
  }

  if (req.method === 'POST' && urlPath === '/api/keymap/diff') {
    const cfg = loadConfig();
    if (!cfg) return sendJson(res, 400, { error: 'No git repository linked' });
    try {
      const raw = await readRequestBody(req);
      const parsed = JSON.parse(raw);
      if (typeof parsed.content !== 'string') {
        return sendJson(res, 400, { error: 'Missing keymap content' });
      }
      const { resolved } = resolveInside(cfg.cloneDir, cfg.keymapRelPath);
      fs.writeFileSync(resolved, parsed.content, 'utf8');
      let diff = '';
      try {
        const resDiff = await runGit(['diff', '--', cfg.keymapRelPath], cfg.cloneDir);
        diff = resDiff.stdout;
      } finally {
        await runGit(['checkout', '--', cfg.keymapRelPath], cfg.cloneDir);
      }
      return sendJson(res, 200, { diff });
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  }

  if (req.method === 'POST' && urlPath === '/api/keymap') {
    const cfg = loadConfig();
    if (!cfg) {
      return sendJson(res, 400, { error: 'No git repository linked. Link your git repo first.' });
    }
    let resolvedKeymap = null;
    try {
      const raw = await readRequestBody(req);
      const parsed = JSON.parse(raw);
      if (typeof parsed.content !== 'string' || !parsed.content.includes('keymap')) {
        return sendJson(res, 400, { error: 'Invalid keymap content' });
      }
      const commitMessage = (parsed.commitMessage || '').trim();
      if (!commitMessage) {
        return sendJson(res, 400, { error: 'Commit message is required' });
      }

      // Sync with remote before writing so push does not fail due to remote commits
      await pullLatestForConfig(cfg);
      const { resolved } = resolveInside(cfg.cloneDir, cfg.keymapRelPath);
      resolvedKeymap = resolved;

      fs.writeFileSync(resolvedKeymap, parsed.content, 'utf8');
      const { stdout: statusOut } = await runGit(['status', '--porcelain', '--', cfg.keymapRelPath], cfg.cloneDir);
      if (!statusOut) {
        return sendJson(res, 200, {
          ok: true,
          unchanged: true,
          branch: cfg.branch,
          repoUrl: cfg.repoUrl,
          actionsUrl: getActionsUrl(cfg.repoUrl),
        });
      }

      await runGit(['add', '--', cfg.keymapRelPath], cfg.cloneDir);
      await runGit(['commit', '-m', commitMessage], cfg.cloneDir);
      await runGit(['push', 'origin', cfg.branch], cfg.cloneDir);
      const { stdout: commitHash } = await runGit(['rev-parse', '--short', 'HEAD'], cfg.cloneDir);

      return sendJson(res, 200, {
        ok: true,
        unchanged: false,
        commitHash,
        commitMessage,
        branch: cfg.branch,
        repoUrl: cfg.repoUrl,
        keymapRelPath: cfg.keymapRelPath,
        actionsUrl: getActionsUrl(cfg.repoUrl),
      });
    } catch (err) {
      if (resolvedKeymap) {
        await runGit(['reset', '--hard', `origin/${cfg.branch}`], cfg.cloneDir).catch(() => {});
      }
      return sendJson(res, 500, { error: `Git commit/push failed: ${err.message}` });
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
});
