import os from 'node:os';
import path from 'node:path';

export const ANTIGRAVITY_DIR =
  process.env.ZEROGRAVITY_AGY_DIR || path.join(os.homedir(), '.gemini', 'antigravity');

export const BRAIN_DIR = path.join(ANTIGRAVITY_DIR, 'brain');
export const SUMMARIES_DB_PATH = path.join(ANTIGRAVITY_DIR, 'conversation_summaries.db');

function parseArgDataDir() {
  for (let i = 2; i < process.argv.length; i += 1) {
    const arg = process.argv[i];
    if (arg === '--data-dir' && process.argv[i + 1]) return process.argv[i + 1];
    if (arg.startsWith('--data-dir=')) return arg.slice('--data-dir='.length);
  }
  return '';
}

export const DATA_DIR =
  parseArgDataDir() ||
  process.env.ZEROGRAVITY_DATA_DIR ||
  path.join(ANTIGRAVITY_DIR, 'plugin_data', 'zerogravity');

export const INDEX_DB_PATH = path.join(DATA_DIR, 'zerogravity.db');
export const THUMB_DIR = path.join(DATA_DIR, 'thumbs');
export const STATE_FILE_PATH = path.join(DATA_DIR, 'state.json');

export const DEFAULT_PORT = Number(process.env.ZEROGRAVITY_PORT || 4242);
export const DEFAULT_HOST = process.env.ZEROGRAVITY_HOST || '0.0.0.0';

export const MEDIA_EXT_MAP = {
  // Images
  '.png': { type: 'image', mime: 'image/png' },
  '.jpg': { type: 'image', mime: 'image/jpeg' },
  '.jpeg': { type: 'image', mime: 'image/jpeg' },
  '.webp': { type: 'image', mime: 'image/webp' },
  '.gif': { type: 'image', mime: 'image/gif' },
  '.svg': { type: 'image', mime: 'image/svg+xml' },
  '.avif': { type: 'image', mime: 'image/avif' },
  // Video
  '.mp4': { type: 'video', mime: 'video/mp4' },
  '.webm': { type: 'video', mime: 'video/webm' },
  '.mov': { type: 'video', mime: 'video/quicktime' },
  '.m4v': { type: 'video', mime: 'video/x-m4v' },
  // Audio
  '.mp3': { type: 'audio', mime: 'audio/mpeg' },
  '.wav': { type: 'audio', mime: 'audio/wav' },
  '.ogg': { type: 'audio', mime: 'audio/ogg' },
  '.m4a': { type: 'audio', mime: 'audio/mp4' },
  '.flac': { type: 'audio', mime: 'audio/flac' },
  '.aac': { type: 'audio', mime: 'audio/aac' },
  '.opus': { type: 'audio', mime: 'audio/opus' },
};

export const IGNORED_DIR_NAMES = new Set([
  'node_modules',
  '.git',
  '__pycache__',
  '.venv',
  'dist',
  '.next',
]);

export function getMediaInfo(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const info = MEDIA_EXT_MAP[ext];
  if (!info) return null;
  return { ext, ...info };
}

/**
 * Classifies a path relative to ~/.gemini/antigravity/brain into:
 * - conversationId
 * - sourceBucket: 'creations' | 'browser' | 'steps' | 'uploads'
 * - folderLabel: human-readable grouping folder
 */
export function classifyBrainRelPath(relPath) {
  const normalized = relPath.split(path.sep).join('/');
  const parts = normalized.split('/').filter(Boolean);
  if (parts.length < 2) return null;

  const conversationId = parts[0];
  const rest = parts.slice(1);
  const filename = rest[rest.length - 1];

  // Skip macOS AppleDouble / hidden dotfiles
  if (filename.startsWith('.') || filename.startsWith('._')) return null;

  if (rest.includes('.user_uploaded')) {
    return {
      conversationId,
      sourceBucket: 'uploads',
      folderLabel: 'Uploads',
      filename,
    };
  }

  if (rest.includes('.system_generated')) {
    return {
      conversationId,
      sourceBucket: 'steps',
      folderLabel: 'Step Media',
      filename,
    };
  }

  if (rest.includes('browser_sandbox') || rest.includes('browser_evidence')) {
    const isEvidence = rest.includes('browser_evidence');
    return {
      conversationId,
      sourceBucket: 'browser',
      folderLabel: isEvidence ? 'Browser Evidence' : 'Browser Captures',
      filename,
    };
  }

  // High-signal agent creations: root artifacts, scratch outputs, and named artifact folders
  if (rest.length === 1) {
    return {
      conversationId,
      sourceBucket: 'creations',
      folderLabel: 'Artifacts',
      filename,
    };
  }

  if (rest[0] === 'scratch') {
    const sub = rest.length > 2 ? `scratch/${rest[1]}` : 'scratch';
    return {
      conversationId,
      sourceBucket: 'creations',
      folderLabel: sub,
      filename,
    };
  }

  return {
    conversationId,
    sourceBucket: 'creations',
    folderLabel: rest[0],
    filename,
  };
}

export function getLocalIps() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push({ iface: name, address: net.address });
      }
    }
  }
  // Prefer en0 / Wi-Fi first on macOS
  ips.sort((a, b) => {
    const score = (i) => (i.iface === 'en0' ? 0 : i.iface.startsWith('en') ? 1 : 2);
    return score(a) - score(b);
  });
  return ips;
}
