import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(os.homedir(), '.gemini', 'antigravity', 'plugin_data', 'zerogravity');
const LAUNCH_AGENTS_DIR = path.join(os.homedir(), 'Library', 'LaunchAgents');
const LABEL = 'com.zerogravity.server';
const PLIST_PATH = path.join(LAUNCH_AGENTS_DIR, `${LABEL}.plist`);
const LOG_PATH = path.join(DATA_DIR, 'server.log');

const LOCAL_NODE = path.join(os.homedir(), '.local', 'bin', 'node');
const NODE_BIN = fs.existsSync(LOCAL_NODE) ? LOCAL_NODE : process.execPath;

const plistXml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${LABEL}</string>

  <key>ProgramArguments</key>
  <array>
    <string>${NODE_BIN}</string>
    <string>${path.join(PROJECT_ROOT, 'src', 'cli.mjs')}</string>
    <string>--data-dir=${DATA_DIR}</string>
  </array>

  <key>WorkingDirectory</key>
  <string>${PROJECT_ROOT}</string>

  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key>
    <string>${path.join(os.homedir(), '.local', 'bin')}:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string>
    <key>HOME</key>
    <string>${os.homedir()}</string>
  </dict>

  <key>RunAtLoad</key>
  <true/>

  <key>KeepAlive</key>
  <true/>

  <key>ThrottleInterval</key>
  <integer>5</integer>

  <key>StandardOutPath</key>
  <string>${LOG_PATH}</string>

  <key>StandardErrorPath</key>
  <string>${LOG_PATH}</string>
</dict>
</plist>
`;

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(LAUNCH_AGENTS_DIR, { recursive: true });
fs.writeFileSync(PLIST_PATH, plistXml, { mode: 0o644 });

console.log(`Wrote LaunchAgent plist: ${PLIST_PATH}`);
console.log(`Log file: ${LOG_PATH}`);
