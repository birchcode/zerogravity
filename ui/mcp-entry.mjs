import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';
import { z } from 'zod';
import { mountZeroGravity } from './app.mjs';

const app = new App({ name: 'ZeroGravity', version: '0.1.0' }, {});

let controller = null;
let mountPromise = null;
let latestHostTheme = null;
let toolResultPayload = null;
let connectedToHost = false;

function syncHostTheme(ctx) {
  if (!ctx) return;
  if (ctx.theme) {
    latestHostTheme = ctx.theme;
    applyDocumentTheme(ctx.theme);
    if (controller) controller.setHostTheme(ctx.theme);
  }
  if (ctx.styles?.variables) {
    applyHostStyleVariables(ctx.styles.variables);
  }
}

async function probeHttp(baseUrl, authToken = '', timeoutMs = 1200) {
  if (!baseUrl) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const headers = authToken ? { 'X-ZeroGravity-Token': authToken } : {};
    const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/api/health`, {
      headers,
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.ok && data?.app === 'zerogravity' ? data : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function createMcpTransport() {
  return {
    async rpc({ method = 'GET', path, body } = {}) {
      const result = await app.callServerTool({
        name: 'zg_rpc',
        arguments: { method, path, ...(body !== undefined ? { body } : {}) },
      });
      const sc = result?.structuredContent || {};
      if (!sc.ok) {
        const msg = sc.data?.error || sc.error || `HTTP ${sc.status || 502}`;
        throw new Error(msg);
      }
      return sc.data;
    },
    async asset(path, maxBytes = 5 * 1024 * 1024) {
      const result = await app.callServerTool({
        name: 'zg_asset',
        arguments: { path, maxBytes },
      });
      const sc = result?.structuredContent || {};
      if (!sc.ok || !sc.base64) {
        return { ok: false, tooLarge: Boolean(sc.tooLarge), mime: sc.mime || '' };
      }
      const bin = atob(sc.base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
      const blob = new Blob([bytes], { type: sc.mime || 'application/octet-stream' });
      return { ok: true, blob, mime: sc.mime || 'application/octet-stream' };
    },
  };
}

async function resolveTransport(payload = {}) {
  const localBase = (payload.apiBase || 'http://127.0.0.1:4242').replace(/\/+$/, '');
  const tunnelUrl = (payload.tunnelUrl || payload.tunnel?.url || '').replace(/\/+$/, '');
  const authToken = payload.authToken || '';

  // 1. Desktop Mac: loopback companion server responds in ~2ms
  const localOk = await probeHttp(localBase, '', 900);
  if (localOk) {
    return { apiBase: localBase, authToken: '', mcpTransport: null };
  }

  // 2. Remote mobile (Antigravity Remote) with persistent Cloudflare Tunnel:
  //    direct HTTPS streaming gives instant thumbnails, 206 video seek, and live SSE!
  if (tunnelUrl && authToken) {
    const tunnelOk = await probeHttp(tunnelUrl, authToken, 2800);
    if (tunnelOk) {
      return { apiBase: tunnelUrl, authToken, mcpTransport: null };
    }
  }

  // 3. Ultimate fallback: proxy over Antigravity Remote's built-in MCP serverTools RPC!
  const caps = app.getHostCapabilities() || {};
  if (connectedToHost && caps.serverTools !== false) {
    try {
      const mcpTransport = createMcpTransport();
      const health = await mcpTransport.rpc({ method: 'GET', path: '/api/health' });
      if (health?.ok) {
        // If tunnel came online after open_feed ran, upgrade to direct HTTPS if reachable
        const liveTunnel =
          health.tunnel?.status === 'running' && health.tunnel?.url
            ? health.tunnel.url.replace(/\/+$/, '')
            : '';
        if (liveTunnel && authToken) {
          const retryTunnel = await probeHttp(liveTunnel, authToken, 2200);
          if (retryTunnel) {
            return { apiBase: liveTunnel, authToken, mcpTransport: null };
          }
        }
        return { apiBase: '', authToken: '', mcpTransport };
      }
    } catch {
      // fall through to localBase
    }
  }

  return { apiBase: localBase, authToken: '', mcpTransport: null };
}

async function mountOnce(payload = {}) {
  if (controller) {
    if (payload.filter) controller.applyFilter(payload.filter);
    return;
  }
  if (mountPromise) return mountPromise;

  mountPromise = (async () => {
    const transport = await resolveTransport(payload);
    const caps = app.getHostCapabilities() || {};
    const canOpenFileInAuxPane = Boolean(caps.message || caps.updateModelContext);
    const canSendToThread = Boolean(caps.message);

    controller = mountZeroGravity(document.getElementById('root'), {
      apiBase: transport.apiBase,
      authToken: transport.authToken,
      mcpTransport: transport.mcpTransport,
      initialFilter: payload.filter,
      hostBridge: {
        canOpenFileInAuxPane,
        canSendToThread,
        async sendToThread(text) {
          await app.sendMessage({
            role: 'user',
            content: [{ type: 'text', text }],
          });
        },
        async openFileInAuxPane(absPath) {
          try {
            await app.request(
              {
                method: 'com.google.antigravity/toggle-aux-pane',
                params: { tabType: 'fileView', uri: `file://${absPath}` },
              },
              z.object({ isError: z.boolean().optional() }).passthrough(),
            );
          } catch {
            // Ignore on global view or hosts without toggle-aux-pane
          }
        },
      },
    });

    if (latestHostTheme) controller.setHostTheme(latestHostTheme);
  })();

  return mountPromise;
}

app.ontoolinput = () => {};
app.ontoolresult = (result) => {
  toolResultPayload = result?.structuredContent || {};
  mountOnce(toolResultPayload);
};
app.onhostcontextchanged = (ctx) => {
  syncHostTheme(ctx);
};

async function boot() {
  try {
    await app.connect();
    connectedToHost = true;
    syncHostTheme(app.getHostContext());
  } catch {
    // Allow fallback mount if opened outside MCP host
  }
  // Wait briefly for open_feed structuredContent (tunnelUrl + authToken), then mount anyway
  setTimeout(() => {
    if (!controller && !mountPromise) {
      mountOnce(toolResultPayload || { apiBase: 'http://127.0.0.1:4242' });
    }
  }, 450);
}

boot();
