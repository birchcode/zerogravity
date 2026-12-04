#!/usr/bin/env node
/**
 * ZeroGravity Sidecar Bridge
 * Runs as an official Antigravity Sidecar (which receives ANTIGRAVITY_LS_ADDRESS,
 * ANTIGRAVITY_CSRF_TOKEN, and `agentapi` on PATH) and exposes a localhost-only
 * authenticated relay so ZeroGravity can send/queue messages directly into any
 * Antigravity conversation.
 */
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { promisify } from 'node:util';
import { ANTIGRAVITY_DIR, STATE_FILE_PATH } from './config.mjs';

const execFileAsync = promisify(execFile);
const BRIDGE_PORT = Number(process.env.ZEROGRAVITY_BRIDGE_PORT || 4243);
const AGENTAPI_BIN = fs.existsSync(path.join(ANTIGRAVITY_DIR, 'bin', 'agentapi'))
  ? path.join(ANTIGRAVITY_DIR, 'bin', 'agentapi')
  : 'agentapi';

function getSharedSecret() {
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

function verifySecret(headerVal) {
  const secret = getSharedSecret();
  if (!secret || !headerVal) return false;
  const a = Buffer.from(String(headerVal));
  const b = Buffer.from(String(secret));
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (c) => {
      total += c.length;
      if (total > 131072) {
        reject(new Error('Body too large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  if (req.url === '/health' && req.method === 'GET') {
    const ready = Boolean(process.env.ANTIGRAVITY_LS_ADDRESS && process.env.ANTIGRAVITY_CSRF_TOKEN);
    sendJson(res, 200, { ok: true, ready, pid: process.pid });
    return;
  }

  if (req.url === '/send' && req.method === 'POST') {
    if (!verifySecret(req.headers['x-zerogravity-bridge-secret'])) {
      sendJson(res, 401, { error: 'Unauthorized' });
      return;
    }
    try {
      const { conversationId, text } = await readJson(req);
      if (!conversationId || !String(text || '').trim()) {
        sendJson(res, 400, { error: 'conversationId and text are required' });
        return;
      }
      const { stdout } = await execFileAsync(
        AGENTAPI_BIN,
        ['send-message', '--as-user', String(conversationId), String(text).trim()],
        { timeout: 15000, env: process.env },
      );
      let parsed = {};
      try {
        parsed = JSON.parse(stdout || '{}');
      } catch {
        parsed = { raw: stdout.trim() };
      }
      if (parsed?.error) {
        sendJson(res, 502, { error: parsed.error });
        return;
      }
      sendJson(res, 200, { ok: true, result: parsed });
    } catch (err) {
      sendJson(res, 500, { error: err?.message || 'Failed to send message' });
    }
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(BRIDGE_PORT, '127.0.0.1', () => {
  console.error(`[zerogravity-bridge] listening on 127.0.0.1:${BRIDGE_PORT}`);
});

const stop = () => {
  server.close(() => process.exit(0));
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
