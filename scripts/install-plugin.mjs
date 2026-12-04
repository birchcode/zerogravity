import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const PLUGIN_DIR = path.join(os.homedir(), '.gemini', 'config', 'plugins', 'zerogravity');

const LOCAL_NODE = path.join(os.homedir(), '.local', 'bin', 'node');
const NODE_BIN = fs.existsSync(LOCAL_NODE) ? LOCAL_NODE : process.execPath;

const pluginJson = {
  name: 'zerogravity',
  displayName: 'ZeroGravity',
  version: '0.1.0',
  description:
    'Live social media feed of Antigravity generated images, videos, and audio — embedded in the sidebar and accessible over Local Wi-Fi or Cloudflare Tunnel.',
  logo: 'assets/logo.svg',
  suggestedPrompts: [
    'Open the ZeroGravity visual feed',
    'Show recent generated videos in ZeroGravity',
    'Check my ZeroGravity Wi-Fi and Cloudflare tunnel status',
  ],
};

const mcpConfig = {
  mcpServers: {
    zerogravity: {
      command: 'bash',
      args: ['${PLUGIN_ROOT}/bin/zerogravity-mcp', '--data-dir=${PLUGIN_DATA}'],
    },
  },
};

const launcherScript = `#!/usr/bin/env bash
set -euo pipefail
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:\${PATH:-}"
exec "${NODE_BIN}" "${PROJECT_ROOT}/src/mcp-server.mjs" "$@"
`;

const logoSvg = fs.readFileSync(path.join(PROJECT_ROOT, 'ui', 'logo.svg'), 'utf8');

const readmeMd = `# ZeroGravity

Live visual feed for everything Antigravity generates — images, videos, and audio — grouped by project and thread.

- **Sidebar App**: Click **ZeroGravity** in Antigravity's left sidebar (or open it in a conversation's side pane).
- **Local Wi-Fi**: Click **Share** inside ZeroGravity to scan the Wi-Fi QR code on your phone.
- **Cloudflare Tunnel**: Toggle a PIN-protected Quick Tunnel or connect your own Named Cloudflare Tunnel straight from the **Share** modal.
`;

fs.mkdirSync(path.join(PLUGIN_DIR, 'bin'), { recursive: true });
fs.mkdirSync(path.join(PLUGIN_DIR, 'assets'), { recursive: true });

fs.writeFileSync(path.join(PLUGIN_DIR, 'plugin.json'), `${JSON.stringify(pluginJson, null, 2)}\n`);
fs.writeFileSync(path.join(PLUGIN_DIR, 'mcp_config.json'), `${JSON.stringify(mcpConfig, null, 2)}\n`);
fs.writeFileSync(path.join(PLUGIN_DIR, 'assets', 'logo.svg'), logoSvg);
fs.writeFileSync(path.join(PLUGIN_DIR, 'README.md'), readmeMd);

const binPath = path.join(PLUGIN_DIR, 'bin', 'zerogravity-mcp');
fs.writeFileSync(binPath, launcherScript, { mode: 0o755 });
fs.chmodSync(binPath, 0o755);

// Official Antigravity Plugin Sidecar for live `agentapi send-message --as-user` delivery
const sidecarDir = path.join(PLUGIN_DIR, 'sidecars', 'thread-bridge');
fs.mkdirSync(sidecarDir, { recursive: true });
const sidecarJson = {
  display_name: 'ZeroGravity Thread Bridge',
  description: 'Allows ZeroGravity to send and queue messages directly into Antigravity conversations via agentapi.',
  command: NODE_BIN,
  args: [path.join(PROJECT_ROOT, 'src', 'sidecar-bridge.mjs')],
  restart_policy: 'always',
};
fs.writeFileSync(path.join(sidecarDir, 'sidecar.json'), `${JSON.stringify(sidecarJson, null, 2)}\n`);

console.log(`Installed ZeroGravity Antigravity plugin & sidecar to ${PLUGIN_DIR}`);
