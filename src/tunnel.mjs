import { spawn } from 'node:child_process';
import EventEmitter from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR, STATE_FILE_PATH } from './config.mjs';

function findCloudflared() {
  for (const p of [
    '/opt/homebrew/bin/cloudflared',
    '/usr/local/bin/cloudflared',
    '/usr/bin/cloudflared',
  ]) {
    if (fs.existsSync(p)) return p;
  }
  return 'cloudflared';
}

function readStateFile() {
  try {
    if (fs.existsSync(STATE_FILE_PATH)) {
      return JSON.parse(fs.readFileSync(STATE_FILE_PATH, 'utf8'));
    }
  } catch {
    // ignore corrupt state
  }
  return {};
}

function writeStatePatch(patch) {
  try {
    const cur = readStateFile();
    const next = { ...cur, ...patch };
    fs.mkdirSync(path.dirname(STATE_FILE_PATH), { recursive: true });
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STATE_FILE_PATH, JSON.stringify(next, null, 2), { mode: 0o600 });
  } catch {
    // ignore
  }
}

export class CloudflareTunnelManager extends EventEmitter {
  constructor() {
    super();
    this.bin = findCloudflared();
    this.proc = null;
    this.desiredConfig = null; // { port, mode, token, publicUrl } when user wants tunnel persistent
    this.manualStop = false;
    this.reconnectTimer = null;
    this.healthyResetTimer = null;
    this.backoffMs = 2000;
    this.reconnectAttempts = 0;

    const saved = readStateFile().tunnelConfig || null;
    this.savedConfig = saved;

    this.state = {
      available: fs.existsSync(this.bin),
      status: 'stopped', // 'stopped' | 'starting' | 'running' | 'reconnecting' | 'error'
      mode: saved?.mode || 'quick', // 'quick' | 'named'
      url: saved?.mode === 'named' ? saved.publicUrl || '' : '',
      error: '',
      startedAt: null,
      persistent: Boolean(saved?.enabled),
      reconnectAttempts: 0,
    };
  }

  getStatus() {
    return { ...this.state };
  }

  getSavedConfig() {
    return this.savedConfig ? { ...this.savedConfig } : null;
  }

  setState(patch) {
    this.state = { ...this.state, ...patch };
    this.emit('change', this.getStatus());
  }

  persistConfig(cfg) {
    this.savedConfig = cfg;
    writeStatePatch({ tunnelConfig: cfg });
  }

  /**
   * Auto-restore a previously enabled tunnel when the server boots (or when env vars configure a named tunnel).
   */
  async autoStartIfEnabled(port) {
    const envToken = process.env.CLOUDFLARE_TUNNEL_TOKEN || '';
    const envUrl = process.env.CLOUDFLARE_PUBLIC_URL || '';
    if (envToken) {
      return this.start({
        port,
        mode: 'named',
        token: envToken,
        publicUrl: envUrl,
        persist: true,
      });
    }
    const saved = readStateFile().tunnelConfig;
    if (saved?.enabled) {
      return this.start({
        port,
        mode: saved.mode || 'quick',
        token: saved.token || '',
        publicUrl: saved.publicUrl || '',
        persist: false,
      });
    }
    return this.getStatus();
  }

  clearTimers() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.healthyResetTimer) {
      clearTimeout(this.healthyResetTimer);
      this.healthyResetTimer = null;
    }
  }

  scheduleReconnect(reason = '') {
    if (this.manualStop || !this.desiredConfig) return;
    this.clearTimers();
    this.reconnectAttempts += 1;
    const delay = this.backoffMs;
    this.backoffMs = Math.min(30000, Math.round(this.backoffMs * 1.8));
    this.setState({
      status: 'reconnecting',
      error: reason ? `${reason} — reconnecting in ${Math.round(delay / 1000)}s…` : `Reconnecting in ${Math.round(delay / 1000)}s…`,
      reconnectAttempts: this.reconnectAttempts,
    });
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.manualStop || !this.desiredConfig) return;
      this.spawnTunnel(this.desiredConfig).catch(() => {});
    }, delay);
    this.reconnectTimer.unref();
  }

  async start({ port, mode = 'quick', token = '', publicUrl = '', persist = true } = {}) {
    const useNamed = mode === 'named' || Boolean(token || process.env.CLOUDFLARE_TUNNEL_TOKEN);
    const resolvedToken = token || (useNamed ? this.savedConfig?.token || process.env.CLOUDFLARE_TUNNEL_TOKEN || '' : '');
    const resolvedPublicUrl = (
      publicUrl ||
      (useNamed ? this.savedConfig?.publicUrl || process.env.CLOUDFLARE_PUBLIC_URL || '' : '')
    ).replace(/\/+$/, '');

    if (
      this.proc &&
      (this.state.status === 'running' || this.state.status === 'starting') &&
      this.desiredConfig?.mode === (useNamed ? 'named' : 'quick') &&
      (!useNamed || this.desiredConfig?.token === resolvedToken)
    ) {
      return this.getStatus();
    }

    if (this.proc) {
      this.manualStop = true;
      try {
        this.proc.kill('SIGTERM');
      } catch {
        // ignore
      }
      this.proc = null;
    }

    this.clearTimers();
    this.manualStop = false;
    this.backoffMs = 2000;
    this.reconnectAttempts = 0;

    this.desiredConfig = {
      port,
      mode: useNamed ? 'named' : 'quick',
      token: resolvedToken,
      publicUrl: resolvedPublicUrl,
    };

    if (persist) {
      this.persistConfig({
        enabled: true,
        mode: this.desiredConfig.mode,
        token: useNamed ? resolvedToken : '',
        publicUrl: useNamed ? resolvedPublicUrl : '',
      });
    }

    return this.spawnTunnel(this.desiredConfig);
  }

  spawnTunnel({ port, mode, token, publicUrl }) {
    const useNamed = mode === 'named' && Boolean(token);
    const args = useNamed
      ? ['tunnel', '--no-autoupdate', '--grace-period', '5s', 'run', '--token', token]
      : ['tunnel', '--no-autoupdate', '--grace-period', '5s', '--url', `http://127.0.0.1:${port}`];

    this.setState({
      status: 'starting',
      mode: useNamed ? 'named' : 'quick',
      url: useNamed ? publicUrl : '',
      error: '',
      startedAt: Date.now(),
      persistent: true,
      reconnectAttempts: this.reconnectAttempts,
    });

    return new Promise((resolve) => {
      let settled = false;
      const settle = () => {
        if (!settled) {
          settled = true;
          resolve(this.getStatus());
        }
      };

      const timeout = setTimeout(() => {
        settle();
      }, 15000);

      let child;
      try {
        child = spawn(this.bin, args, {
          stdio: ['ignore', 'pipe', 'pipe'],
        });
      } catch (err) {
        clearTimeout(timeout);
        this.setState({
          status: 'error',
          error: `Failed to spawn cloudflared: ${err.message}`,
        });
        settle();
        this.scheduleReconnect('Spawn failed');
        return;
      }

      this.proc = child;

      const markHealthy = (resolvedUrl) => {
        this.setState({
          status: 'running',
          url: resolvedUrl || this.state.url,
          error: '',
          reconnectAttempts: 0,
        });
        clearTimeout(timeout);
        settle();
        if (this.healthyResetTimer) clearTimeout(this.healthyResetTimer);
        this.healthyResetTimer = setTimeout(() => {
          this.backoffMs = 2000;
          this.reconnectAttempts = 0;
        }, 30000);
        this.healthyResetTimer.unref();
      };

      const handleOutput = (chunk) => {
        if (this.proc !== child) return;
        const text = chunk.toString('utf8');
        // Match trycloudflare.com URL
        const match = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
        if (match) {
          markHealthy(match[0]);
          return;
        }
        // Match named tunnel registration
        if (useNamed && /Registered tunnel connection/i.test(text)) {
          markHealthy(publicUrl || this.state.url);
        }
      };

      child.stdout.on('data', handleOutput);
      child.stderr.on('data', handleOutput);

      child.on('error', (err) => {
        if (this.proc !== child) return;
        clearTimeout(timeout);
        this.proc = null;
        settle();
        if (!this.manualStop) {
          this.scheduleReconnect(err.message);
        }
      });

      child.on('exit', (code, signal) => {
        if (this.proc !== child) return;
        clearTimeout(timeout);
        this.proc = null;
        if (this.healthyResetTimer) {
          clearTimeout(this.healthyResetTimer);
          this.healthyResetTimer = null;
        }
        if (!this.manualStop && this.desiredConfig) {
          settle();
          this.scheduleReconnect(`cloudflared exited (${signal || `code ${code ?? 'unknown'}`})`);
        } else {
          this.setState({
            status: 'stopped',
            url: '',
            error: '',
            startedAt: null,
            persistent: false,
            reconnectAttempts: 0,
          });
          settle();
        }
      });
    });
  }

  /**
   * Stops tunnel. Pass `{ persistOff: false }` during server shutdown so persisted auto-start
   * preference survives reboots / launchd restarts!
   */
  stop({ persistOff = true } = {}) {
    this.manualStop = true;
    this.clearTimers();
    this.desiredConfig = null;
    if (persistOff) {
      const prev = this.savedConfig || {};
      this.persistConfig({
        ...prev,
        enabled: false,
      });
    }
    if (this.proc) {
      try {
        this.proc.kill('SIGTERM');
      } catch {
        // ignore
      }
      this.proc = null;
    }
    this.setState({
      status: 'stopped',
      url: '',
      error: '',
      startedAt: null,
      persistent: !persistOff && Boolean(this.savedConfig?.enabled),
      reconnectAttempts: 0,
    });
    return this.getStatus();
  }
}
