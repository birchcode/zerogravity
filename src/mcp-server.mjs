#!/usr/bin/env node
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  RESOURCE_MIME_TYPE,
  registerAppResource,
  registerAppTool,
} from '@modelcontextprotocol/ext-apps/server';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { DEFAULT_HOST, DEFAULT_PORT, STATE_FILE_PATH, getLocalIps } from './config.mjs';
import { ZeroGravityServer } from './server.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const MCP_APP_HTML_PATH =
  process.env.ZEROGRAVITY_APP_HTML || path.join(PROJECT_ROOT, 'dist', 'mcp-app.html');

const APP_URI = 'ui://zerogravity/feed.html';

// Parse optional --data-dir flag before starting server
for (let i = 2; i < process.argv.length; i += 1) {
  const arg = process.argv[i];
  if (arg === '--data-dir' && process.argv[i + 1]) {
    process.env.ZEROGRAVITY_DATA_DIR = process.argv[i + 1];
    i += 1;
  } else if (arg.startsWith('--data-dir=')) {
    process.env.ZEROGRAVITY_DATA_DIR = arg.slice('--data-dir='.length);
  }
}

let activePort = DEFAULT_PORT;
let ownedServer = null;
let latestTunnelUrl = '';

function checkExistingServer(port) {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}/api/health`, { timeout: 1200 }, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          if (parsed?.ok && parsed?.app === 'zerogravity') {
            resolve(parsed);
            return;
          }
        } catch {
          // ignore
        }
        resolve(null);
      });
    });
    req.on('error', () => resolve(null));
    req.on('timeout', () => {
      req.destroy();
      resolve(null);
    });
  });
}

async function ensureCompanionServer() {
  const existing = await checkExistingServer(activePort);
  if (existing) {
    const port = existing.port || activePort;
    activePort = port;
    const lanIp = getLocalIps()[0]?.address || '127.0.0.1';
    if (existing.tunnel?.url) latestTunnelUrl = existing.tunnel.url;
    return {
      port,
      apiBase: `http://127.0.0.1:${port}`,
      lanUrl: `http://${lanIp}:${port}`,
      tunnel: existing.tunnel || null,
      authToken: existing.authToken || '',
      owned: Boolean(ownedServer),
    };
  }

  if (!ownedServer) {
    const server = new ZeroGravityServer({ port: activePort, host: DEFAULT_HOST });
    try {
      const started = await server.start();
      activePort = started.port;
      ownedServer = server;
    } catch (err) {
      if (err?.code === 'EADDRINUSE') {
        const retry = await checkExistingServer(activePort);
        if (retry) {
          const lanIp = getLocalIps()[0]?.address || '127.0.0.1';
          if (retry.tunnel?.url) latestTunnelUrl = retry.tunnel.url;
          return {
            port: activePort,
            apiBase: `http://127.0.0.1:${activePort}`,
            lanUrl: `http://${lanIp}:${activePort}`,
            tunnel: retry.tunnel || null,
            authToken: retry.authToken || '',
            owned: false,
          };
        }
        const fallback = new ZeroGravityServer({ port: 0, host: DEFAULT_HOST });
        const started = await fallback.start();
        activePort = started.port;
        ownedServer = fallback;
      } else {
        throw err;
      }
    }
  }

  const lanIp = getLocalIps()[0]?.address || '127.0.0.1';
  const tunnel = ownedServer?.tunnel?.getStatus() || null;
  if (tunnel?.url) latestTunnelUrl = tunnel.url;
  return {
    port: activePort,
    apiBase: `http://127.0.0.1:${activePort}`,
    lanUrl: `http://${lanIp}:${activePort}`,
    tunnel,
    authToken: ownedServer?.auth?.signSession() || '',
    owned: true,
  };
}

function getSavedTunnelOrigin() {
  const candidates = [latestTunnelUrl, process.env.CLOUDFLARE_PUBLIC_URL || ''];
  try {
    if (fs.existsSync(STATE_FILE_PATH)) {
      const st = JSON.parse(fs.readFileSync(STATE_FILE_PATH, 'utf8'));
      if (st?.tunnelConfig?.publicUrl) candidates.push(st.tunnelConfig.publicUrl);
    }
  } catch {
    // ignore
  }
  const origins = [];
  for (const raw of candidates) {
    if (!raw) continue;
    try {
      const u = new URL(raw);
      if (u.protocol === 'https:' || u.protocol === 'http:') {
        origins.push(u.origin);
      }
    } catch {
      // ignore invalid URL
    }
  }
  return origins;
}

function getUiCspMeta() {
  const origins = new Set([
    `http://127.0.0.1:${activePort}`,
    `http://localhost:${activePort}`,
    'https://*.trycloudflare.com',
    ...getSavedTunnelOrigin(),
  ]);
  const list = Array.from(origins);
  return {
    ui: {
      prefersBorder: false,
      csp: {
        resourceDomains: list,
        connectDomains: list,
      },
    },
  };
}

function readMcpAppHtml() {
  if (!fs.existsSync(MCP_APP_HTML_PATH)) {
    return '<!doctype html><html><body><p>ZeroGravity UI bundle missing. Run npm run build.</p></body></html>';
  }
  return fs.readFileSync(MCP_APP_HTML_PATH, 'utf8');
}

async function main() {
  // Boot or attach to the companion server upfront so activePort & CSP origins are known
  try {
    await ensureCompanionServer();
  } catch (err) {
    console.error('[zerogravity-mcp] Warning starting companion server:', err?.message || err);
  }

  const mcp = new McpServer(
    { name: 'zerogravity', version: '0.1.0' },
    { capabilities: { resources: {}, tools: {} } },
  );

  registerAppResource(
    mcp,
    'ZeroGravity Feed',
    APP_URI,
    {
      description: 'Live social media feed of Antigravity generated images, videos, and audio',
      _meta: getUiCspMeta(),
    },
    async () => {
      await ensureCompanionServer().catch(() => {});
      return {
        contents: [
          {
            uri: APP_URI,
            mimeType: RESOURCE_MIME_TYPE,
            text: readMcpAppHtml(),
            _meta: getUiCspMeta(),
          },
        ],
      };
    },
  );

  registerAppTool(
    mcp,
    'open_feed',
    {
      title: 'ZeroGravity',
      description:
        'Open the ZeroGravity live visual feed of Antigravity generated images, videos, and audio.',
      inputSchema: {
        project: z.string().optional().describe('Optional project name to pre-filter'),
        type: z
          .enum(['all', 'image', 'video', 'audio'])
          .optional()
          .describe('Optional media type filter'),
      },
      _meta: {
        ui: { resourceUri: APP_URI },
        'com.google.antigravity/ui': {
          entrypoints: [
            { type: 'global', title: 'ZeroGravity' },
            { type: 'aux_pane', title: 'ZeroGravity' },
          ],
        },
      },
    },
    async (args = {}) => {
      const info = await ensureCompanionServer();
      const tunnelLine = info.tunnel?.url ? ` · Cloudflare: ${info.tunnel.url}` : '';
      const tunnelUrl =
        info.tunnel?.status === 'running' && info.tunnel?.url ? info.tunnel.url : '';
      return {
        content: [
          {
            type: 'text',
            text: `ZeroGravity feed is live at ${info.apiBase} (Wi-Fi: ${info.lanUrl}${tunnelLine}).`,
          },
        ],
        structuredContent: {
          apiBase: info.apiBase,
          lanUrl: info.lanUrl,
          tunnel: info.tunnel,
          tunnelUrl,
          authToken: info.authToken || '',
          filter: {
            project: args?.project || 'all',
            type: args?.type || 'all',
          },
        },
      };
    },
  );

  // App-only RPC proxy: lets Antigravity Remote mobile app talk to the Mac's ZeroGravity server
  // over Antigravity's own encrypted RPC channel even without localhost or Cloudflare access!
  registerAppTool(
    mcp,
    'zg_rpc',
    {
      title: 'ZeroGravity API Proxy',
      description: 'Internal app-only JSON API proxy for remote MCP App views.',
      inputSchema: {
        method: z.enum(['GET', 'POST', 'DELETE']).optional(),
        path: z.string(),
        body: z.any().optional(),
      },
      _meta: {
        ui: { visibility: ['app'] },
      },
    },
    async ({ method = 'GET', path: reqPath, body } = {}) => {
      const info = await ensureCompanionServer();
      const cleanPath = String(reqPath || '');
      if (!cleanPath.startsWith('/api/') || cleanPath.includes('..')) {
        return {
          content: [{ type: 'text', text: 'Invalid API path' }],
          structuredContent: { ok: false, status: 400, error: 'Invalid API path' },
        };
      }
      const headers = {
        'X-ZeroGravity-Forwarded-Remote': '1',
      };
      const fetchOpts = { method, headers };
      if (body !== undefined && method !== 'GET') {
        headers['Content-Type'] = 'application/json';
        fetchOpts.body = typeof body === 'string' ? body : JSON.stringify(body);
      }
      try {
        const res = await fetch(`${info.apiBase}${cleanPath}`, fetchOpts);
        const text = await res.text();
        let data = null;
        try {
          data = text ? JSON.parse(text) : {};
        } catch {
          data = { raw: text };
        }
        return {
          content: [{ type: 'text', text: res.ok ? 'ok' : `HTTP ${res.status}` }],
          structuredContent: {
            ok: res.ok,
            status: res.status,
            data,
          },
        };
      } catch (err) {
        return {
          content: [{ type: 'text', text: err?.message || 'Proxy error' }],
          structuredContent: {
            ok: false,
            status: 502,
            error: err?.message || 'Proxy error',
          },
        };
      }
    },
  );

  // App-only asset proxy: streams thumbnails, project icons, and images as data URIs
  // over MCP RPC when Antigravity Remote mobile cannot directly reach localhost or a tunnel.
  registerAppTool(
    mcp,
    'zg_asset',
    {
      title: 'ZeroGravity Asset Proxy',
      description: 'Internal app-only binary asset proxy for remote MCP App views.',
      inputSchema: {
        path: z.string(),
        maxBytes: z.number().optional(),
      },
      _meta: {
        ui: { visibility: ['app'] },
      },
    },
    async ({ path: reqPath, maxBytes = 5 * 1024 * 1024 } = {}) => {
      const info = await ensureCompanionServer();
      const cleanPath = String(reqPath || '');
      const allowed =
        cleanPath.startsWith('/thumb/') ||
        cleanPath.startsWith('/media/') ||
        cleanPath.startsWith('/api/project-icon/') ||
        cleanPath.startsWith('/api/uploads/');
      if (!allowed || cleanPath.includes('..')) {
        return {
          content: [{ type: 'text', text: 'Invalid asset path' }],
          structuredContent: { ok: false, status: 400, error: 'Invalid asset path' },
        };
      }
      try {
        const res = await fetch(`${info.apiBase}${cleanPath}`, {
          headers: { 'X-ZeroGravity-Forwarded-Remote': '1' },
        });
        if (!res.ok) {
          return {
            content: [{ type: 'text', text: `HTTP ${res.status}` }],
            structuredContent: { ok: false, status: res.status },
          };
        }
        const mime = res.headers.get('content-type') || 'application/octet-stream';
        const contentLen = Number(res.headers.get('content-length') || 0);
        const cap = Math.min(Number(maxBytes) || 5 * 1024 * 1024, 6 * 1024 * 1024);
        if (contentLen > cap) {
          return {
            content: [{ type: 'text', text: 'Asset too large for RPC proxy' }],
            structuredContent: { ok: false, tooLarge: true, sizeBytes: contentLen, mime },
          };
        }
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length > cap) {
          return {
            content: [{ type: 'text', text: 'Asset too large for RPC proxy' }],
            structuredContent: { ok: false, tooLarge: true, sizeBytes: buf.length, mime },
          };
        }
        return {
          content: [{ type: 'text', text: 'ok' }],
          structuredContent: {
            ok: true,
            mime,
            sizeBytes: buf.length,
            base64: buf.toString('base64'),
          },
        };
      } catch (err) {
        return {
          content: [{ type: 'text', text: err?.message || 'Asset proxy error' }],
          structuredContent: { ok: false, status: 502, error: err?.message || 'Asset proxy error' },
        };
      }
    },
  );

  mcp.registerTool(
    'zerogravity_status',
    {
      title: 'ZeroGravity Status',
      description:
        'Get the ZeroGravity companion server status, Local Wi-Fi URL, and Cloudflare Tunnel state.',
    },
    async () => {
      const info = await ensureCompanionServer();
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                port: info.port,
                apiBase: info.apiBase,
                lanUrl: info.lanUrl,
                tunnel: info.tunnel,
                owned: info.owned,
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  mcp.registerTool(
    'get_comments',
    {
      title: 'Get ZeroGravity Comments',
      description:
        'Read user comments left on generated images, videos, and audio in ZeroGravity (including file paths and video timestamps) so you can address their feedback in this thread.',
      inputSchema: {
        conversationId: z.string().optional().describe('Filter to a specific Antigravity conversation ID'),
        project: z.string().optional().describe('Filter to a project name (e.g. hdm)'),
        status: z.enum(['open', 'sent', 'resolved', 'all']).optional().describe('Comment status filter (default: open)'),
      },
    },
    async (args = {}) => {
      const info = await ensureCompanionServer();
      const params = new URLSearchParams();
      if (args.conversationId) params.set('conversationId', args.conversationId);
      if (args.project) params.set('project', args.project);
      params.set('status', args.status || 'open');
      const res = await fetch(`${info.apiBase}/api/comments?${params.toString()}`);
      const data = await res.json();
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(data.comments || [], null, 2),
          },
        ],
      };
    },
  );

  mcp.registerTool(
    'resolve_comment',
    {
      title: 'Resolve ZeroGravity Comment',
      description: 'Mark a ZeroGravity media comment as resolved after addressing the feedback.',
      inputSchema: {
        commentId: z.string().describe('The comment ID returned by get_comments'),
      },
    },
    async ({ commentId }) => {
      const info = await ensureCompanionServer();
      const res = await fetch(`${info.apiBase}/api/comments/${encodeURIComponent(commentId)}/resolve`, {
        method: 'POST',
      });
      const data = await res.json();
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(data, null, 2),
          },
        ],
      };
    },
  );

  const transport = new StdioServerTransport();
  await mcp.connect(transport);

  const shutdown = async () => {
    if (ownedServer) {
      await ownedServer.stop().catch(() => {});
    }
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[zerogravity-mcp] Fatal:', err);
  process.exit(1);
});
