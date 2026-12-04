import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR, STATE_FILE_PATH } from './config.mjs';

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE_PATH)) {
      return JSON.parse(fs.readFileSync(STATE_FILE_PATH, 'utf8'));
    }
  } catch {
    // ignore corrupt state
  }
  return {};
}

function saveState(state) {
  fs.mkdirSync(path.dirname(STATE_FILE_PATH), { recursive: true });
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STATE_FILE_PATH, JSON.stringify(state, null, 2), { mode: 0o600 });
}

function generateAccessKey() {
  // Friendly 8-char uppercase alphanumeric code easy to type on mobile
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let out = '';
  for (let i = 0; i < 8; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return `${out.slice(0, 4)}-${out.slice(4)}`;
}

export class AccessGuard {
  constructor() {
    const state = loadState();
    let dirty = false;

    if (!state.cookieSecret) {
      state.cookieSecret = crypto.randomBytes(32).toString('hex');
      dirty = true;
    }
    if (!state.accessKey) {
      state.accessKey = process.env.ZEROGRAVITY_ACCESS_KEY || generateAccessKey();
      dirty = true;
    }
    if (dirty) saveState(state);

    this.cookieSecret = state.cookieSecret;
    this.accessKey = process.env.ZEROGRAVITY_ACCESS_KEY || state.accessKey;
  }

  rotateKey() {
    const state = loadState();
    this.accessKey = generateAccessKey();
    state.accessKey = this.accessKey;
    state.cookieSecret = crypto.randomBytes(32).toString('hex');
    this.cookieSecret = state.cookieSecret;
    saveState(state);
    return this.accessKey;
  }

  isRemoteRequest(req) {
    // Cloudflare Tunnel adds cf-ray / cf-connecting-ip / cf-visitor headers
    if (req.headers['cf-ray'] || req.headers['cf-connecting-ip'] || req.headers['cf-visitor']) {
      return true;
    }
    const host = String(req.headers.host || '').toLowerCase();
    if (host.includes('trycloudflare.com')) return true;

    const remote = String(req.socket?.remoteAddress || '');
    return !this.isLocalOrLanIp(remote);
  }

  isLoopbackRequest(req) {
    if (
      req.headers['cf-ray'] ||
      req.headers['cf-connecting-ip'] ||
      req.headers['x-zerogravity-forwarded-remote'] === '1'
    ) {
      return false;
    }
    const remote = String(req.socket?.remoteAddress || '');
    return remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
  }

  isLocalOrLanIp(rawIp) {
    const ip = rawIp.startsWith('::ffff:') ? rawIp.slice(7) : rawIp;
    if (ip === '127.0.0.1' || ip === '::1' || ip === '') return true;
    if (ip.startsWith('10.')) return true;
    if (ip.startsWith('192.168.')) return true;
    if (ip.startsWith('172.')) {
      const second = Number(ip.split('.')[1]);
      if (second >= 16 && second <= 31) return true;
    }
    if (ip.startsWith('169.254.') || ip.startsWith('fc') || ip.startsWith('fd') || ip.startsWith('fe80:')) {
      return true;
    }
    return false;
  }

  signSession() {
    const payload = `zg:${Date.now()}`;
    const sig = crypto.createHmac('sha256', this.cookieSecret).update(payload).digest('hex');
    return `${Buffer.from(payload).toString('base64url')}.${sig}`;
  }

  verifySession(token) {
    if (!token || typeof token !== 'string') return false;
    const [b64, sig] = token.split('.');
    if (!b64 || !sig) return false;
    try {
      const payload = Buffer.from(b64, 'base64url').toString('utf8');
      const expected = crypto.createHmac('sha256', this.cookieSecret).update(payload).digest('hex');
      const a = Buffer.from(sig, 'hex');
      const b = Buffer.from(expected, 'hex');
      if (a.length !== b.length) return false;
      return crypto.timingSafeEqual(a, b);
    } catch {
      return false;
    }
  }

  verifyKey(candidate) {
    if (!candidate || typeof candidate !== 'string') return false;
    const normA = candidate.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const normB = this.accessKey.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!normA || normA.length !== normB.length) return false;
    return crypto.timingSafeEqual(Buffer.from(normA), Buffer.from(normB));
  }

  parseCookies(req) {
    const raw = req.headers.cookie || '';
    const map = {};
    for (const part of raw.split(';')) {
      const idx = part.indexOf('=');
      if (idx === -1) continue;
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      if (k) map[k] = decodeURIComponent(v);
    }
    return map;
  }

  isAuthorized(req, urlObj = null) {
    if (!this.isRemoteRequest(req)) return true;
    const cookies = this.parseCookies(req);
    if (this.verifySession(cookies.zg_session)) return true;
    const headerToken = req.headers['x-zerogravity-token'];
    if (this.verifySession(headerToken)) return true;
    const headerKey = req.headers['x-zerogravity-key'];
    if (this.verifyKey(headerKey)) return true;
    const queryToken = urlObj?.searchParams?.get('t');
    if (queryToken && this.verifySession(queryToken)) return true;
    return false;
  }

  buildSetCookieHeader(req) {
    const token = this.signSession();
    const isSecure =
      Boolean(req.headers['cf-visitor']?.includes('https')) ||
      req.headers['x-forwarded-proto'] === 'https';
    const parts = [
      `zg_session=${encodeURIComponent(token)}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax',
      'Max-Age=2592000',
    ];
    if (isSecure) parts.push('Secure');
    return parts.join('; ');
  }
}

export function renderLockScreenHtml({ error = '' } = {}) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <title>ZeroGravity · Remote Access</title>
  <style>
    :root {
      color-scheme: light dark;
      --bg: #0c0d11;
      --card: #15171f;
      --border: rgba(255,255,255,0.1);
      --text: #f3f5f8;
      --muted: #9399a8;
      --accent: #7c8cff;
    }
    @media (prefers-color-scheme: light) {
      :root {
        --bg: #f5f6fa;
        --card: #ffffff;
        --border: rgba(15,23,42,0.1);
        --text: #11131a;
        --muted: #5c6375;
        --accent: #4f46e5;
      }
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-block-size: 100dvb;
      display: grid;
      place-items: center;
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif;
      padding: 1.5rem;
    }
    main {
      inline-size: min(100%, 24rem);
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 1.25rem;
      padding: 2rem 1.75rem;
      box-shadow: 0 20px 50px rgba(0,0,0,0.28);
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      font-size: 0.75rem;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--accent);
      margin-block-end: 0.75rem;
    }
    h1 { margin: 0 0 0.5rem; font-size: 1.45rem; letter-spacing: -0.02em; }
    p { margin: 0 0 1.25rem; color: var(--muted); font-size: 0.92rem; line-height: 1.45; }
    label { display: block; font-size: 0.8rem; font-weight: 600; margin-block-end: 0.4rem; }
    input {
      inline-size: 100%;
      padding: 0.8rem 0.9rem;
      border-radius: 0.75rem;
      border: 1px solid var(--border);
      background: transparent;
      color: var(--text);
      font-size: 1.05rem;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      margin-block-end: 0.9rem;
    }
    button {
      inline-size: 100%;
      padding: 0.8rem 1rem;
      border-radius: 0.75rem;
      border: 0;
      background: var(--accent);
      color: #fff;
      font-size: 0.95rem;
      font-weight: 600;
      cursor: pointer;
    }
    .err {
      margin-block-start: 0.85rem;
      font-size: 0.85rem;
      color: #f87171;
      min-block-size: 1.2em;
    }
  </style>
</head>
<body>
  <main>
    <div class="badge">● ZeroGravity · Cloudflare Tunnel</div>
    <h1>Enter Access Code</h1>
    <p>This ZeroGravity feed is private. Scan the remote QR code from your Mac or enter the 8-character access code.</p>
    <form id="login-form">
      <label for="key">Access Code</label>
      <input id="key" name="key" placeholder="XXXX-XXXX" autocomplete="one-time-code" autofocus required>
      <button type="submit">Unlock Feed</button>
      <div class="err" id="err" role="alert">${error}</div>
    </form>
  </main>
  <script>
    document.getElementById('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = document.getElementById('err');
      err.textContent = '';
      const key = document.getElementById('key').value;
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key })
      });
      if (res.ok) {
        location.replace('/');
      } else {
        err.textContent = 'Invalid access code. Check your Mac ZeroGravity panel.';
      }
    });
  </script>
</body>
</html>`;
}
