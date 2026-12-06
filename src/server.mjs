import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import { getAgentApiStatus, sendMessageToConversation } from './agent-bridge.mjs';
import { AccessGuard, renderLockScreenHtml } from './auth.mjs';
import { BRAIN_DIR, DATA_DIR, DEFAULT_HOST, DEFAULT_PORT, getLocalIps } from './config.mjs';
import { MediaIndexer } from './indexer.mjs';
import {
  copyImageToSystemClipboard,
  copyTextToSystemClipboard,
  revealPathInFileManager,
  saveMediaToDownloads,
  saveMediaWithDialog,
} from './native-actions.mjs';
import { ThumbnailService } from './thumbnails.mjs';
import { readConversationThread } from './transcript.mjs';
import { CloudflareTunnelManager } from './tunnel.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const WEB_HTML_PATH = path.join(PROJECT_ROOT, 'dist', 'web.html');
const LOGO_SVG_PATH = path.join(PROJECT_ROOT, 'ui', 'logo.svg');

const PWA_MANIFEST = JSON.stringify(
  {
    name: 'ZeroGravity',
    short_name: 'ZeroGravity',
    description: 'Live visual feed for Antigravity creations',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#131314',
    theme_color: '#131314',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any maskable',
      },
    ],
  },
  null,
  2,
);

const PWA_SW_JS = `
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {
  // Pass-through network handler enables PWA installability without caching stale streams
});
`.trim();

function readJsonBody(req, maxBytes = 65536) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function streamFileWithRange(req, res, filePath, mime, { immutable = true } = {}) {
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  const total = stat.size;
  const etag = `"${stat.size}-${Math.round(stat.mtimeMs)}"`;
  if (req.headers['if-none-match'] === etag && !req.headers.range) {
    res.writeHead(304, { ETag: etag });
    res.end();
    return;
  }

  const baseHeaders = {
    'Content-Type': mime,
    'Accept-Ranges': 'bytes',
    ETag: etag,
    'Cache-Control': immutable
      ? 'public, max-age=31536000, immutable'
      : 'public, max-age=60',
  };

  const range = req.headers.range;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!match) {
      res.writeHead(416, { 'Content-Range': `bytes */${total}` });
      res.end();
      return;
    }
    let start = match[1] === '' ? 0 : Number.parseInt(match[1], 10);
    let end = match[2] === '' ? total - 1 : Number.parseInt(match[2], 10);
    if (match[1] === '' && match[2] !== '') {
      // Suffix range: last N bytes
      start = Math.max(0, total - end);
      end = total - 1;
    }
    if (Number.isNaN(start) || Number.isNaN(end) || start > end || end >= total) {
      res.writeHead(416, { 'Content-Range': `bytes */${total}` });
      res.end();
      return;
    }
    res.writeHead(206, {
      ...baseHeaders,
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Content-Length': end - start + 1,
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, {
    ...baseHeaders,
    'Content-Length': total,
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
}

export class ZeroGravityServer {
  constructor({
    port = DEFAULT_PORT,
    host = DEFAULT_HOST,
    indexer = new MediaIndexer(),
    thumbs = new ThumbnailService(),
    tunnel = new CloudflareTunnelManager(),
    auth = new AccessGuard(),
  } = {}) {
    this.port = port;
    this.host = host;
    this.indexer = indexer;
    this.thumbs = thumbs;
    this.tunnel = tunnel;
    this.auth = auth;
    this.sseClients = new Set();
    this.lastSavedPaths = new Set();
    this.httpServer = null;
    this.heartbeatTimer = null;

    this.indexer.on('media:added', (item) => this.broadcast('media:added', item));
    this.indexer.on('media:updated', (item) => this.broadcast('media:updated', item));
    this.indexer.on('media:removed', (info) => this.broadcast('media:removed', info));
    this.indexer.on('comment:added', (payload) => this.broadcast('comment:added', payload));
    this.indexer.on('comment:updated', (comment) => this.broadcast('comment:updated', comment));
    this.indexer.on('comment:removed', (comment) => this.broadcast('comment:removed', comment));
    this.indexer.on('scan:complete', (stats) => this.broadcast('scan:complete', stats));
    this.tunnel.on('change', (status) => this.broadcast('tunnel:status', status));
  }

  broadcast(event, data) {
    if (this.sseClients.size === 0) return;
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of this.sseClients) {
      try {
        client.write(payload);
      } catch {
        this.sseClients.delete(client);
      }
    }
  }

  async start() {
    this.httpServer = http.createServer((req, res) => {
      this.handleRequest(req, res).catch((err) => {
        if (!res.headersSent) {
          sendJson(res, 500, { error: err?.message || 'Internal error' });
        }
      });
    });

    await new Promise((resolve, reject) => {
      const onErr = (err) => reject(err);
      this.httpServer.once('error', onErr);
      this.httpServer.listen(this.port, this.host, () => {
        this.httpServer.removeListener('error', onErr);
        const addr = this.httpServer.address();
        if (addr && typeof addr === 'object') {
          this.port = addr.port;
        }
        resolve();
      });
    });

    this.heartbeatTimer = setInterval(() => {
      for (const client of this.sseClients) {
        try {
          client.write(': ping\n\n');
        } catch {
          this.sseClients.delete(client);
        }
      }
    }, 20000);
    this.heartbeatTimer.unref();

    // Start watching immediately and run full delta scan asynchronously
    this.indexer.startWatching();
    this.indexer.fullScan().catch(() => {
      // keep running even if scan hits transient error
    });
    // Auto-restore persistent Cloudflare Tunnel if previously enabled (or env-configured)
    this.tunnel.autoStartIfEnabled(this.port).catch(() => {});

    return { port: this.port, host: this.host };
  }

  async stop() {
    // Preserve persisted tunnel preference across daemon/OS restarts
    this.tunnel.stop({ persistOff: false });
    this.indexer.stop();
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    for (const client of this.sseClients) {
      try {
        client.end();
      } catch {
        // ignore
      }
    }
    this.sseClients.clear();
    if (this.httpServer) {
      await new Promise((resolve) => this.httpServer.close(() => resolve()));
      this.httpServer = null;
    }
  }

  applyCors(req, res, urlObj = null) {
    // Allow local MCP App iframe AND authenticated remote MCP App iframes (Antigravity Remote on mobile)
    const isLocal = !this.auth.isRemoteRequest(req);
    const reqHeaders = String(req.headers['access-control-request-headers'] || '').toLowerCase();
    const isTokenPreflight =
      req.method === 'OPTIONS' &&
      (reqHeaders.includes('x-zerogravity-token') || reqHeaders.includes('x-zerogravity-key'));
    const hasValidAuth = !isLocal && this.auth.isAuthorized(req, urlObj);
    if (isLocal || isTokenPreflight || hasValidAuth) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, X-ZeroGravity-Key, X-ZeroGravity-Token',
      );
    }
  }

  async handleRequest(req, res) {
    const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
    const pathname = url.pathname;

    this.applyCors(req, res, url);

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    // Health check (always available locally; remotely requires auth token/cookie to confirm tunnel reachability)
    if (pathname === '/api/health') {
      if (this.auth.isRemoteRequest(req) && !this.auth.isAuthorized(req, url)) {
        sendJson(res, 401, { error: 'Authentication required' });
        return;
      }
      const isLocalMachine = this.auth.isLoopbackRequest(req);
      sendJson(res, 200, {
        ok: true,
        app: 'zerogravity',
        version: '0.1.0',
        port: this.port,
        pid: process.pid,
        isLocalMachine,
        tunnel: this.tunnel.getStatus(),
        agentApi: await getAgentApiStatus(),
        ...(isLocalMachine ? { authToken: this.auth.signSession() } : {}),
      });
      return;
    }

    // PWA metadata assets (public so mobile/desktop browsers can install cleanly)
    if (pathname === '/icon.svg') {
      res.writeHead(200, {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=86400',
      });
      res.end(fs.readFileSync(LOGO_SVG_PATH, 'utf8'));
      return;
    }

    if (pathname === '/manifest.webmanifest') {
      res.writeHead(200, {
        'Content-Type': 'application/manifest+json; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      });
      res.end(PWA_MANIFEST);
      return;
    }

    if (pathname === '/sw.js') {
      res.writeHead(200, {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Cache-Control': 'no-cache',
      });
      res.end(PWA_SW_JS);
      return;
    }

    // Remote auth login endpoint
    if (pathname === '/api/auth/login' && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (this.auth.verifyKey(body?.key)) {
        sendJson(
          res,
          200,
          { ok: true },
          { 'Set-Cookie': this.auth.buildSetCookieHeader(req) },
        );
      } else {
        sendJson(res, 401, { ok: false, error: 'Invalid access code' });
      }
      return;
    }

    // Magic QR login link (?key=XXXX-XXXX) on remote Cloudflare URL
    if (pathname === '/' && url.searchParams.has('key')) {
      const key = url.searchParams.get('key');
      if (this.auth.verifyKey(key)) {
        res.writeHead(302, {
          Location: '/',
          'Set-Cookie': this.auth.buildSetCookieHeader(req),
        });
        res.end();
        return;
      }
    }

    // Gate remote requests (Cloudflare Tunnel) behind access code / signed session token
    if (!this.auth.isAuthorized(req, url)) {
      if (pathname.startsWith('/api/') || pathname.startsWith('/media/') || pathname.startsWith('/thumb/')) {
        sendJson(res, 401, { error: 'Authentication required' });
      } else {
        res.writeHead(401, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(renderLockScreenHtml());
      }
      return;
    }

    // Main Web UI
    if (pathname === '/' || pathname === '/index.html') {
      if (!fs.existsSync(WEB_HTML_PATH)) {
        res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('ZeroGravity UI not built yet. Run `npm run build`.');
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-cache',
      });
      res.end(fs.readFileSync(WEB_HTML_PATH, 'utf8'));
      return;
    }

    // Project logo / favicon discovered from the project's workspace
    const projIconMatch = /^\/api\/project-icon\/(.+)$/.exec(pathname);
    if (projIconMatch && (req.method === 'GET' || req.method === 'HEAD')) {
      const projectName = decodeURIComponent(projIconMatch[1]);
      const icon = this.indexer.metadata.getProjectIcon(projectName);
      if (!icon || !fs.existsSync(icon.path)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      streamFileWithRange(req, res, icon.path, icon.mime, { immutable: false });
      return;
    }

    // Full conversation thread transcript + interleaved media
    const threadMatch = /^\/api\/conversations\/([a-zA-Z0-9-]+)\/thread$/.exec(pathname);
    if (threadMatch && req.method === 'GET') {
      const convId = threadMatch[1];
      this.indexer.metadata.refresh(false);
      if (url.searchParams.get('markSeen') === '1') {
        this.indexer.markThreadSeen(convId, { dismiss: false });
      }
      const thread = readConversationThread(convId, this.indexer);
      const agentApi = await getAgentApiStatus();
      sendJson(res, 200, {
        ...thread,
        canSendMessage: agentApi.available,
        agentApiMode: agentApi.mode,
      });
      return;
    }

    // Mark a conversation thread as seen / dismissed in Needs Attention
    const seenMatch = /^\/api\/conversations\/([a-zA-Z0-9-]+)\/seen$/.exec(pathname);
    if (seenMatch && req.method === 'POST') {
      const convId = seenMatch[1];
      const body = await readJsonBody(req);
      this.indexer.markThreadSeen(convId, { dismiss: Boolean(body?.dismiss) });
      this.broadcastSse('attention', { rootConversationId: convId, ts: Date.now() });
      sendJson(res, 200, { ok: true });
      return;
    }

    // Attention strip: completed & needs-input conversations
    if (pathname === '/api/attention' && req.method === 'GET') {
      const project = url.searchParams.get('project') || 'all';
      const data = this.indexer.getAttentionThreads({ project });
      sendJson(res, 200, { items: data.items, counts: data.counts });
      return;
    }

    if (pathname === '/api/attention/clear' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const cleared = this.indexer.markAllAttentionSeen({
        project: body?.project || 'all',
        dismiss: Boolean(body?.dismiss),
      });
      this.broadcastSse('attention', { cleared, ts: Date.now() });
      sendJson(res, 200, { ok: true, cleared });
      return;
    }

    // Send or queue a real user message into an existing Antigravity conversation
    const sendMsgMatch = /^\/api\/conversations\/([a-zA-Z0-9-]+)\/message$/.exec(pathname);
    if (sendMsgMatch && req.method === 'POST') {
      const convId = sendMsgMatch[1];
      const body = await readJsonBody(req);
      const text = String(body?.text || '').trim();
      if (!text) {
        sendJson(res, 400, { error: 'Message text is required' });
        return;
      }
      try {
        const out = await sendMessageToConversation(convId, text);
        // Optionally also log as a sent comment when tied to a specific media item
        if (body?.mediaId) {
          this.indexer.addComment(body.mediaId, {
            body: body?.rawNote ?? text,
            videoTimeSec: body?.videoTimeSec ?? null,
            attachments: Array.isArray(body?.attachments) ? body.attachments : [],
            status: 'sent',
          });
        }
        sendJson(res, 200, out);
      } catch (err) {
        sendJson(res, 503, { error: err?.message || 'Could not deliver message' });
      }
      return;
    }

    // Feed stats
    if (pathname === '/api/stats' && req.method === 'GET') {
      const bucketsParam = url.searchParams.get('buckets') || 'creations,steps,browser';
      const buckets = bucketsParam.split(',').map((s) => s.trim()).filter(Boolean);
      sendJson(res, 200, {
        ...this.indexer.getStats({ buckets }),
        isRemote: this.auth.isRemoteRequest(req),
        isLocalMachine: this.auth.isLoopbackRequest(req),
        tunnel: this.tunnel.getStatus(),
      });
      return;
    }

    // Feed items/posts
    if (pathname === '/api/feed' && req.method === 'GET') {
      const bucketsParam = url.searchParams.get('buckets') || 'creations,steps,browser';
      const buckets = bucketsParam.split(',').map((s) => s.trim()).filter(Boolean);
      const data = this.indexer.queryFeed({
        project: url.searchParams.get('project') || '',
        type: url.searchParams.get('type') || 'all',
        buckets,
        starred: url.searchParams.get('starred') === '1' || url.searchParams.get('starred') === 'true',
        search: url.searchParams.get('search') || '',
        conversationId: url.searchParams.get('conversationId') || '',
        grouped: url.searchParams.get('grouped') !== '0' && url.searchParams.get('grouped') !== 'false',
        includeStatus: url.searchParams.get('includeStatus') === '1',
        cursor: url.searchParams.get('cursor') || '',
        limit: Number(url.searchParams.get('limit') || 24),
      });
      sendJson(res, 200, data);
      return;
    }

    // Live SSE stream
    if (pathname === '/api/events' && req.method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      res.write(`event: connected\ndata: ${JSON.stringify({ ts: Date.now() })}\n\n`);
      this.sseClients.add(res);
      req.on('close', () => {
        this.sseClients.delete(res);
      });
      return;
    }

    // Network & Sharing info (Local, Wi-Fi QR, Cloudflare Tunnel QR)
    if (pathname === '/api/network' && req.method === 'GET') {
      const isRemote = this.auth.isRemoteRequest(req);
      const ips = getLocalIps();
      const primaryIp = ips[0]?.address || '127.0.0.1';
      const localUrl = `http://127.0.0.1:${this.port}`;
      const lanUrl = `http://${primaryIp}:${this.port}`;
      const lanQrSvg = await QRCode.toString(lanUrl, {
        type: 'svg',
        margin: 1,
        width: 180,
        color: { dark: '#0f172a', light: '#ffffff' },
      });

      const tunnelStatus = this.tunnel.getStatus();
      let tunnelMagicUrl = '';
      let tunnelQrSvg = '';
      if (tunnelStatus.url) {
        const sep = tunnelStatus.url.includes('?') ? '&' : '?';
        tunnelMagicUrl = `${tunnelStatus.url}${sep}key=${encodeURIComponent(this.auth.accessKey)}`;
        tunnelQrSvg = await QRCode.toString(tunnelMagicUrl, {
          type: 'svg',
          margin: 1,
          width: 180,
          color: { dark: '#0f172a', light: '#ffffff' },
        });
      }

      sendJson(res, 200, {
        port: this.port,
        isRemote,
        localUrl,
        lanUrl,
        lanIps: ips,
        lanQrSvg,
        tunnel: tunnelStatus,
        tunnelMagicUrl: isRemote ? '' : tunnelMagicUrl,
        tunnelQrSvg,
        accessKey: isRemote ? '••••-••••' : this.auth.accessKey,
      });
      return;
    }

    // Start / Stop Cloudflare Tunnel (local/LAN only)
    if (pathname === '/api/tunnel/start' && req.method === 'POST') {
      if (this.auth.isRemoteRequest(req)) {
        sendJson(res, 403, { error: 'Tunnel controls are local-only' });
        return;
      }
      const body = await readJsonBody(req);
      const status = await this.tunnel.start({
        port: this.port,
        mode: body?.mode || 'quick',
        token: body?.token || '',
        publicUrl: body?.publicUrl || '',
      });
      sendJson(res, 200, status);
      return;
    }

    if (pathname === '/api/tunnel/stop' && req.method === 'POST') {
      if (this.auth.isRemoteRequest(req)) {
        sendJson(res, 403, { error: 'Tunnel controls are local-only' });
        return;
      }
      const status = this.tunnel.stop();
      sendJson(res, 200, status);
      return;
    }

    if (pathname === '/api/auth/rotate' && req.method === 'POST') {
      if (this.auth.isRemoteRequest(req)) {
        sendJson(res, 403, { error: 'Key rotation is local-only' });
        return;
      }
      const accessKey = this.auth.rotateKey();
      sendJson(res, 200, { accessKey });
      return;
    }

    // Trigger manual rescan
    if (pathname === '/api/rescan' && req.method === 'POST') {
      this.indexer.fullScan().catch(() => {});
      sendJson(res, 202, { ok: true, scanning: true });
      return;
    }

    // Toggle star
    const starMatch = /^\/api\/media\/([a-f0-9]+)\/star$/.exec(pathname);
    if (starMatch && req.method === 'POST') {
      const body = await readJsonBody(req);
      const item = this.indexer.getById(starMatch[1]);
      if (!item) {
        sendJson(res, 404, { error: 'Media not found' });
        return;
      }
      const nextStar = typeof body?.starred === 'boolean' ? body.starred : !item.starred;
      const updated = this.indexer.setStarred(item.id, nextStar);
      sendJson(res, 200, updated);
      return;
    }

    // Copy text to local OS clipboard (loopback only — fallback for sandboxed plugin iframe)
    if (pathname === '/api/clipboard/text' && req.method === 'POST') {
      if (!this.auth.isLoopbackRequest(req)) {
        sendJson(res, 403, { error: 'Native clipboard is local-machine only' });
        return;
      }
      const body = await readJsonBody(req);
      const text = typeof body?.text === 'string' ? body.text : '';
      if (!text) {
        sendJson(res, 400, { error: 'Text is required' });
        return;
      }
      try {
        await copyTextToSystemClipboard(text);
        sendJson(res, 200, { ok: true });
      } catch (err) {
        sendJson(res, 500, { error: err?.message || 'Clipboard copy failed' });
      }
      return;
    }

    // Reveal a recently saved file in Finder (loopback only, allowlisted paths only)
    if (pathname === '/api/reveal-saved' && req.method === 'POST') {
      if (!this.auth.isLoopbackRequest(req)) {
        sendJson(res, 403, { error: 'Finder reveal is local-machine only' });
        return;
      }
      const body = await readJsonBody(req);
      const targetPath = typeof body?.path === 'string' ? body.path : '';
      if (!targetPath || !this.lastSavedPaths.has(targetPath) || !fs.existsSync(targetPath)) {
        sendJson(res, 404, { error: 'Saved file not found' });
        return;
      }
      revealPathInFileManager(targetPath);
      sendJson(res, 200, { ok: true });
      return;
    }

    // Copy full-resolution image to local OS clipboard (loopback only)
    const copyImgMatch = /^\/api\/media\/([a-f0-9]+)\/copy-image$/.exec(pathname);
    if (copyImgMatch && req.method === 'POST') {
      if (!this.auth.isLoopbackRequest(req)) {
        sendJson(res, 403, { error: 'Native clipboard is local-machine only' });
        return;
      }
      const item = this.indexer.getById(copyImgMatch[1]);
      if (!item || item.mediaType !== 'image' || !fs.existsSync(item.absPath)) {
        sendJson(res, 404, { error: 'Image not found' });
        return;
      }
      try {
        await copyImageToSystemClipboard(item.absPath);
        sendJson(res, 200, { ok: true, filename: item.filename });
      } catch (err) {
        sendJson(res, 500, { error: err?.message || 'Could not copy image' });
      }
      return;
    }

    // Save full-resolution media directly to ~/Downloads (loopback only)
    const saveDlMatch = /^\/api\/media\/([a-f0-9]+)\/save-downloads$/.exec(pathname);
    if (saveDlMatch && req.method === 'POST') {
      if (!this.auth.isLoopbackRequest(req)) {
        sendJson(res, 403, { error: 'Native save is local-machine only' });
        return;
      }
      const item = this.indexer.getById(saveDlMatch[1]);
      if (!item || !fs.existsSync(item.absPath)) {
        sendJson(res, 404, { error: 'Media file not found' });
        return;
      }
      try {
        const result = saveMediaToDownloads(item.absPath, item.filename);
        if (result.savedPath) {
          this.lastSavedPaths.add(result.savedPath);
          if (this.lastSavedPaths.size > 50) {
            const first = this.lastSavedPaths.values().next().value;
            this.lastSavedPaths.delete(first);
          }
        }
        sendJson(res, 200, result);
      } catch (err) {
        sendJson(res, 500, { error: err?.message || 'Could not save file' });
      }
      return;
    }

    // Save full-resolution media with native OS Save As dialog (loopback only)
    const saveAsMatch = /^\/api\/media\/([a-f0-9]+)\/save-as$/.exec(pathname);
    if (saveAsMatch && req.method === 'POST') {
      if (!this.auth.isLoopbackRequest(req)) {
        sendJson(res, 403, { error: 'Native save is local-machine only' });
        return;
      }
      const item = this.indexer.getById(saveAsMatch[1]);
      if (!item || !fs.existsSync(item.absPath)) {
        sendJson(res, 404, { error: 'Media file not found' });
        return;
      }
      try {
        const result = await saveMediaWithDialog(item.absPath, item.filename, item.mediaType);
        if (result.savedPath) {
          this.lastSavedPaths.add(result.savedPath);
          if (this.lastSavedPaths.size > 50) {
            const first = this.lastSavedPaths.values().next().value;
            this.lastSavedPaths.delete(first);
          }
        }
        sendJson(res, 200, result);
      } catch (err) {
        sendJson(res, 500, { error: err?.message || 'Could not save file' });
      }
      return;
    }

    // Reveal in Finder (macOS local machine only)
    const revealMatch = /^\/api\/media\/([a-f0-9]+)\/reveal$/.exec(pathname);
    if (revealMatch && req.method === 'POST') {
      if (!this.auth.isLoopbackRequest(req)) {
        sendJson(res, 403, { error: 'Finder reveal is local-machine only' });
        return;
      }
      const item = this.indexer.getById(revealMatch[1]);
      if (!item || !fs.existsSync(item.absPath)) {
        sendJson(res, 404, { error: 'File not found' });
        return;
      }
      execFile('/usr/bin/open', ['-R', item.absPath], () => {});
      sendJson(res, 200, { ok: true });
      return;
    }

    // Upload an image or file attachment for comments / thread messages
    if (pathname === '/api/uploads' && req.method === 'POST') {
      const body = await readJsonBody(req, 30 * 1024 * 1024);
      const rawB64 = String(body?.dataBase64 || '').trim();
      if (!rawB64) {
        sendJson(res, 400, { error: 'Attachment data is required' });
        return;
      }
      const cleanB64 = rawB64.includes(',') ? rawB64.slice(rawB64.indexOf(',') + 1) : rawB64;
      const buf = Buffer.from(cleanB64, 'base64');
      if (!buf.length || buf.length > 20 * 1024 * 1024) {
        sendJson(res, 400, { error: 'Attachment must be between 1 byte and 20 MB' });
        return;
      }
      const mime = String(body?.mime || 'application/octet-stream').trim().toLowerCase();
      const MIME_EXT = {
        'image/png': '.png',
        'image/jpeg': '.jpg',
        'image/webp': '.webp',
        'image/gif': '.gif',
        'image/svg+xml': '.svg',
        'image/avif': '.avif',
        'video/mp4': '.mp4',
        'video/webm': '.webm',
        'video/quicktime': '.mov',
        'audio/mpeg': '.mp3',
        'audio/wav': '.wav',
        'audio/ogg': '.ogg',
        'audio/mp4': '.m4a',
        'application/pdf': '.pdf',
        'text/plain': '.txt',
        'text/markdown': '.md',
        'application/json': '.json',
      };
      const origName = path.basename(String(body?.filename || '').trim() || 'attachment');
      let ext = path.extname(origName).toLowerCase();
      if (!ext || ext.length > 10) ext = MIME_EXT[mime] || '';
      const baseRaw = (ext && origName.toLowerCase().endsWith(ext)
        ? origName.slice(0, -ext.length)
        : origName
      )
        .replace(/[^a-zA-Z0-9._-]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 64) || 'file';
      const displayName = `${baseRaw}${ext}`;
      const stamp = `${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
      const safeName = `zg_${stamp}_${displayName}`;

      const convIdRaw = String(body?.conversationId || '').trim();
      const validConv =
        /^[a-zA-Z0-9-]+$/.test(convIdRaw) && fs.existsSync(path.join(BRAIN_DIR, convIdRaw));
      const scope = validConv ? convIdRaw : '_local';
      const destDir = validConv
        ? path.join(BRAIN_DIR, convIdRaw, '.user_uploaded')
        : path.join(DATA_DIR, 'uploads');
      fs.mkdirSync(destDir, { recursive: true });
      const absPath = path.join(destDir, safeName);
      fs.writeFileSync(absPath, buf);

      const urlPath = `/api/uploads/${encodeURIComponent(scope)}/${encodeURIComponent(safeName)}`;
      sendJson(res, 201, {
        ok: true,
        filename: displayName,
        safeName,
        mime,
        sizeBytes: buf.length,
        absPath,
        isImage: mime.startsWith('image/'),
        url: urlPath,
      });
      return;
    }

    // Serve uploaded attachments for comment/composer previews
    const uploadGetMatch = /^\/api\/uploads\/([a-zA-Z0-9_-]+)\/([^/]+)$/.exec(pathname);
    if (uploadGetMatch && (req.method === 'GET' || req.method === 'HEAD')) {
      const scope = uploadGetMatch[1];
      const safeName = decodeURIComponent(uploadGetMatch[2]);
      if (!safeName || safeName.includes('..') || safeName.includes('/') || safeName.includes('\\')) {
        res.writeHead(400);
        res.end('Invalid filename');
        return;
      }
      const baseDir =
        scope === '_local'
          ? path.join(DATA_DIR, 'uploads')
          : path.join(BRAIN_DIR, scope, '.user_uploaded');
      const fullPath = path.resolve(baseDir, safeName);
      if (!fullPath.startsWith(path.resolve(baseDir) + path.sep) || !fs.existsSync(fullPath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const EXT_MIME = {
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.webp': 'image/webp',
        '.gif': 'image/gif',
        '.svg': 'image/svg+xml',
        '.avif': 'image/avif',
        '.mp4': 'video/mp4',
        '.webm': 'video/webm',
        '.mov': 'video/quicktime',
        '.mp3': 'audio/mpeg',
        '.wav': 'audio/wav',
        '.pdf': 'application/pdf',
        '.txt': 'text/plain; charset=utf-8',
        '.md': 'text/markdown; charset=utf-8',
        '.json': 'application/json; charset=utf-8',
      };
      const ext = path.extname(fullPath).toLowerCase();
      streamFileWithRange(req, res, fullPath, EXT_MIME[ext] || 'application/octet-stream', {
        immutable: true,
      });
      return;
    }

    // Comments on a media item
    const commentsMatch = /^\/api\/media\/([a-f0-9]+)\/comments$/.exec(pathname);
    if (commentsMatch) {
      const mediaId = commentsMatch[1];
      if (req.method === 'GET') {
        sendJson(res, 200, { comments: this.indexer.listComments(mediaId) });
        return;
      }
      if (req.method === 'POST') {
        const body = await readJsonBody(req);
        const created = this.indexer.addComment(mediaId, {
          body: body?.body,
          videoTimeSec: body?.videoTimeSec ?? null,
          pinX: body?.pinX ?? null,
          pinY: body?.pinY ?? null,
          attachments: Array.isArray(body?.attachments) ? body.attachments : [],
          status: body?.status || 'open',
        });
        if (!created) {
          sendJson(res, 400, { error: 'Invalid media item or empty comment' });
          return;
        }
        sendJson(res, 201, { comment: created, item: this.indexer.getById(mediaId) });
        return;
      }
    }

    // Query comments across threads/projects (also used by MCP tools)
    if (pathname === '/api/comments' && req.method === 'GET') {
      const comments = this.indexer.queryComments({
        conversationId: url.searchParams.get('conversationId') || '',
        project: url.searchParams.get('project') || '',
        status: url.searchParams.get('status') || 'open',
        limit: Number(url.searchParams.get('limit') || 50),
      });
      sendJson(res, 200, { comments });
      return;
    }

    const commentStatusMatch = /^\/api\/comments\/([a-f0-9]+)\/(resolve|sent|reopen)$/.exec(pathname);
    if (commentStatusMatch && req.method === 'POST') {
      const nextStatus =
        commentStatusMatch[2] === 'resolve'
          ? 'resolved'
          : commentStatusMatch[2] === 'sent'
            ? 'sent'
            : 'open';
      const updated = this.indexer.setCommentStatus(commentStatusMatch[1], nextStatus);
      if (!updated) {
        sendJson(res, 404, { error: 'Comment not found' });
        return;
      }
      sendJson(res, 200, { comment: updated });
      return;
    }

    const commentDelMatch = /^\/api\/comments\/([a-f0-9]+)$/.exec(pathname);
    if (commentDelMatch && req.method === 'DELETE') {
      const ok = this.indexer.deleteComment(commentDelMatch[1]);
      if (!ok) {
        sendJson(res, 404, { error: 'Comment not found' });
        return;
      }
      sendJson(res, 200, { ok: true });
      return;
    }

    // Audio waveform peaks
    const waveMatch = /^\/api\/waveform\/([a-f0-9]+)$/.exec(pathname);
    if (waveMatch && req.method === 'GET') {
      const item = this.indexer.getById(waveMatch[1]);
      if (!item || item.mediaType !== 'audio') {
        sendJson(res, 404, { error: 'Audio not found' });
        return;
      }
      const wave = await this.thumbs.getWaveform(item);
      if (wave.durationSec && !item.durationSec) {
        this.indexer.updateDimensions(item.id, 0, 0, wave.durationSec);
      }
      sendJson(res, 200, wave, { 'Cache-Control': 'public, max-age=86400' });
      return;
    }

    // Cached thumbnail (images + video posters)
    const thumbMatch = /^\/thumb\/([a-f0-9]+)$/.exec(pathname);
    if (thumbMatch && (req.method === 'GET' || req.method === 'HEAD')) {
      const item = this.indexer.getById(thumbMatch[1]);
      if (!item || !fs.existsSync(item.absPath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      if (item.mediaType === 'video' && (!item.width || !item.durationSec)) {
        this.thumbs
          .probeAV(item.absPath)
          .then((p) => {
            if (p.width || p.durationSec) {
              this.indexer.updateDimensions(item.id, p.width, p.height, p.durationSec);
            }
          })
          .catch(() => {});
      }
      const thumbPath = await this.thumbs.getThumbnail(item);
      if (thumbPath) {
        streamFileWithRange(req, res, thumbPath, 'image/jpeg', { immutable: true });
      } else {
        streamFileWithRange(req, res, item.absPath, item.mime, { immutable: true });
      }
      return;
    }

    // Full-resolution media stream with HTTP Range support
    const mediaMatch = /^\/media\/([a-f0-9]+)$/.exec(pathname);
    if (mediaMatch && (req.method === 'GET' || req.method === 'HEAD')) {
      const item = this.indexer.getById(mediaMatch[1]);
      if (!item || !fs.existsSync(item.absPath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      if (url.searchParams.get('download') === '1') {
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="${item.filename.replace(/"/g, '')}"`,
        );
      }
      streamFileWithRange(req, res, item.absPath, item.mime, { immutable: true });
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
}
