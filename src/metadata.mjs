import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SUMMARIES_DB_PATH } from './config.mjs';

const ICON_MIME = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

const ICON_SEARCH_DIRS = [
  'static',
  'public',
  'app',
  'src/app',
  'assets',
  'src/assets',
  '',
  'web/public',
  'client/public',
  'frontend/public',
];

const ICON_CANDIDATE_NAMES = [
  'apple-touch-icon.png',
  'apple-icon.png',
  'apple-icon.svg',
  'icon-512.png',
  'icon-192.png',
  'favicon.svg',
  'icon.svg',
  'favicon.png',
  'icon.png',
  'logo.svg',
  'logo.png',
  'favicon.webp',
  'logo.webp',
  'favicon.ico',
];

function resolveProjectIcon(workspacePath, projectName) {
  if (!workspacePath || !fs.existsSync(workspacePath)) return null;

  const baseName = String(projectName || '').split('/').pop()?.toLowerCase() || '';
  const names = baseName
    ? [
        `${baseName}-app-icon.png`,
        `${baseName}-app-icon.svg`,
        `${baseName}-icon.png`,
        `${baseName}-icon.svg`,
        ...ICON_CANDIDATE_NAMES,
      ]
    : ICON_CANDIDATE_NAMES;

  // 1. Check standard app icon & favicon locations
  for (const relDir of ICON_SEARCH_DIRS) {
    const dir = relDir ? path.join(workspacePath, relDir) : workspacePath;
    if (!fs.existsSync(dir)) continue;
    for (const file of names) {
      const full = path.join(dir, file);
      try {
        const st = fs.statSync(full);
        if (st.isFile() && st.size > 0 && st.size < 5 * 1024 * 1024) {
          const ext = path.extname(full).toLowerCase();
          return { path: full, mime: ICON_MIME[ext] || 'image/png', mtimeMs: Math.round(st.mtimeMs) };
        }
      } catch {
        // ignore
      }
    }
  }

  // 2. Fallback: inspect web manifest icons array (manifest.json / site.webmanifest)
  for (const relDir of ['public', 'static', '']) {
    for (const mf of ['manifest.webmanifest', 'manifest.json', 'site.webmanifest']) {
      const mfPath = relDir ? path.join(workspacePath, relDir, mf) : path.join(workspacePath, mf);
      if (!fs.existsSync(mfPath)) continue;
      try {
        const parsed = JSON.parse(fs.readFileSync(mfPath, 'utf8'));
        const icons = Array.isArray(parsed?.icons) ? parsed.icons : [];
        for (const ic of icons) {
          if (!ic?.src || typeof ic.src !== 'string') continue;
          const cleanSrc = ic.src.replace(/^\/+/, '');
          const candidate = relDir
            ? path.join(workspacePath, relDir, cleanSrc)
            : path.join(workspacePath, cleanSrc);
          if (fs.existsSync(candidate)) {
            const st = fs.statSync(candidate);
            const ext = path.extname(candidate).toLowerCase();
            if (st.isFile() && ICON_MIME[ext]) {
              return { path: candidate, mime: ICON_MIME[ext], mtimeMs: Math.round(st.mtimeMs) };
            }
          }
        }
      } catch {
        // ignore invalid manifest
      }
    }
  }

  return null;
}

function parseProjectName(workspaceUrisRaw, projectId) {
  let workspacePath = '';
  if (workspaceUrisRaw) {
    try {
      const uris = JSON.parse(workspaceUrisRaw);
      if (Array.isArray(uris) && uris.length > 0 && typeof uris[0] === 'string') {
        const uri = uris[0];
        workspacePath = uri.startsWith('file://')
          ? decodeURIComponent(uri.slice('file://'.length))
          : uri;
      }
    } catch {
      // Ignore malformed JSON
    }
  }

  if (workspacePath) {
    const clean = workspacePath.replace(/\/+$/, '');
    const parts = clean.split('/').filter(Boolean);
    const projectsIdx = parts.lastIndexOf('projects');
    if (projectsIdx >= 0 && parts.length > projectsIdx + 1) {
      // Preserve e.g. "hdm" or "hdm/remotion"
      const tail = parts.slice(projectsIdx + 1, projectsIdx + 3).join('/');
      return { projectName: tail, workspacePath: clean };
    }
    const scratchIdx = parts.lastIndexOf('scratch');
    if (scratchIdx >= 0 && parts.length > scratchIdx + 1) {
      return { projectName: parts[scratchIdx + 1], workspacePath: clean };
    }
    const base = path.basename(clean);
    if (base) return { projectName: base, workspacePath: clean };
  }

  if (projectId && projectId !== 'outside-of-project') {
    return { projectName: projectId.slice(0, 12), workspacePath: '' };
  }

  return { projectName: 'General', workspacePath: '' };
}

function cleanSnippet(text, maxLen = 220) {
  if (!text) return '';
  const single = String(text).replace(/\s+/g, ' ').trim();
  if (single.length <= maxLen) return single;
  return `${single.slice(0, maxLen - 1).trimEnd()}…`;
}

export class ConversationMetadataStore {
  constructor(dbPath = SUMMARIES_DB_PATH) {
    this.dbPath = dbPath;
    this.byId = new Map();
    this.iconCache = new Map(); // projectName -> { path, mime, mtimeMs } | null
    this.lastLoadedAt = 0;
  }

  refresh(force = false) {
    const now = Date.now();
    if (!force && now - this.lastLoadedAt < 5000 && this.byId.size > 0) {
      return false;
    }
    if (!fs.existsSync(this.dbPath)) {
      return false;
    }

    let db;
    try {
      db = new DatabaseSync(this.dbPath, { readOnly: true, timeout: 1500 });
      const rows = db
        .prepare(`
          SELECT
            conversation_id,
            title,
            preview,
            last_modified_time,
            workspace_uris,
            project_id,
            agent_name,
            parent_conversation_id,
            not_fully_idle,
            status
          FROM conversation_summaries
        `)
        .all();

      const rawMap = new Map();
      for (const row of rows) {
        rawMap.set(row.conversation_id, row);
      }

      const resolved = new Map();
      for (const row of rows) {
        // Walk up parent_conversation_id to find root conversation
        let root = row;
        const visited = new Set([row.conversation_id]);
        let hops = 0;
        while (root.parent_conversation_id && hops < 10) {
          const parent = rawMap.get(root.parent_conversation_id);
          if (!parent || visited.has(parent.conversation_id)) break;
          visited.add(parent.conversation_id);
          root = parent;
          hops += 1;
        }

        const isSubagent = root.conversation_id !== row.conversation_id;
        const { projectName, workspacePath } = parseProjectName(
          row.workspace_uris || root.workspace_uris,
          row.project_id || root.project_id,
        );

        const rootTitle =
          cleanSnippet(root.title, 100) ||
          cleanSnippet(root.preview, 80) ||
          `Thread ${root.conversation_id.slice(0, 8)}`;

        const ownTitle = cleanSnippet(row.title, 80);
        let subagentLabel = '';
        if (isSubagent) {
          subagentLabel = row.agent_name || (ownTitle && ownTitle !== rootTitle ? ownTitle : 'Subagent');
        } else if (row.agent_name) {
          subagentLabel = row.agent_name;
        }

        const isLive =
          Boolean(row.not_fully_idle) ||
          Boolean(root.not_fully_idle) ||
          row.status === 'RUN_STATE_RUNNING' ||
          root.status === 'RUN_STATE_RUNNING';

        resolved.set(row.conversation_id, {
          conversationId: row.conversation_id,
          rootConversationId: root.conversation_id,
          projectId: row.project_id || root.project_id || 'outside-of-project',
          isAntigravityProject:
            Boolean((row.project_id || root.project_id) && (row.project_id || root.project_id) !== 'outside-of-project'),
          projectName,
          workspacePath,
          threadTitle: rootTitle,
          threadPreview: cleanSnippet(root.preview || row.preview, 220),
          subagentLabel,
          isLive,
          status: row.status || root.status || '',
          lastModifiedTime: row.last_modified_time || '',
        });
      }

      this.byId = resolved;
      this.lastLoadedAt = now;
      return true;
    } catch (err) {
      // Keep previous cached metadata if DB is momentarily locked
      return false;
    } finally {
      if (db) {
        try {
          db.close();
        } catch {
          // ignore
        }
      }
    }
  }

  get(conversationId) {
    let meta = this.byId.get(conversationId);
    if (!meta) {
      this.refresh(false);
      meta = this.byId.get(conversationId);
    }
    if (meta) return meta;

    return {
      conversationId,
      rootConversationId: conversationId,
      projectName: 'General',
      workspacePath: '',
      threadTitle: `Thread ${conversationId.slice(0, 8)}`,
      threadPreview: '',
      subagentLabel: '',
      isLive: false,
      lastModifiedTime: '',
    };
  }

  getLiveRootIds() {
    const live = new Set();
    for (const meta of this.byId.values()) {
      if (meta.isLive) live.add(meta.rootConversationId);
    }
    return live;
  }

  /**
   * Returns recent top-level conversations sorted by lastModifiedTime DESC.
   */
  getRecentRootConversations({ project = 'all', maxAgeMs = 3 * 24 * 60 * 60 * 1000, limit = 40 } = {}) {
    this.refresh(false);
    const now = Date.now();
    const list = [];
    for (const meta of this.byId.values()) {
      if (meta.conversationId !== meta.rootConversationId) continue;
      if (project && project !== 'all' && meta.projectName !== project) continue;
      const lastModMs = meta.lastModifiedTime ? Date.parse(meta.lastModifiedTime) : 0;
      if (!Number.isFinite(lastModMs) || lastModMs <= 0) continue;
      if (maxAgeMs > 0 && now - lastModMs > maxAgeMs) continue;
      list.push({ ...meta, lastModMs });
    }
    list.sort((a, b) => b.lastModMs - a.lastModMs);
    return list.slice(0, limit);
  }

  getProjectIcon(projectName) {
    if (this.iconCache.has(projectName)) {
      return this.iconCache.get(projectName);
    }
    this.refresh(false);
    let workspacePath = '';
    for (const meta of this.byId.values()) {
      if (meta.projectName === projectName && meta.workspacePath) {
        workspacePath = meta.workspacePath;
        break;
      }
    }
    const found = resolveProjectIcon(workspacePath, projectName);
    this.iconCache.set(projectName, found);
    return found;
  }

  /**
   * Returns all known projects from Antigravity's conversation_summaries.db
   * (including active Antigravity projects that don't have brain media yet).
   */
  getKnownProjects() {
    this.refresh(false);
    const byName = new Map();
    for (const meta of this.byId.values()) {
      // Only count top-level conversations for conversationCount
      const isRoot = meta.conversationId === meta.rootConversationId;
      const existing = byName.get(meta.projectName) || {
        name: meta.projectName,
        workspacePath: meta.workspacePath || '',
        isAntigravityProject: false,
        conversationCount: 0,
        isLive: false,
        latestMs: 0,
      };
      if (!existing.workspacePath && meta.workspacePath) existing.workspacePath = meta.workspacePath;
      if (meta.isAntigravityProject) existing.isAntigravityProject = true;
      if (isRoot) existing.conversationCount += 1;
      if (meta.isLive) existing.isLive = true;
      const ts = meta.lastModifiedTime ? Date.parse(meta.lastModifiedTime) : 0;
      if (Number.isFinite(ts) && ts > existing.latestMs) existing.latestMs = ts;
      byName.set(meta.projectName, existing);
    }
    for (const [name, info] of byName.entries()) {
      const icon = this.getProjectIcon(name);
      info.hasIcon = Boolean(icon);
      info.iconVersion = icon?.mtimeMs || 0;
    }
    return byName;
  }
}
