import crypto from 'node:crypto';
import EventEmitter from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  BRAIN_DIR,
  DATA_DIR,
  IGNORED_DIR_NAMES,
  INDEX_DB_PATH,
  classifyBrainRelPath,
  getMediaInfo,
} from './config.mjs';
import { ConversationMetadataStore } from './metadata.mjs';
import { probeImageDimensionsSync } from './thumbnails.mjs';
import { extractPostNote, extractThreadAttentionSummary } from './transcript.mjs';

function makeId(relPath) {
  return crypto.createHash('sha1').update(relPath).digest('hex').slice(0, 16);
}

const GROUP_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_CAROUSEL_SLIDES = 20;

export class MediaIndexer extends EventEmitter {
  constructor({
    brainDir = BRAIN_DIR,
    indexDbPath = INDEX_DB_PATH,
    metadataStore = new ConversationMetadataStore(),
  } = {}) {
    super();
    this.brainDir = brainDir;
    this.indexDbPath = indexDbPath;
    this.metadata = metadataStore;

    fs.mkdirSync(path.dirname(this.indexDbPath), { recursive: true });
    fs.mkdirSync(DATA_DIR, { recursive: true });

    this.db = new DatabaseSync(this.indexDbPath);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;
      PRAGMA temp_store = MEMORY;

      CREATE TABLE IF NOT EXISTS media (
        id TEXT PRIMARY KEY,
        rel_path TEXT UNIQUE NOT NULL,
        abs_path TEXT NOT NULL,
        conversation_id TEXT NOT NULL,
        root_conversation_id TEXT NOT NULL,
        project_name TEXT NOT NULL,
        thread_title TEXT NOT NULL,
        thread_preview TEXT NOT NULL DEFAULT '',
        subagent_label TEXT NOT NULL DEFAULT '',
        media_type TEXT NOT NULL,
        ext TEXT NOT NULL,
        mime TEXT NOT NULL,
        source_bucket TEXT NOT NULL,
        folder_label TEXT NOT NULL,
        filename TEXT NOT NULL,
        size_bytes INTEGER NOT NULL,
        mtime_ms INTEGER NOT NULL,
        width INTEGER NOT NULL DEFAULT 0,
        height INTEGER NOT NULL DEFAULT 0,
        duration_sec REAL NOT NULL DEFAULT 0,
        starred INTEGER NOT NULL DEFAULT 0,
        hidden INTEGER NOT NULL DEFAULT 0,
        indexed_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_media_mtime ON media(mtime_ms DESC, id DESC);
      CREATE INDEX IF NOT EXISTS idx_media_bucket_mtime ON media(source_bucket, mtime_ms DESC);
      CREATE INDEX IF NOT EXISTS idx_media_project_mtime ON media(project_name, mtime_ms DESC);
      CREATE INDEX IF NOT EXISTS idx_media_type_mtime ON media(media_type, mtime_ms DESC);
      CREATE INDEX IF NOT EXISTS idx_media_conv ON media(root_conversation_id, mtime_ms DESC);
      CREATE INDEX IF NOT EXISTS idx_media_starred ON media(starred, mtime_ms DESC);
      CREATE INDEX IF NOT EXISTS idx_media_dedup ON media(root_conversation_id, size_bytes, source_bucket);

      CREATE TABLE IF NOT EXISTS comments (
        id TEXT PRIMARY KEY,
        media_id TEXT NOT NULL,
        conversation_id TEXT NOT NULL,
        root_conversation_id TEXT NOT NULL,
        project_name TEXT NOT NULL,
        body TEXT NOT NULL,
        video_time_sec REAL,
        pin_x REAL,
        pin_y REAL,
        status TEXT NOT NULL DEFAULT 'open',
        created_at INTEGER NOT NULL,
        attachments_json TEXT NOT NULL DEFAULT '[]'
      );

      CREATE INDEX IF NOT EXISTS idx_comments_media ON comments(media_id, created_at ASC);
      CREATE INDEX IF NOT EXISTS idx_comments_status ON comments(status, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_comments_conv ON comments(root_conversation_id, status, created_at DESC);

      CREATE TABLE IF NOT EXISTS thread_seen (
        root_conversation_id TEXT PRIMARY KEY,
        seen_at INTEGER NOT NULL DEFAULT 0,
        dismissed_at INTEGER NOT NULL DEFAULT 0
      );
    `);

    try {
      this.db.exec("ALTER TABLE comments ADD COLUMN attachments_json TEXT NOT NULL DEFAULT '[]'");
    } catch {
      // Column already exists
    }

    this.stmtUpsert = this.db.prepare(`
      INSERT INTO media (
        id, rel_path, abs_path, conversation_id, root_conversation_id,
        project_name, thread_title, thread_preview, subagent_label,
        media_type, ext, mime, source_bucket, folder_label, filename,
        size_bytes, mtime_ms, width, height, duration_sec, indexed_at
      ) VALUES (
        @id, @relPath, @absPath, @conversationId, @rootConversationId,
        @projectName, @threadTitle, @threadPreview, @subagentLabel,
        @mediaType, @ext, @mime, @sourceBucket, @folderLabel, @filename,
        @sizeBytes, @mtimeMs, @width, @height, @durationSec, @indexedAt
      )
      ON CONFLICT(id) DO UPDATE SET
        abs_path = excluded.abs_path,
        root_conversation_id = excluded.root_conversation_id,
        project_name = excluded.project_name,
        thread_title = excluded.thread_title,
        thread_preview = excluded.thread_preview,
        subagent_label = excluded.subagent_label,
        size_bytes = excluded.size_bytes,
        mtime_ms = excluded.mtime_ms,
        width = CASE WHEN excluded.width > 0 THEN excluded.width ELSE media.width END,
        height = CASE WHEN excluded.height > 0 THEN excluded.height ELSE media.height END,
        duration_sec = CASE WHEN excluded.duration_sec > 0 THEN excluded.duration_sec ELSE media.duration_sec END,
        indexed_at = excluded.indexed_at
    `);

    this.stmtGetById = this.db.prepare('SELECT * FROM media WHERE id = ?');
    this.stmtGetByRel = this.db.prepare('SELECT id, mtime_ms, size_bytes FROM media WHERE rel_path = ?');
    this.stmtDeleteByRel = this.db.prepare('DELETE FROM media WHERE rel_path = ?');
    this.stmtUpdateMeta = this.db.prepare(`
      UPDATE media
      SET root_conversation_id = ?, project_name = ?, thread_title = ?, thread_preview = ?, subagent_label = ?
      WHERE conversation_id = ?
    `);
    this.stmtUpdateDims = this.db.prepare(
      'UPDATE media SET width = ?, height = ?, duration_sec = ? WHERE id = ?',
    );
    this.stmtToggleStar = this.db.prepare('UPDATE media SET starred = ? WHERE id = ?');
    this.stmtCommentCountForMedia = this.db.prepare(
      'SELECT COUNT(*) AS c FROM comments WHERE media_id = ?',
    );
    this.stmtListCommentsByMedia = this.db.prepare(
      'SELECT * FROM comments WHERE media_id = ? ORDER BY created_at ASC',
    );
    this.stmtInsertComment = this.db.prepare(`
      INSERT INTO comments (
        id, media_id, conversation_id, root_conversation_id, project_name,
        body, video_time_sec, pin_x, pin_y, status, created_at, attachments_json
      ) VALUES (
        @id, @mediaId, @conversationId, @rootConversationId, @projectName,
        @body, @videoTimeSec, @pinX, @pinY, @status, @createdAt, @attachmentsJson
      )
    `);
    this.stmtGetComment = this.db.prepare('SELECT * FROM comments WHERE id = ?');
    this.stmtUpdateCommentStatus = this.db.prepare('UPDATE comments SET status = ? WHERE id = ?');
    this.stmtDeleteComment = this.db.prepare('DELETE FROM comments WHERE id = ?');
    this.stmtGetThreadSeen = this.db.prepare(
      'SELECT seen_at, dismissed_at FROM thread_seen WHERE root_conversation_id = ?',
    );
    this.stmtUpsertThreadSeen = this.db.prepare(`
      INSERT INTO thread_seen (root_conversation_id, seen_at, dismissed_at)
      VALUES (@rootConversationId, @seenAt, @dismissedAt)
      ON CONFLICT(root_conversation_id) DO UPDATE SET
        seen_at = MAX(thread_seen.seen_at, excluded.seen_at),
        dismissed_at = MAX(thread_seen.dismissed_at, excluded.dismissed_at)
    `);
    this.stmtLatestMediaForRoot = this.db.prepare(
      'SELECT MAX(mtime_ms) AS m FROM media WHERE root_conversation_id = ? AND hidden = 0',
    );

    this.watcher = null;
    this.debounceTimers = new Map();
    this.metaTimer = null;
    this.scanning = false;
    this.scanStats = { scannedFiles: 0, totalIndexed: 0, lastScanMs: 0 };
  }

  rowToItem(row) {
    if (!row) return null;
    const liveRoots = this.metadata.getLiveRootIds();
    return {
      id: row.id,
      relPath: row.rel_path,
      absPath: row.abs_path,
      conversationId: row.conversation_id,
      rootConversationId: row.root_conversation_id,
      projectName: row.project_name,
      threadTitle: row.thread_title,
      threadPreview: row.thread_preview,
      subagentLabel: row.subagent_label,
      isLive: liveRoots.has(row.root_conversation_id),
      mediaType: row.media_type,
      ext: row.ext,
      mime: row.mime,
      sourceBucket: row.source_bucket,
      folderLabel: row.folder_label,
      filename: row.filename,
      sizeBytes: row.size_bytes,
      mtimeMs: row.mtime_ms,
      width: row.width,
      height: row.height,
      durationSec: row.duration_sec,
      starred: Boolean(row.starred),
      commentCount: this.stmtCommentCountForMedia.get(row.id)?.c || 0,
    };
  }

  commentRowToObj(row) {
    if (!row) return null;
    let attachments = [];
    if (row.attachments_json) {
      try {
        const parsed = JSON.parse(row.attachments_json);
        if (Array.isArray(parsed)) attachments = parsed;
      } catch {
        // ignore malformed json
      }
    }
    return {
      id: row.id,
      mediaId: row.media_id,
      conversationId: row.conversation_id,
      rootConversationId: row.root_conversation_id,
      projectName: row.project_name,
      body: row.body,
      videoTimeSec: row.video_time_sec ?? null,
      pinX: row.pin_x ?? null,
      pinY: row.pin_y ?? null,
      status: row.status,
      createdAt: row.created_at,
      attachments,
    };
  }

  listComments(mediaId) {
    return this.stmtListCommentsByMedia.all(mediaId).map((r) => this.commentRowToObj(r));
  }

  addComment(
    mediaId,
    { body, videoTimeSec = null, pinX = null, pinY = null, status = 'open', attachments = [] } = {},
  ) {
    const item = this.getById(mediaId);
    if (!item) return null;
    const text = String(body || '').trim();
    const cleanAttachments = Array.isArray(attachments)
      ? attachments
          .filter((a) => a && typeof a.absPath === 'string' && a.absPath.trim())
          .slice(0, 10)
          .map((a) => ({
            filename: String(a.filename || path.basename(a.absPath)).slice(0, 200),
            mime: String(a.mime || 'application/octet-stream').slice(0, 120),
            sizeBytes: Number(a.sizeBytes) || 0,
            absPath: String(a.absPath),
            url: typeof a.url === 'string' ? a.url : '',
            isImage: Boolean(a.isImage || String(a.mime || '').startsWith('image/')),
          }))
      : [];
    if (!text && cleanAttachments.length === 0) return null;
    const id = crypto.randomBytes(8).toString('hex');
    const rec = {
      id,
      mediaId: item.id,
      conversationId: item.conversationId,
      rootConversationId: item.rootConversationId,
      projectName: item.projectName,
      body: text,
      videoTimeSec: Number.isFinite(Number(videoTimeSec)) && videoTimeSec !== null ? Number(videoTimeSec) : null,
      pinX: Number.isFinite(Number(pinX)) && pinX !== null ? Number(pinX) : null,
      pinY: Number.isFinite(Number(pinY)) && pinY !== null ? Number(pinY) : null,
      status: ['open', 'sent', 'resolved'].includes(status) ? status : 'open',
      createdAt: Date.now(),
      attachmentsJson: JSON.stringify(cleanAttachments),
    };
    this.stmtInsertComment.run(rec);
    const created = this.commentRowToObj(this.stmtGetComment.get(id));
    this.emit('comment:added', { comment: created, item: this.getById(mediaId) });
    return created;
  }

  setCommentStatus(commentId, status) {
    if (!['open', 'sent', 'resolved'].includes(status)) return null;
    this.stmtUpdateCommentStatus.run(status, commentId);
    const updated = this.commentRowToObj(this.stmtGetComment.get(commentId));
    if (updated) this.emit('comment:updated', updated);
    return updated;
  }

  deleteComment(commentId) {
    const existing = this.commentRowToObj(this.stmtGetComment.get(commentId));
    if (!existing) return false;
    this.stmtDeleteComment.run(commentId);
    this.emit('comment:removed', existing);
    return true;
  }

  queryComments({ conversationId = '', project = '', status = 'open', limit = 50 } = {}) {
    const clauses = [];
    const params = [];
    if (status && status !== 'all') {
      clauses.push('c.status = ?');
      params.push(status);
    }
    if (conversationId) {
      clauses.push('(c.conversation_id = ? OR c.root_conversation_id = ?)');
      params.push(conversationId, conversationId);
    }
    if (project && project !== 'all') {
      clauses.push('c.project_name = ?');
      params.push(project);
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(
        `SELECT c.*, m.filename, m.abs_path, m.rel_path, m.media_type, m.thread_title, m.folder_label
         FROM comments c
         LEFT JOIN media m ON m.id = c.media_id
         ${where}
         ORDER BY c.created_at DESC
         LIMIT ?`,
      )
      .all(...params, Math.min(Math.max(Number(limit) || 50, 1), 200));

    return rows.map((r) => ({
      ...this.commentRowToObj(r),
      filename: r.filename || '',
      absPath: r.abs_path || '',
      relPath: r.rel_path || '',
      mediaType: r.media_type || '',
      threadTitle: r.thread_title || '',
      folderLabel: r.folder_label || '',
    }));
  }

  getById(id) {
    return this.rowToItem(this.stmtGetById.get(id));
  }

  updateDimensions(id, width, height, durationSec = 0) {
    this.stmtUpdateDims.run(width || 0, height || 0, durationSec || 0, id);
  }

  setStarred(id, starred) {
    this.stmtToggleStar.run(starred ? 1 : 0, id);
    const updated = this.getById(id);
    if (updated) this.emit('media:updated', updated);
    return updated;
  }

  indexSingleFile(absPath, { emitEvent = false } = {}) {
    const mediaInfo = getMediaInfo(absPath);
    if (!mediaInfo) return null;

    const relPath = path.relative(this.brainDir, absPath).split(path.sep).join('/');
    if (!relPath || relPath.startsWith('..')) return null;

    const classified = classifyBrainRelPath(relPath);
    if (!classified) return null;

    let stat;
    try {
      stat = fs.statSync(absPath);
      if (!stat.isFile() || stat.size === 0) return null;
    } catch {
      return null;
    }

    const mtimeMs = Math.round(stat.mtimeMs);
    const existing = this.stmtGetByRel.get(relPath);
    if (existing && existing.mtime_ms === mtimeMs && existing.size_bytes === stat.size) {
      return null; // Unchanged
    }

    const meta = this.metadata.get(classified.conversationId);
    let width = 0;
    let height = 0;
    if (mediaInfo.type === 'image' && mediaInfo.ext !== '.svg') {
      const dims = probeImageDimensionsSync(absPath);
      if (dims) {
        width = dims.width;
        height = dims.height;
      }
    }

    const id = makeId(relPath);
    const record = {
      id,
      relPath,
      absPath,
      conversationId: classified.conversationId,
      rootConversationId: meta.rootConversationId,
      projectName: meta.projectName,
      threadTitle: meta.threadTitle,
      threadPreview: meta.threadPreview,
      subagentLabel: meta.subagentLabel,
      mediaType: mediaInfo.type,
      ext: mediaInfo.ext,
      mime: mediaInfo.mime,
      sourceBucket: classified.sourceBucket,
      folderLabel: classified.folderLabel,
      filename: classified.filename,
      sizeBytes: stat.size,
      mtimeMs,
      width,
      height,
      durationSec: 0,
      indexedAt: Date.now(),
    };

    this.stmtUpsert.run(record);
    const item = this.getById(id);
    if (emitEvent && item) {
      this.emit(existing ? 'media:updated' : 'media:added', item);
    }
    return item;
  }

  async fullScan() {
    if (this.scanning) return this.scanStats;
    this.scanning = true;
    const t0 = Date.now();
    this.metadata.refresh(true);

    const seenRelPaths = new Set();
    let newOrUpdated = 0;
    let processed = 0;

    // Preload existing rel_path -> {mtime_ms, size_bytes} for blazing fast delta scans
    const existingMap = new Map();
    for (const row of this.db.prepare('SELECT rel_path, mtime_ms, size_bytes FROM media').all()) {
      existingMap.set(row.rel_path, row);
    }

    const batch = [];
    const flushBatch = () => {
      if (batch.length === 0) return;
      this.db.exec('BEGIN');
      try {
        for (const rec of batch) {
          this.stmtUpsert.run(rec);
        }
        this.db.exec('COMMIT');
      } catch (err) {
        this.db.exec('ROLLBACK');
        throw err;
      }
      batch.length = 0;
    };

    const walkDir = async (dir, depth = 0) => {
      let entries;
      try {
        entries = await fs.promises.readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }

      for (const entry of entries) {
        if (entry.isDirectory()) {
          if (IGNORED_DIR_NAMES.has(entry.name)) continue;
          if (depth < 8) {
            await walkDir(path.join(dir, entry.name), depth + 1);
          }
          continue;
        }
        if (!entry.isFile()) continue;

        const absPath = path.join(dir, entry.name);
        const mediaInfo = getMediaInfo(entry.name);
        if (!mediaInfo) continue;

        const relPath = path.relative(this.brainDir, absPath).split(path.sep).join('/');
        const classified = classifyBrainRelPath(relPath);
        if (!classified) continue;

        seenRelPaths.add(relPath);
        processed += 1;

        let stat;
        try {
          stat = await fs.promises.stat(absPath);
          if (stat.size === 0) continue;
        } catch {
          continue;
        }

        const mtimeMs = Math.round(stat.mtimeMs);
        const existing = existingMap.get(relPath);
        if (existing && existing.mtime_ms === mtimeMs && existing.size_bytes === stat.size) {
          continue;
        }

        const meta = this.metadata.get(classified.conversationId);
        let width = 0;
        let height = 0;
        if (mediaInfo.type === 'image' && mediaInfo.ext !== '.svg') {
          const dims = probeImageDimensionsSync(absPath);
          if (dims) {
            width = dims.width;
            height = dims.height;
          }
        }

        batch.push({
          id: makeId(relPath),
          relPath,
          absPath,
          conversationId: classified.conversationId,
          rootConversationId: meta.rootConversationId,
          projectName: meta.projectName,
          threadTitle: meta.threadTitle,
          threadPreview: meta.threadPreview,
          subagentLabel: meta.subagentLabel,
          mediaType: mediaInfo.type,
          ext: mediaInfo.ext,
          mime: mediaInfo.mime,
          sourceBucket: classified.sourceBucket,
          folderLabel: classified.folderLabel,
          filename: classified.filename,
          sizeBytes: stat.size,
          mtimeMs,
          width,
          height,
          durationSec: 0,
          indexedAt: Date.now(),
        });
        newOrUpdated += 1;

        if (batch.length >= 250) {
          flushBatch();
          // Yield to event loop so HTTP requests stay instant during initial scan
          await new Promise((r) => setImmediate(r));
        }
      }
    };

    try {
      if (fs.existsSync(this.brainDir)) {
        await walkDir(this.brainDir);
        flushBatch();

        // Prune deleted files
        const stale = [];
        for (const rel of existingMap.keys()) {
          if (!seenRelPaths.has(rel)) stale.push(rel);
        }
        if (stale.length > 0) {
          this.db.exec('BEGIN');
          try {
            for (const rel of stale) this.stmtDeleteByRel.run(rel);
            this.db.exec('COMMIT');
          } catch {
            this.db.exec('ROLLBACK');
          }
        }

        this.syncConversationMetadata();
      }
    } finally {
      const total = this.db.prepare('SELECT COUNT(*) AS c FROM media').get().c;
      this.scanStats = {
        scannedFiles: processed,
        newOrUpdated,
        totalIndexed: total,
        lastScanMs: Date.now() - t0,
      };
      this.scanning = false;
      this.emit('scan:complete', this.scanStats);
    }

    return this.scanStats;
  }

  syncConversationMetadata() {
    this.metadata.refresh(true);
    const convRows = this.db.prepare('SELECT DISTINCT conversation_id FROM media').all();
    this.db.exec('BEGIN');
    try {
      for (const { conversation_id: convId } of convRows) {
        const meta = this.metadata.get(convId);
        this.stmtUpdateMeta.run(
          meta.rootConversationId,
          meta.projectName,
          meta.threadTitle,
          meta.threadPreview,
          meta.subagentLabel,
          convId,
        );
      }
      this.db.exec('COMMIT');
    } catch {
      this.db.exec('ROLLBACK');
    }
  }

  startWatching() {
    if (this.watcher || !fs.existsSync(this.brainDir)) return;
    try {
      this.watcher = fs.watch(this.brainDir, { recursive: true }, (_eventType, filename) => {
        if (!filename) return;
        const absPath = path.join(this.brainDir, filename);
        if (!getMediaInfo(absPath)) return;

        // Debounce per-file so agents finish flushing large PNGs/MP4s/WAVs
        const prev = this.debounceTimers.get(absPath);
        if (prev) clearTimeout(prev);
        const timer = setTimeout(() => {
          this.debounceTimers.delete(absPath);
          if (fs.existsSync(absPath)) {
            this.metadata.refresh(false);
            this.indexSingleFile(absPath, { emitEvent: true });
          } else {
            const relPath = path.relative(this.brainDir, absPath).split(path.sep).join('/');
            const existing = this.stmtGetByRel.get(relPath);
            if (existing) {
              this.stmtDeleteByRel.run(relPath);
              this.emit('media:removed', { id: existing.id, relPath });
            }
          }
        }, 400);
        this.debounceTimers.set(absPath, timer);
      });
      this.watcher.on('error', () => {
        // Ignore transient watch errors
      });
    } catch {
      // Fallback: periodic scan if recursive watch unavailable
    }

    // Refresh conversation titles & catch any newly created thread dirs FSEvents might have missed
    this.metaTimer = setInterval(() => {
      this.syncConversationMetadata();
      this.scanRecentDirs().catch(() => {});
    }, 15000);
    this.metaTimer.unref();
  }

  /**
   * Ultra-fast (<10ms) safety-net scan of conversation folders modified in the last 3 minutes,
   * ensuring newly created threads/subdirectories never get missed by OS watchers.
   */
  async scanRecentDirs() {
    if (this.scanning || !fs.existsSync(this.brainDir)) return;
    const cutoff = Date.now() - 3 * 60 * 1000;
    let convDirs;
    try {
      convDirs = await fs.promises.readdir(this.brainDir, { withFileTypes: true });
    } catch {
      return;
    }

    const walkQuick = async (dir, depth = 0) => {
      let entries;
      try {
        entries = await fs.promises.readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (IGNORED_DIR_NAMES.has(entry.name) || depth >= 6) continue;
          await walkQuick(full, depth + 1);
        } else if (entry.isFile() && getMediaInfo(entry.name)) {
          try {
            const st = await fs.promises.stat(full);
            if (st.mtimeMs >= cutoff && st.size > 0) {
              this.indexSingleFile(full, { emitEvent: true });
            }
          } catch {
            // ignore
          }
        }
      }
    };

    for (const d of convDirs) {
      if (!d.isDirectory()) continue;
      const full = path.join(this.brainDir, d.name);
      try {
        const st = await fs.promises.stat(full);
        const mediaLogDir = path.join(full, '.system_generated', 'logs', 'media');
        let recent = st.mtimeMs >= cutoff;
        if (!recent && fs.existsSync(mediaLogDir)) {
          const mst = await fs.promises.stat(mediaLogDir);
          if (mst.mtimeMs >= cutoff) recent = true;
        }
        if (recent) await walkQuick(full, 0);
      } catch {
        // ignore
      }
    }
  }

  stop() {
    if (this.watcher) {
      this.watcher.close();
      this.watcher = null;
    }
    if (this.metaTimer) {
      clearInterval(this.metaTimer);
      this.metaTimer = null;
    }
    for (const timer of this.debounceTimers.values()) clearTimeout(timer);
    this.debounceTimers.clear();
    try {
      this.db.close();
    } catch {
      // ignore
    }
  }

  markThreadSeen(rootConversationId, { dismiss = false } = {}) {
    if (!rootConversationId) return false;
    const now = Date.now();
    this.stmtUpsertThreadSeen.run({
      rootConversationId,
      seenAt: now,
      dismissedAt: dismiss ? now : 0,
    });
    this.emit('attention:updated', { rootConversationId, dismiss });
    return true;
  }

  markAllAttentionSeen({ project = 'all', dismiss = false } = {}) {
    const data = this.getAttentionThreads({ project, limit: 40 });
    const now = Date.now();
    for (const item of data.items) {
      this.stmtUpsertThreadSeen.run({
        rootConversationId: item.rootConversationId,
        seenAt: now,
        dismissedAt: dismiss ? now : 0,
      });
    }
    this.emit('attention:updated', { project, dismiss, cleared: data.items.length });
    return data.items.length;
  }

  getAttentionThreads({ project = 'all', limit = 16, maxAgeMs = 3 * 24 * 60 * 60 * 1000 } = {}) {
    const recent = this.metadata.getRecentRootConversations({ project, maxAgeMs, limit: 40 });
    const unreadItems = [];
    const allStatusItems = [];
    let needsInputCount = 0;
    let completedCount = 0;
    let runningCount = 0;

    for (const meta of recent) {
      const convId = meta.rootConversationId;
      const summaryInfo = extractThreadAttentionSummary(convId, meta.threadTitle, meta.threadPreview);
      const updatedAt = Math.max(summaryInfo.lastTurnTs || 0, meta.lastModMs || 0);
      if (!updatedAt) continue;

      if (meta.isLive) {
        runningCount += 1;
        continue;
      }

      // Only surface threads where the assistant finished a turn (or has a meaningful summary)
      if (summaryInfo.lastRole && summaryInfo.lastRole !== 'assistant') continue;
      if (!summaryInfo.summary) continue;

      const seenRow = this.stmtGetThreadSeen.get(convId);
      const seenAt = Number(seenRow?.seen_at || 0);
      const dismissedAt = Number(seenRow?.dismissed_at || 0);
      const unread = updatedAt > Math.max(seenAt, dismissedAt) + 2000;
      const dismissed = dismissedAt >= updatedAt - 2000;

      const statusKind = summaryInfo.needsInput ? 'needs_input' : 'completed';
      const latestMediaMs = Number(this.stmtLatestMediaForRoot.get(convId)?.m || 0);
      const hasRecentMedia = latestMediaMs > 0 && latestMediaMs >= updatedAt - 120000;

      const entry = {
        rootConversationId: convId,
        projectName: meta.projectName,
        threadTitle: meta.threadTitle,
        summary: summaryInfo.summary,
        statusKind,
        updatedAt,
        unread,
        dismissed,
        hasRecentMedia,
        turnCount: summaryInfo.turnCount,
      };

      if (!dismissed) allStatusItems.push(entry);
      if (unread) {
        if (statusKind === 'needs_input') needsInputCount += 1;
        else completedCount += 1;
        unreadItems.push(entry);
      }
    }

    unreadItems.sort((a, b) => {
      if (a.statusKind !== b.statusKind) return a.statusKind === 'needs_input' ? -1 : 1;
      return b.updatedAt - a.updatedAt;
    });
    allStatusItems.sort((a, b) => b.updatedAt - a.updatedAt);

    return {
      items: unreadItems.slice(0, limit),
      allStatusItems,
      counts: {
        needsInput: needsInputCount,
        completed: completedCount,
        running: runningCount,
        totalUnread: unreadItems.length,
      },
    };
  }

  makeStatusPost(att) {
    return {
      postId: `status_${att.rootConversationId}_${att.updatedAt}`,
      kind: 'status',
      statusKind: att.statusKind,
      unread: att.unread,
      projectName: att.projectName,
      conversationId: att.rootConversationId,
      rootConversationId: att.rootConversationId,
      threadTitle: att.threadTitle,
      threadPreview: att.summary,
      note: att.summary,
      subagentLabel: '',
      isLive: false,
      folderLabel: att.statusKind === 'needs_input' ? 'Needs input' : 'Completed',
      sourceBucket: 'updates',
      mediaType: 'status',
      createdAt: att.updatedAt,
      items: [],
    };
  }

  queryFeed({
    project = '',
    type = 'all',
    buckets = ['creations', 'steps', 'browser'],
    starred = false,
    search = '',
    conversationId = '',
    grouped = true,
    includeStatus = false,
    cursor = '',
    limit = 24,
  } = {}) {
    const safeLimit = Math.min(Math.max(Number(limit) || 24, 1), 100);

    // Dedicated "Updates" tab: return recent completed / needs-input status cards
    if (type === 'updates') {
      const att = this.getAttentionThreads({
        project: project || 'all',
        limit: safeLimit,
        maxAgeMs: 7 * 24 * 60 * 60 * 1000,
      });
      const q = search && search.trim() ? search.trim().toLowerCase() : '';
      const filtered = att.allStatusItems.filter((it) => {
        if (!q) return true;
        return (
          it.threadTitle.toLowerCase().includes(q) ||
          it.summary.toLowerCase().includes(q) ||
          it.projectName.toLowerCase().includes(q)
        );
      });
      return {
        posts: filtered.slice(0, safeLimit).map((it) => this.makeStatusPost(it)),
        nextCursor: null,
      };
    }
    const clauses = ['hidden = 0'];
    const params = [];

    const validBuckets = (Array.isArray(buckets) ? buckets : [buckets]).filter((b) =>
      ['creations', 'browser', 'steps', 'uploads'].includes(b),
    );
    if (validBuckets.length > 0) {
      clauses.push(`source_bucket IN (${validBuckets.map(() => '?').join(',')})`);
      params.push(...validBuckets);
    }

    // Automatically hide step-log duplicates when the exact same file exists in creations/browser
    if (
      validBuckets.includes('steps') &&
      (validBuckets.includes('creations') || validBuckets.includes('browser'))
    ) {
      clauses.push(`NOT (
        source_bucket = 'steps' AND EXISTS (
          SELECT 1 FROM media d
          WHERE d.root_conversation_id = media.root_conversation_id
            AND d.size_bytes = media.size_bytes
            AND d.source_bucket IN ('creations', 'browser')
            AND d.hidden = 0
        )
      )`);
    }

    if (project && project !== 'all') {
      clauses.push('project_name = ?');
      params.push(project);
    }

    if (type && type !== 'all' && ['image', 'video', 'audio'].includes(type)) {
      clauses.push('media_type = ?');
      params.push(type);
    }

    if (starred) {
      clauses.push('starred = 1');
    }

    if (conversationId) {
      clauses.push('(conversation_id = ? OR root_conversation_id = ?)');
      params.push(conversationId, conversationId);
    }

    if (search && search.trim()) {
      const q = `%${search.trim().toLowerCase()}%`;
      clauses.push(
        '(LOWER(filename) LIKE ? OR LOWER(folder_label) LIKE ? OR LOWER(thread_title) LIKE ? OR LOWER(project_name) LIKE ? OR LOWER(thread_preview) LIKE ?)',
      );
      params.push(q, q, q, q, q);
    }

    if (cursor) {
      const [cMtimeStr, cId] = String(cursor).split(':');
      const cMtime = Number(cMtimeStr);
      if (Number.isFinite(cMtime) && cId) {
        clauses.push('(mtime_ms < ? OR (mtime_ms = ? AND id < ?))');
        params.push(cMtime, cMtime, cId);
      }
    }

    // Fetch enough raw rows to form `safeLimit` grouped posts
    const fetchRowsLimit = grouped ? safeLimit * 8 : safeLimit + 1;
    const sql = `
      SELECT * FROM media
      WHERE ${clauses.join(' AND ')}
      ORDER BY mtime_ms DESC, id DESC
      LIMIT ?
    `;
    const rows = this.db.prepare(sql).all(...params, fetchRowsLimit);
    const items = rows.map((r) => this.rowToItem(r));

    if (!grouped) {
      const hasMore = items.length > safeLimit;
      const slice = hasMore ? items.slice(0, safeLimit) : items;
      const posts = slice.map((item) => this.makePost([item]));
      const last = slice[slice.length - 1];
      return {
        posts,
        nextCursor: hasMore && last ? `${last.mtimeMs}:${last.id}` : null,
      };
    }

    // Group bursts from the same (rootConversationId, folderLabel, sourceBucket, mediaType)
    // within GROUP_WINDOW_MS into Instagram/Threads-style carousel posts
    const posts = [];
    let consumedItems = 0;

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      const prevPost = posts[posts.length - 1];
      const canMerge =
        prevPost &&
        item.mediaType === 'image' &&
        prevPost.mediaType === 'image' &&
        prevPost.rootConversationId === item.rootConversationId &&
        prevPost.folderLabel === item.folderLabel &&
        prevPost.sourceBucket === item.sourceBucket &&
        prevPost.items.length < MAX_CAROUSEL_SLIDES &&
        Math.abs(prevPost.createdAt - item.mtimeMs) <= GROUP_WINDOW_MS;

      if (canMerge) {
        prevPost.items.push(item);
        consumedItems = i + 1;
      } else {
        if (posts.length >= safeLimit) {
          break;
        }
        posts.push(this.makePost([item]));
        consumedItems = i + 1;
      }
    }

    const hasMore = consumedItems < items.length || rows.length === fetchRowsLimit;
    const lastPost = posts[posts.length - 1];
    const lastItem = lastPost?.items[lastPost.items.length - 1];

    // Enrich each returned post with a concise, non-duplicate contextual note from its transcript
    const usedNotesByThread = new Map();
    for (const post of posts) {
      let seen = usedNotesByThread.get(post.rootConversationId);
      if (!seen) {
        seen = new Set();
        usedNotesByThread.set(post.rootConversationId, seen);
      }
      post.note = extractPostNote(post.rootConversationId, post.items, post.threadTitle, post.threadPreview, {
        avoidNotes: seen,
      });
      if (post.note) {
        seen.add(post.note.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim());
      }
    }

    // Interleave non-media completed / needs-input status cards chronologically in the main feed
    if (includeStatus && type === 'all' && !starred && !conversationId) {
      const att = this.getAttentionThreads({
        project: project || 'all',
        limit: 20,
        maxAgeMs: 48 * 60 * 60 * 1000,
      });
      const cursorMs = cursor ? Number(String(cursor).split(':')[0]) : Infinity;
      const oldestMediaMs = posts.length > 0 ? posts[posts.length - 1].createdAt : 0;
      const q = search && search.trim() ? search.trim().toLowerCase() : '';
      const statusCards = att.allStatusItems
        .filter((it) => {
          if (it.hasRecentMedia) return false;
          if (Number.isFinite(cursorMs) && it.updatedAt >= cursorMs) return false;
          if (oldestMediaMs > 0 && hasMore && it.updatedAt < oldestMediaMs) return false;
          if (q) {
            return (
              it.threadTitle.toLowerCase().includes(q) ||
              it.summary.toLowerCase().includes(q) ||
              it.projectName.toLowerCase().includes(q)
            );
          }
          return true;
        })
        .slice(0, 8)
        .map((it) => this.makeStatusPost(it));

      if (statusCards.length > 0) {
        posts.push(...statusCards);
        posts.sort((a, b) => b.createdAt - a.createdAt);
      }
    }

    return {
      posts,
      nextCursor: hasMore && lastItem ? `${lastItem.mtimeMs}:${lastItem.id}` : null,
    };
  }

  makePost(items) {
    const head = items[0];
    return {
      postId: `${head.id}_${items.length}`,
      projectName: head.projectName,
      conversationId: head.conversationId,
      rootConversationId: head.rootConversationId,
      threadTitle: head.threadTitle,
      threadPreview: head.threadPreview,
      subagentLabel: head.subagentLabel,
      isLive: head.isLive,
      folderLabel: head.folderLabel,
      sourceBucket: head.sourceBucket,
      mediaType: head.mediaType,
      createdAt: head.mtimeMs,
      items,
    };
  }

  getStats({ buckets = ['creations'] } = {}) {
    const validBuckets = (Array.isArray(buckets) ? buckets : [buckets]).filter((b) =>
      ['creations', 'browser', 'steps', 'uploads'].includes(b),
    );
    const bucketClause =
      validBuckets.length > 0
        ? `hidden = 0 AND source_bucket IN (${validBuckets.map(() => '?').join(',')})`
        : 'hidden = 0';

    const liveRoots = this.metadata.getLiveRootIds();
    const knownProjects = this.metadata.getKnownProjects();

    const mediaProjectRows = this.db
      .prepare(
        `
        SELECT
          project_name AS name,
          COUNT(*) AS count,
          MAX(mtime_ms) AS latest_ms,
          SUM(CASE WHEN media_type = 'image' THEN 1 ELSE 0 END) AS images,
          SUM(CASE WHEN media_type = 'video' THEN 1 ELSE 0 END) AS videos,
          SUM(CASE WHEN media_type = 'audio' THEN 1 ELSE 0 END) AS audio
        FROM media
        WHERE ${bucketClause}
        GROUP BY project_name
        ORDER BY latest_ms DESC
      `,
      )
      .all(...validBuckets);

    const projectMap = new Map();
    for (const p of mediaProjectRows) {
      const known = knownProjects.get(p.name);
      const liveInProject =
        Boolean(known?.isLive) ||
        this.db
          .prepare(
            `SELECT DISTINCT root_conversation_id FROM media WHERE project_name = ? LIMIT 50`,
          )
          .all(p.name)
          .some((r) => liveRoots.has(r.root_conversation_id));
      projectMap.set(p.name, {
        ...p,
        isLive: liveInProject,
        isAntigravityProject: Boolean(known?.isAntigravityProject),
        conversationCount: known?.conversationCount || 0,
        hasIcon: Boolean(known?.hasIcon),
        iconVersion: known?.iconVersion || 0,
      });
    }

    // Ensure every known Antigravity project (e.g. heiestland) appears in the picker even with 0 media yet
    for (const [name, known] of knownProjects.entries()) {
      if (projectMap.has(name)) continue;
      if (known.isAntigravityProject || name !== 'General') {
        projectMap.set(name, {
          name,
          count: 0,
          latest_ms: known.latestMs || 0,
          images: 0,
          videos: 0,
          audio: 0,
          isLive: known.isLive,
          isAntigravityProject: known.isAntigravityProject,
          conversationCount: known.conversationCount,
          hasIcon: Boolean(known.hasIcon),
          iconVersion: known.iconVersion || 0,
        });
      }
    }

    // Sort: real Antigravity projects first (by media/recency), then other workspaces by count/recency
    const projects = Array.from(projectMap.values()).sort((a, b) => {
      if (a.isAntigravityProject !== b.isAntigravityProject) {
        return a.isAntigravityProject ? -1 : 1;
      }
      if ((a.count > 0) !== (b.count > 0)) return a.count > 0 ? -1 : 1;
      return (b.latest_ms || 0) - (a.latest_ms || 0);
    });

    const typesRows = this.db
      .prepare(
        `SELECT media_type, COUNT(*) AS count FROM media WHERE ${bucketClause} GROUP BY media_type`,
      )
      .all(...validBuckets);
    const byType = { image: 0, video: 0, audio: 0 };
    for (const r of typesRows) byType[r.media_type] = r.count;

    const bucketRows = this.db
      .prepare('SELECT source_bucket, COUNT(*) AS count FROM media WHERE hidden = 0 GROUP BY source_bucket')
      .all();
    const byBucket = { creations: 0, browser: 0, steps: 0, uploads: 0 };
    for (const r of bucketRows) byBucket[r.source_bucket] = r.count;

    const starredCount = this.db
      .prepare(`SELECT COUNT(*) AS c FROM media WHERE hidden = 0 AND starred = 1`)
      .get().c;

    const total = byType.image + byType.video + byType.audio;

    return {
      total,
      starred: starredCount,
      byType,
      byBucket,
      projects,
      scanning: this.scanning,
      scanStats: this.scanStats,
    };
  }
}
