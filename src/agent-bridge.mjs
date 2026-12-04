import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { promisify } from 'node:util';
import { ANTIGRAVITY_DIR, STATE_FILE_PATH } from './config.mjs';

const execFileAsync = promisify(execFile);

const AGENTAPI_BIN = path.join(ANTIGRAVITY_DIR, 'bin', 'agentapi');
const BRIDGE_PORT = Number(process.env.ZEROGRAVITY_BRIDGE_PORT || 4243);

function readSharedSecret() {
  try {
    if (fs.existsSync(STATE_FILE_PATH)) {
      const state = JSON.parse(fs.readFileSync(STATE_FILE_PATH, 'utf8'));
      if (state.cookieSecret) return state.cookieSecret;
    }
  } catch {
    // ignore
  }
  return '';
}

let cachedBridgeReady = false;
let lastBridgeProbeAt = 0;

export function probeBridgeHealth() {
  const now = Date.now();
  if (now - lastBridgeProbeAt < 3000) {
    return Promise.resolve(cachedBridgeReady);
  }
  lastBridgeProbeAt = now;

  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${BRIDGE_PORT}/health`, { timeout: 600 }, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          cachedBridgeReady = Boolean(parsed?.ok && parsed?.ready);
        } catch {
          cachedBridgeReady = false;
        }
        resolve(cachedBridgeReady);
      });
    });
    req.on('error', () => {
      cachedBridgeReady = false;
      resolve(false);
    });
    req.on('timeout', () => {
      req.destroy();
      cachedBridgeReady = false;
      resolve(false);
    });
  });
}

export async function getAgentApiStatus() {
  const binExists = fs.existsSync(AGENTAPI_BIN);
  const directReady = Boolean(
    binExists && process.env.ANTIGRAVITY_LS_ADDRESS && process.env.ANTIGRAVITY_CSRF_TOKEN,
  );
  if (directReady) {
    return { available: true, mode: 'direct', binExists, hasEnv: true };
  }
  const bridgeReady = await probeBridgeHealth();
  return {
    available: bridgeReady,
    mode: bridgeReady ? 'sidecar' : 'none',
    binExists,
    hasEnv: false,
    bridgeReady,
  };
}

/**
 * Sends or queues a user message directly into an existing Antigravity conversation
 * either directly via `agentapi send-message --as-user` or via the ZeroGravity Sidecar bridge.
 */
export async function sendMessageToConversation(conversationId, content) {
  const text = String(content || '').trim();
  if (!conversationId || !text) {
    throw new Error('Conversation ID and message text are required');
  }

  const status = await getAgentApiStatus();
  if (status.mode === 'direct') {
    const { stdout } = await execFileAsync(
      AGENTAPI_BIN,
      ['send-message', '--as-user', conversationId, text],
      { timeout: 15000, env: process.env },
    );
    let parsed = {};
    try {
      parsed = JSON.parse(stdout || '{}');
    } catch {
      parsed = { raw: stdout.trim() };
    }
    if (parsed?.error) throw new Error(parsed.error);
    return { ok: true, mode: 'direct', result: parsed };
  }

  if (status.mode === 'sidecar') {
    const secret = readSharedSecret();
    const res = await fetch(`http://127.0.0.1:${BRIDGE_PORT}/send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-zerogravity-bridge-secret': secret,
      },
      body: JSON.stringify({ conversationId, text }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.error) {
      throw new Error(data?.error || `Bridge error HTTP ${res.status}`);
    }
    return { ok: true, mode: 'sidecar', result: data.result };
  }

  throw new Error(
    'Live thread messaging needs the ZeroGravity Thread Bridge sidecar enabled in Antigravity.',
  );
}
