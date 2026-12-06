// ZeroGravity — X / Twitter Timeline + Non-Rotating X-Style Video Viewer + Media Comments

const BRAND_MARK = `<svg width="26" height="26" viewBox="0 0 128 128" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="zg-hdr-top" x1="26" y1="28" x2="102" y2="28" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#4285F4"/>
      <stop offset="52%" stop-color="#2BB589"/>
      <stop offset="100%" stop-color="#34A853"/>
    </linearGradient>
    <linearGradient id="zg-hdr-diag" x1="102" y1="28" x2="26" y2="100" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#34A853"/>
      <stop offset="48%" stop-color="#FBBC04"/>
      <stop offset="100%" stop-color="#EA4335"/>
    </linearGradient>
    <linearGradient id="zg-hdr-bot" x1="26" y1="100" x2="102" y2="100" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#EA4335"/>
      <stop offset="52%" stop-color="#A855F7"/>
      <stop offset="100%" stop-color="#4285F4"/>
    </linearGradient>
  </defs>
  <line x1="26" y1="28" x2="102" y2="28" stroke="url(#zg-hdr-top)" stroke-width="19" stroke-linecap="round"/>
  <line x1="26" y1="100" x2="102" y2="100" stroke="url(#zg-hdr-bot)" stroke-width="19" stroke-linecap="round"/>
  <line x1="102" y1="28" x2="26" y2="100" stroke="url(#zg-hdr-diag)" stroke-width="19" stroke-linecap="round"/>
</svg>`;

const ICONS = {
  search: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
  tune: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 6h16M7 12h10M10 18h4"/></svg>`,
  connect: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="20" r="1.2" fill="currentColor" stroke="none"/></svg>`,
  chevronDown: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`,
  check: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  back: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>`,
  more: `<svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5.5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="18.5" r="1.7"/></svg>`,
  comment: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
  star: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  starFilled: `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  expand: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
  zoomIn: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6"/></svg>`,
  zoomOut: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6"/></svg>`,
  copy: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2.5"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  folder: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`,
  saveAs: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`,
  link: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
  download: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  shareLink: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>`,
  play: `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><polygon points="7 4 20 12 7 20 7 4"/></svg>`,
  pause: `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`,
  volOn: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
  volOff: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`,
  chevLeft: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`,
  chevRight: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>`,
  close: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
  arrowUp: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>`,
  paperclip: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>`,
  file: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`,
};

const AVATAR_COLORS = ['#1A73E8', '#188038', '#D93025', '#E37400', '#8430CE', '#007B83'];
const PLAYBACK_RATES = [1, 1.5, 2, 0.5];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderSafeMarkdown(raw) {
  const src = String(raw || '').trim();
  if (!src) return '';
  const codeBlocks = [];
  let text = escapeHtml(src).replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_m, _lang, code) => {
    const idx = codeBlocks.length;
    codeBlocks.push(`<pre><code>${code.trimEnd()}</code></pre>`);
    return `@@CODEBLOCK_${idx}@@`;
  });

  // Inline code, bold, links
  text = text
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/\[([^\]]+)\]\((?:file|conversation|customization):\/\/[^)\s]+\)/g, '<code>$1</code>');

  const lines = text.split('\n');
  const out = [];
  let inList = false;
  let para = [];

  const flushPara = () => {
    if (para.length) {
      out.push(`<p>${para.join('<br>')}</p>`);
      para = [];
    }
  };
  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushPara();
      closeList();
      continue;
    }
    if (/^@@CODEBLOCK_\d+@@$/.test(trimmed)) {
      flushPara();
      closeList();
      out.push(trimmed);
      continue;
    }
    const hMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (hMatch) {
      flushPara();
      closeList();
      out.push(`<h3>${hMatch[2]}</h3>`);
      continue;
    }
    const liMatch = /^[-*•]\s+(.+)$/.exec(trimmed);
    if (liMatch) {
      flushPara();
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`<li>${liMatch[1]}</li>`);
      continue;
    }
    closeList();
    para.push(trimmed);
  }
  flushPara();
  closeList();

  return out.join('').replace(/@@CODEBLOCK_(\d+)@@/g, (_m, idx) => codeBlocks[Number(idx)] || '');
}

function formatRelTime(ms) {
  const diff = Math.max(0, Date.now() - ms);
  const sec = Math.floor(diff / 1000);
  if (sec < 45) return 'now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h`;
  const day = Math.floor(hr / 24);
  if (day < 14) return `${day}d`;
  return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return `${val < 10 && idx > 0 ? val.toFixed(1) : Math.round(val)} ${units[idx]}`;
}

function formatDuration(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function avatarColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function avatarInitials(name) {
  const clean = String(name || 'ZG').replace(/[^a-zA-Z0-9/_-]/g, '');
  const parts = clean.split(/[/_-]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return clean.slice(0, 2).toUpperCase() || 'ZG';
}

function formatAttachmentsForAntigravity(attachments) {
  if (!Array.isArray(attachments) || attachments.length === 0) return '';
  return attachments
    .map((a) => {
      const label = a.isImage ? 'Attached image' : 'Attached file';
      return `${label}: [${a.filename}](file://${a.absPath})`;
    })
    .join('\n');
}

function formatCommentForAntigravity(item, commentText, videoTimeSec, attachments = []) {
  const tsPart = videoTimeSec !== null && videoTimeSec !== undefined
    ? ` at ${formatDuration(videoTimeSec)}`
    : '';
  const attBlock = formatAttachmentsForAntigravity(attachments);
  const parts = [`Feedback on [${item.filename}](file://${item.absPath})${tsPart}:`];
  if (commentText) parts.push(commentText);
  if (attBlock) parts.push(attBlock);
  return parts.join('\n');
}

function installDialogFallback(dialog) {
  if ('closedBy' in HTMLDialogElement.prototype) return;
  const outside = (e) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  dialog.addEventListener('pointerdown', (e) => {
    pressedOutside = outside(e);
  });
  dialog.addEventListener('pointerup', (e) => {
    if (pressedOutside && outside(e)) dialog.close();
  });
}

function createThemeController(isEmbedded) {
  const STORAGE_KEY = 'color-scheme';
  const meta =
    document.querySelector('meta[name="color-scheme"]') ||
    (() => {
      const m = document.createElement('meta');
      m.name = 'color-scheme';
      m.content = 'light dark';
      document.head.appendChild(m);
      return m;
    })();

  let hostTheme = null;
  const osDark = window.matchMedia('(prefers-color-scheme: dark)');

  function readStored() {
    try {
      const v = localStorage.getItem(STORAGE_KEY);
      return v === 'light' || v === 'dark' ? v : 'system';
    } catch {
      return 'system';
    }
  }

  let mode = readStored();

  function getResolvedSystem() {
    if (isEmbedded && hostTheme) return hostTheme;
    return osDark.matches ? 'dark' : 'light';
  }

  function apply() {
    if (mode === 'light' || mode === 'dark') {
      meta.content = mode;
      document.documentElement.dataset.scheme = mode;
      delete document.documentElement.dataset.hostTheme;
    } else if (isEmbedded && hostTheme) {
      meta.content = hostTheme;
      document.documentElement.dataset.scheme = hostTheme;
      document.documentElement.dataset.hostTheme = 'auto';
    } else {
      meta.content = 'light dark';
      delete document.documentElement.dataset.scheme;
      delete document.documentElement.dataset.hostTheme;
    }
  }

  function setMode(next) {
    mode = next === 'light' || next === 'dark' ? next : 'system';
    try {
      if (mode === 'system') localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // ignore
    }
    apply();
  }

  function setHostTheme(t) {
    if (t === 'light' || t === 'dark') {
      hostTheme = t;
      apply();
    }
  }

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      mode = readStored();
      apply();
    }
  });

  apply();
  return { getMode: () => mode, getResolvedSystem, setMode, setHostTheme };
}

export function mountZeroGravity(rootEl, options = {}) {
  const apiBase = (options.apiBase || '').replace(/\/+$/, '');
  const authToken = options.authToken || '';
  const mcpTransport = options.mcpTransport || null;
  const hostBridge = options.hostBridge || null;
  const theme = createThemeController(Boolean(hostBridge));

  const TRANSPARENT_PX = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  const rpcBlobCache = new Map(); // assetPath -> objectUrl
  const rpcInFlight = new Map(); // assetPath -> Promise<objectUrl | null>
  const rpcQueue = [];
  let rpcActiveCount = 0;
  const RPC_MAX_CONCURRENT = 6;

  function fetchRpcAssetUrl(assetPath, maxBytes = 5 * 1024 * 1024) {
    if (!mcpTransport || !assetPath) return Promise.resolve(null);
    if (rpcBlobCache.has(assetPath)) return Promise.resolve(rpcBlobCache.get(assetPath));
    if (rpcInFlight.has(assetPath)) return rpcInFlight.get(assetPath);

    const p = new Promise((resolve) => {
      const run = async () => {
        rpcActiveCount += 1;
        try {
          const res = await mcpTransport.asset(assetPath, maxBytes);
          if (res?.ok && res.blob) {
            const objUrl = URL.createObjectURL(res.blob);
            rpcBlobCache.set(assetPath, objUrl);
            resolve(objUrl);
          } else {
            resolve(null);
          }
        } catch {
          resolve(null);
        } finally {
          rpcActiveCount -= 1;
          rpcInFlight.delete(assetPath);
          if (rpcQueue.length > 0) {
            const next = rpcQueue.shift();
            next();
          }
        }
      };
      if (rpcActiveCount < RPC_MAX_CONCURRENT) run();
      else rpcQueue.push(run);
    });
    rpcInFlight.set(assetPath, p);
    return p;
  }

  const state = {
    project: 'all',
    conversationId: '',
    conversationTitle: '',
    type: 'all',
    starredOnly: false,
    buckets: new Set(['creations', 'steps', 'browser']),
    view: 'feed',
    search: '',
    posts: [],
    nextCursor: null,
    loading: false,
    stats: null,
    attention: { items: [], counts: { needsInput: 0, completed: 0, running: 0, totalUnread: 0 } },
    agentApiAvailable: false,
    projectIcons: new Map(),
    isRemote: false,
    isLocalMachine: false,
    connected: false,
    pendingItems: new Map(),
    deferredInstallPrompt: null,
    timelineScrollY: 0,
    threadView: {
      open: false,
      conversationId: '',
      data: null,
      signature: '',
      optimistic: [],
      attachedMedia: null,
      draftAttachments: [],
      sending: false,
      pollTimer: null,
      inlinePosts: new Map(),
    },
    viewer: {
      items: [],
      index: 0,
      post: null,
      panel: 'closed', // 'closed' | 'info' | 'comments'
      zoomed: false,
      comments: [],
      draftAttachments: [],
      rateIdx: 0,
      showRemaining: true,
      muted: false,
      attachTimestamp: true,
    },
  };

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
  });

  const urlFor = (p) => {
    const base = `${apiBase}${p}`;
    if (!authToken) return base;
    return `${base}${base.includes('?') ? '&' : '?'}t=${encodeURIComponent(authToken)}`;
  };
  const thumbPath = (item) => `/thumb/${item.id}?v=${item.mtimeMs}`;
  const mediaPath = (item, download = false) =>
    `/media/${item.id}?v=${item.mtimeMs}${download ? '&download=1' : ''}`;
  const projectIconPath = (name) => {
    const v = state.projectIcons.get(name);
    if (!v) return '';
    return `/api/project-icon/${encodeURIComponent(name)}?v=${v}`;
  };
  const thumbUrl = (item) => urlFor(thumbPath(item));
  const mediaUrl = (item, download = false) => urlFor(mediaPath(item, download));
  const projectIconUrl = (name) => {
    const p = projectIconPath(name);
    return p ? urlFor(p) : '';
  };
  const imgSrcAttr = (assetPath) => {
    if (!mcpTransport) return `src="${urlFor(assetPath)}"`;
    const cached = rpcBlobCache.get(assetPath);
    if (cached) return `src="${cached}"`;
    return `src="${TRANSPARENT_PX}" data-zg-asset="${escapeHtml(assetPath)}"`;
  };
  const renderAvatarInner = (name) => {
    const p = projectIconPath(name);
    if (p) {
      return `<img class="zg-avatar-img" ${imgSrcAttr(p)} alt="${escapeHtml(name)}" loading="lazy">`;
    }
    return escapeHtml(avatarInitials(name));
  };

  rootEl.innerHTML = `
    <div class="zg-shell">
      <div class="zg-column">
        <!-- TIMELINE VIEW -->
        <div class="zg-timeline-view" id="zg-timeline-view">
          <header class="zg-topbar">
            <div class="zg-header-row" id="zg-header-row">
              <a class="zg-brand" href="#top" id="zg-home-btn" aria-label="ZeroGravity Home" title="ZeroGravity">
                ${BRAND_MARK}
                <span class="zg-live-dot offline" id="zg-live-dot" title="Connecting…"></span>
              </a>

              <div class="zg-search-bar" id="zg-search-bar">
                <span style="color:var(--zg-text-2);display:grid">${ICONS.search}</span>
                <input class="zg-search-input" id="zg-search" type="search" placeholder="Search ZeroGravity" aria-label="Search timeline">
                <button type="button" class="zg-circle-btn" id="zg-search-close" style="inline-size:26px;block-size:26px" aria-label="Close search">${ICONS.close}</button>
              </div>

              <div class="zg-header-right">
                <button type="button" class="zg-proj-trigger" id="zg-proj-trigger" aria-haspopup="dialog" title="Switch project">
                  <span class="zg-proj-trigger-dot all" id="zg-proj-trigger-dot"></span>
                  <span class="zg-proj-trigger-label" id="zg-proj-trigger-label">All projects</span>
                  <span style="color:var(--zg-text-2);display:grid">${ICONS.chevronDown}</span>
                </button>
                <button type="button" class="zg-circle-btn" id="zg-search-toggle" aria-label="Search" title="Search">${ICONS.search}</button>
                <button type="button" class="zg-circle-btn" id="zg-options-btn" aria-label="Appearance, layout, and sources" title="Appearance & options">${ICONS.tune}</button>
                <button type="button" class="zg-circle-btn" id="zg-share-btn" aria-label="Connect Wi-Fi or Cloudflare" title="Wi-Fi & Cloudflare">${ICONS.connect}</button>
              </div>
            </div>

            <nav class="zg-tabs" id="zg-tabs" role="tablist" aria-label="Media type"></nav>
          </header>

          <div class="zg-thread-banner" id="zg-thread-banner" hidden>
            <button type="button" class="zg-circle-btn" id="zg-thread-back" style="inline-size:30px;block-size:30px" aria-label="Back to timeline">${ICONS.back}</button>
            <span class="zg-thread-banner-title" id="zg-thread-banner-title"></span>
            <button type="button" class="zg-btn-tonal" id="zg-thread-copy" title="Copy title for ⌘K">⌘K title</button>
          </div>

          <section class="zg-attention-strip" id="zg-attention-strip" hidden aria-label="Threads needing attention"></section>

          <div class="zg-inline-new-wrap" id="zg-inline-new-wrap">
            <div class="zg-inline-new-inner">
              <button type="button" class="zg-inline-new-btn" id="zg-inline-new-btn"></button>
            </div>
          </div>

          <button type="button" class="zg-new-drops" id="zg-new-drops"></button>

          <main class="zg-main">
            <section id="zg-content" class="zg-feed" aria-live="polite"></section>
            <div id="zg-sentinel" class="zg-sentinel"></div>
          </main>
        </div>

        <!-- FULL CONVERSATION THREAD VIEW -->
        <section class="zg-thread-view" id="zg-thread-view" hidden aria-label="Conversation thread">
          <header class="zg-thread-top">
            <button type="button" class="zg-circle-btn" id="zg-tv-back" aria-label="Back to feed">${ICONS.back}</button>
            <span id="zg-tv-avatar"></span>
            <div class="zg-thread-head-info">
              <div class="zg-thread-head-title" id="zg-tv-title">Thread</div>
              <div class="zg-thread-head-sub" id="zg-tv-sub"></div>
            </div>
            <button type="button" class="zg-circle-btn" id="zg-tv-copy-title" title="Copy title for ⌘K quick jump in Antigravity">${ICONS.shareLink}</button>
          </header>

          <div class="zg-thread-stream" id="zg-tv-stream"></div>

          <form class="zg-thread-composer-wrap" id="zg-tv-form">
            <div class="zg-bridge-hint" id="zg-tv-bridge-hint" hidden></div>
            <div class="zg-attach-chip" id="zg-tv-attach" hidden>
              <span id="zg-tv-attach-label"></span>
              <button type="button" id="zg-tv-attach-clear" aria-label="Remove attachment">${ICONS.close}</button>
            </div>
            <div class="zg-attach-strip" id="zg-tv-attachments" hidden></div>
            <div class="zg-composer-box">
              <button type="button" class="zg-attach-btn" id="zg-tv-attach-btn" aria-label="Attach image or file" title="Attach image or file">${ICONS.paperclip}</button>
              <input type="file" id="zg-tv-file" multiple hidden>
              <textarea class="zg-composer-input" id="zg-tv-input" rows="1" placeholder="Message this thread… (paste or drop images/files)"></textarea>
              <button type="submit" class="zg-send-btn" id="zg-tv-send" aria-label="Send message">${ICONS.arrowUp}</button>
            </div>
          </form>
        </section>
      </div>
    </div>

    <!-- Full-Viewport X-Style Media & Video Viewer (playsinline, never forces orientation) -->
    <dialog class="zg-viewer" id="zg-viewer" closedby="any" aria-labelledby="zg-viewer-title" data-panel="closed">
      <div class="zg-viewer-stage" id="zg-viewer-stage">
        <div class="zg-viewer-top">
          <div class="zg-viewer-left">
            <form method="dialog">
              <button type="submit" class="zg-glass-btn" aria-label="Back">${ICONS.back}</button>
            </form>
            <span class="zg-viewer-counter" id="zg-viewer-counter" hidden></span>
          </div>
          <div class="zg-viewer-right">
            <button type="button" class="zg-glass-btn" id="zg-v-zoom" aria-label="Toggle zoom" title="Zoom (Z)">${ICONS.zoomIn}</button>
            <button type="button" class="zg-glass-btn" id="zg-v-info" aria-label="Details" title="Details (I)">${ICONS.more}</button>
          </div>
        </div>

        <button type="button" class="zg-viewer-arrow prev" id="zg-v-prev" aria-label="Previous" hidden>${ICONS.chevLeft}</button>
        <button type="button" class="zg-viewer-arrow next" id="zg-v-next" aria-label="Next" hidden>${ICONS.chevRight}</button>

        <div class="zg-viewer-canvas" id="zg-viewer-canvas"></div>
        <div class="zg-play-hud" id="zg-play-hud">${ICONS.play}</div>

        <div class="zg-viewer-bottom">
          <div class="zg-v-author" id="zg-v-author"></div>
          <div class="zg-viewer-caption" id="zg-viewer-caption"></div>
          <div class="zg-v-pills">
            <button type="button" class="zg-v-pill" id="zg-v-comment" aria-label="Comments">
              ${ICONS.comment}
              <span id="zg-v-comment-count">Comment</span>
            </button>
            <button type="button" class="zg-v-pill" id="zg-v-star" aria-label="Star">
              ${ICONS.star}
              <span>Star</span>
            </button>
            <button type="button" class="zg-v-pill" id="zg-v-copyimg" aria-label="Copy image" title="Copy image (⌘C)">
              ${ICONS.copy}
              <span>Copy</span>
            </button>
            <button type="button" class="zg-v-pill" id="zg-v-download" aria-label="Save">
              ${ICONS.download}
              <span>Save</span>
            </button>
            <button type="button" class="zg-v-pill" id="zg-v-copyref" aria-label="Copy Antigravity reference" title="Copy file reference for Antigravity">
              ${ICONS.shareLink}
            </button>
          </div>

          <div class="zg-v-transport" id="zg-v-transport" hidden>
            <div class="zg-scrub-track" id="zg-scrub-track" role="slider" aria-label="Seek video" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
              <div class="zg-scrub-rail">
                <div class="zg-scrub-fill" id="zg-scrub-fill"></div>
              </div>
            </div>
            <div class="zg-transport-row">
              <div class="zg-transport-left">
                <button type="button" class="zg-t-btn" id="zg-t-play" aria-label="Play or pause">${ICONS.pause}</button>
                <button type="button" class="zg-t-time" id="zg-t-time" title="Toggle remaining/elapsed">-0:00</button>
              </div>
              <div class="zg-transport-right">
                <button type="button" class="zg-t-btn" id="zg-t-rate" title="Playback speed">1x</button>
                <button type="button" class="zg-t-btn" id="zg-t-mute" aria-label="Mute or unmute">${ICONS.volOn}</button>
              </div>
            </div>
          </div>

          <div class="zg-filmstrip" id="zg-viewer-filmstrip" hidden></div>
        </div>
      </div>

      <aside class="zg-viewer-drawer" id="zg-viewer-drawer" aria-label="Viewer drawer">
        <div class="zg-modal-head">
          <h1 id="zg-viewer-title">Details</h1>
          <button type="button" class="zg-circle-btn" id="zg-v-drawer-close" aria-label="Close panel">${ICONS.close}</button>
        </div>
        <div id="zg-drawer-content" style="display:flex;flex-direction:column;flex:1 1 auto;min-block-size:0"></div>
      </aside>
      <span class="zg-ctx-anchor" id="zg-ctx-anchor-viewer" aria-hidden="true"></span>
      <div popover="auto" class="zg-ctx-menu" id="zg-ctx-menu-viewer">
        <div class="zg-ctx-list" focusgroup="menu nomemory" aria-label="Media actions"></div>
      </div>
    </dialog>

    <!-- Project Picker -->
    <dialog class="zg-project-dialog" id="zg-project-dialog" closedby="any" aria-labelledby="zg-proj-dialog-title">
      <div class="zg-modal-head">
        <h1 id="zg-proj-dialog-title">Projects</h1>
        <form method="dialog">
          <button type="submit" class="zg-circle-btn" aria-label="Close">${ICONS.close}</button>
        </form>
      </div>
      <div class="zg-proj-list" id="zg-proj-list"></div>
    </dialog>

    <!-- Options Sheet -->
    <dialog class="zg-options-sheet" id="zg-options-dialog" closedby="any" aria-labelledby="zg-opt-title">
      <div class="zg-modal-head">
        <h1 id="zg-opt-title">Options</h1>
        <form method="dialog">
          <button type="submit" class="zg-circle-btn" aria-label="Close">${ICONS.close}</button>
        </form>
      </div>
      <div class="zg-sheet-body" id="zg-options-body"></div>
    </dialog>

    <!-- Connect Sheet -->
    <dialog class="zg-sheet" id="zg-share-dialog" closedby="any" aria-labelledby="zg-share-title">
      <div class="zg-modal-head">
        <h1 id="zg-share-title">Connect</h1>
        <form method="dialog">
          <button type="submit" class="zg-circle-btn" aria-label="Close">${ICONS.close}</button>
        </form>
      </div>
      <div class="zg-sheet-body" id="zg-share-body">Loading…</div>
    </dialog>

    <span class="zg-ctx-anchor" id="zg-ctx-anchor-main" aria-hidden="true"></span>
    <div popover="auto" class="zg-ctx-menu" id="zg-ctx-menu-main">
      <div class="zg-ctx-list" focusgroup="menu nomemory" aria-label="Media actions"></div>
    </div>

    <div class="zg-toast" id="zg-toast" popover="manual" role="status" aria-live="polite"></div>
  `;

  const el = {
    timelineView: rootEl.querySelector('#zg-timeline-view'),
    threadView: rootEl.querySelector('#zg-thread-view'),
    tvBack: rootEl.querySelector('#zg-tv-back'),
    tvAvatar: rootEl.querySelector('#zg-tv-avatar'),
    tvTitle: rootEl.querySelector('#zg-tv-title'),
    tvSub: rootEl.querySelector('#zg-tv-sub'),
    tvCopyTitle: rootEl.querySelector('#zg-tv-copy-title'),
    tvStream: rootEl.querySelector('#zg-tv-stream'),
    tvForm: rootEl.querySelector('#zg-tv-form'),
    tvBridgeHint: rootEl.querySelector('#zg-tv-bridge-hint'),
    tvAttach: rootEl.querySelector('#zg-tv-attach'),
    tvAttachLabel: rootEl.querySelector('#zg-tv-attach-label'),
    tvAttachClear: rootEl.querySelector('#zg-tv-attach-clear'),
    tvAttachments: rootEl.querySelector('#zg-tv-attachments'),
    tvAttachBtn: rootEl.querySelector('#zg-tv-attach-btn'),
    tvFile: rootEl.querySelector('#zg-tv-file'),
    tvInput: rootEl.querySelector('#zg-tv-input'),
    tvSend: rootEl.querySelector('#zg-tv-send'),
    headerRow: rootEl.querySelector('#zg-header-row'),
    liveDot: rootEl.querySelector('#zg-live-dot'),
    search: rootEl.querySelector('#zg-search'),
    searchToggle: rootEl.querySelector('#zg-search-toggle'),
    searchClose: rootEl.querySelector('#zg-search-close'),
    projTrigger: rootEl.querySelector('#zg-proj-trigger'),
    projTriggerDot: rootEl.querySelector('#zg-proj-trigger-dot'),
    projTriggerLabel: rootEl.querySelector('#zg-proj-trigger-label'),
    optionsBtn: rootEl.querySelector('#zg-options-btn'),
    shareBtn: rootEl.querySelector('#zg-share-btn'),
    tabs: rootEl.querySelector('#zg-tabs'),
    threadBanner: rootEl.querySelector('#zg-thread-banner'),
    attentionStrip: rootEl.querySelector('#zg-attention-strip'),
    threadBack: rootEl.querySelector('#zg-thread-back'),
    threadBannerTitle: rootEl.querySelector('#zg-thread-banner-title'),
    threadCopy: rootEl.querySelector('#zg-thread-copy'),
    inlineNewWrap: rootEl.querySelector('#zg-inline-new-wrap'),
    inlineNewBtn: rootEl.querySelector('#zg-inline-new-btn'),
    newDrops: rootEl.querySelector('#zg-new-drops'),
    content: rootEl.querySelector('#zg-content'),
    sentinel: rootEl.querySelector('#zg-sentinel'),
    viewer: rootEl.querySelector('#zg-viewer'),
    viewerStage: rootEl.querySelector('#zg-viewer-stage'),
    viewerCanvas: rootEl.querySelector('#zg-viewer-canvas'),
    playHud: rootEl.querySelector('#zg-play-hud'),
    viewerCounter: rootEl.querySelector('#zg-viewer-counter'),
    vAuthor: rootEl.querySelector('#zg-v-author'),
    viewerCaption: rootEl.querySelector('#zg-viewer-caption'),
    viewerFilmstrip: rootEl.querySelector('#zg-viewer-filmstrip'),
    viewerTitle: rootEl.querySelector('#zg-viewer-title'),
    drawerContent: rootEl.querySelector('#zg-drawer-content'),
    vPrev: rootEl.querySelector('#zg-v-prev'),
    vNext: rootEl.querySelector('#zg-v-next'),
    vZoom: rootEl.querySelector('#zg-v-zoom'),
    vStar: rootEl.querySelector('#zg-v-star'),
    vCopyImg: rootEl.querySelector('#zg-v-copyimg'),
    vComment: rootEl.querySelector('#zg-v-comment'),
    vCommentCount: rootEl.querySelector('#zg-v-comment-count'),
    vDownload: rootEl.querySelector('#zg-v-download'),
    vCopyRef: rootEl.querySelector('#zg-v-copyref'),
    vInfo: rootEl.querySelector('#zg-v-info'),
    vDrawerClose: rootEl.querySelector('#zg-v-drawer-close'),
    ctxAnchorMain: rootEl.querySelector('#zg-ctx-anchor-main'),
    ctxMenuMain: rootEl.querySelector('#zg-ctx-menu-main'),
    ctxAnchorViewer: rootEl.querySelector('#zg-ctx-anchor-viewer'),
    ctxMenuViewer: rootEl.querySelector('#zg-ctx-menu-viewer'),
    vTransport: rootEl.querySelector('#zg-v-transport'),
    scrubTrack: rootEl.querySelector('#zg-scrub-track'),
    scrubFill: rootEl.querySelector('#zg-scrub-fill'),
    tPlay: rootEl.querySelector('#zg-t-play'),
    tTime: rootEl.querySelector('#zg-t-time'),
    tRate: rootEl.querySelector('#zg-t-rate'),
    tMute: rootEl.querySelector('#zg-t-mute'),
    projectDialog: rootEl.querySelector('#zg-project-dialog'),
    projList: rootEl.querySelector('#zg-proj-list'),
    optionsDialog: rootEl.querySelector('#zg-options-dialog'),
    optionsBody: rootEl.querySelector('#zg-options-body'),
    shareDialog: rootEl.querySelector('#zg-share-dialog'),
    shareBody: rootEl.querySelector('#zg-share-body'),
    toast: rootEl.querySelector('#zg-toast'),
    homeBtn: rootEl.querySelector('#zg-home-btn'),
  };

  installDialogFallback(el.viewer);
  installDialogFallback(el.projectDialog);
  installDialogFallback(el.optionsDialog);
  installDialogFallback(el.shareDialog);

  const supportsPopover = Object.hasOwn(HTMLElement.prototype, 'popover');
  let toastTimer = null;
  let toastHideTimer = null;
  let lastToastMsg = '';
  function showToast(msg, { actionLabel = '', onAction = null, duration = 2200 } = {}) {
    let text = String(msg || '');
    if (text === lastToastMsg) text += '\u00A0';
    lastToastMsg = text;

    // Ensure toast sits inside an open modal dialog so it stays above & clickable in the top layer
    const openDialog = rootEl.querySelector('dialog[open]');
    const targetHost = openDialog || rootEl;
    if (el.toast.parentElement !== targetHost) {
      try {
        if (supportsPopover && el.toast.matches(':popover-open')) el.toast.hidePopover();
      } catch {
        // ignore
      }
      targetHost.appendChild(el.toast);
    }

    el.toast.innerHTML = '';
    const span = document.createElement('span');
    span.textContent = text;
    el.toast.appendChild(span);

    if (actionLabel && typeof onAction === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'zg-toast-action';
      btn.textContent = actionLabel;
      btn.addEventListener('click', () => {
        onAction();
        el.toast.classList.remove('visible');
      });
      el.toast.appendChild(btn);
    }

    clearTimeout(toastTimer);
    clearTimeout(toastHideTimer);
    if (supportsPopover) {
      try {
        if (!el.toast.matches(':popover-open')) el.toast.showPopover();
      } catch {
        // ignore
      }
    }
    requestAnimationFrame(() => el.toast.classList.add('visible'));
    const ttl = actionLabel ? Math.max(duration, 3800) : duration;
    toastTimer = setTimeout(() => {
      el.toast.classList.remove('visible');
      toastHideTimer = setTimeout(() => {
        if (supportsPopover && !el.toast.classList.contains('visible')) {
          try {
            if (el.toast.matches(':popover-open')) el.toast.hidePopover();
          } catch {
            // ignore
          }
        }
      }, 180);
    }, ttl);
  }

  function legacyCopyText(text) {
    const previousFocus = document.activeElement;
    const field = Object.assign(document.createElement('textarea'), { value: text });
    field.setAttribute('readonly', '');
    field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0;pointer-events:none';
    const host = rootEl.querySelector('dialog[open]') || document.body;
    host.append(field);
    field.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      field.remove();
      previousFocus?.focus?.({ preventScroll: true });
    }
  }

  async function copyTextSmart(text, okMsg = 'Copied') {
    const str = String(text ?? '');
    if (!str) return false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(str);
        if (okMsg) showToast(okMsg);
        return true;
      }
    } catch {
      // fall through
    }
    if (legacyCopyText(str)) {
      if (okMsg) showToast(okMsg);
      return true;
    }
    if (state.isLocalMachine) {
      try {
        await apiJson('/api/clipboard/text', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: str }),
        });
        if (okMsg) showToast(okMsg);
        return true;
      } catch {
        // fall through
      }
    }
    showToast('Copy failed');
    return false;
  }

  async function copyImageInBrowser(item) {
    if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
      throw new Error('Clipboard image API unavailable');
    }
    const pngPromise = (async () => {
      let blob;
      if (mcpTransport) {
        const res = await mcpTransport.asset(mediaPath(item), 6 * 1024 * 1024);
        if (!res?.ok || !res.blob) throw new Error('Asset unavailable');
        blob = res.blob;
      } else {
        const res = await fetch(mediaUrl(item));
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        blob = await res.blob();
      }
      if (blob.type === 'image/png') return blob;
      const bitmap = await createImageBitmap(blob);
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(bitmap, 0, 0);
      bitmap.close();
      return await new Promise((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('PNG encode failed'))),
          'image/png',
        );
      });
    })();
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngPromise })]);
  }

  async function copyImageSmart(item) {
    if (!item || item.mediaType !== 'image') return false;
    if (state.isLocalMachine) {
      try {
        await apiJson(`/api/media/${item.id}/copy-image`, { method: 'POST' });
        showToast('Copied image');
        return true;
      } catch {
        // fall through to browser Clipboard API
      }
    }
    try {
      await copyImageInBrowser(item);
      showToast('Copied image');
      return true;
    } catch {
      showToast('Could not copy image');
      return false;
    }
  }

  async function triggerBrowserDownload(item) {
    if (mcpTransport) {
      const url = await fetchRpcAssetUrl(mediaPath(item), 6 * 1024 * 1024);
      if (!url) {
        showToast('Start Cloudflare Tunnel to download large files on mobile');
        return;
      }
      const a = document.createElement('a');
      a.href = url;
      a.download = item.filename || 'media';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }
    const a = document.createElement('a');
    a.href = mediaUrl(item, true);
    a.download = item.filename || 'media';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function revealSavedPath(savedPath) {
    if (!savedPath || !state.isLocalMachine) return;
    try {
      await apiJson('/api/reveal-saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: savedPath }),
      });
    } catch {
      // ignore
    }
  }

  async function revealItemInFinder(item) {
    if (!item || !state.isLocalMachine) return;
    try {
      await apiJson(`/api/media/${item.id}/reveal`, { method: 'POST' });
      showToast('Revealed in Finder');
    } catch {
      showToast('Could not open Finder');
    }
  }

  async function saveMediaToDownloadsSmart(item) {
    if (!item) return;
    if (state.isLocalMachine) {
      try {
        const res = await apiJson(`/api/media/${item.id}/save-downloads`, { method: 'POST' });
        showToast(`Saved to Downloads`, {
          actionLabel: 'Finder',
          onAction: () => revealSavedPath(res.savedPath),
        });
        return;
      } catch {
        // fall through to browser download
      }
    }
    triggerBrowserDownload(item);
    showToast(`Downloading ${item.filename}`);
  }

  async function saveMediaAsSmart(item) {
    if (!item) return;
    if (state.isLocalMachine) {
      try {
        const res = await apiJson(`/api/media/${item.id}/save-as`, { method: 'POST' });
        if (res.canceled) return;
        if (res.ok) {
          showToast(`Saved ${res.filename}`, {
            actionLabel: 'Finder',
            onAction: () => revealSavedPath(res.savedPath),
          });
          return;
        }
      } catch {
        // fall through
      }
    }
    if (typeof window.showSaveFilePicker === 'function') {
      try {
        const handle = await window.showSaveFilePicker({ suggestedName: item.filename });
        const resp = await fetch(mediaUrl(item));
        const writable = await handle.createWritable();
        await resp.body.pipeTo(writable);
        showToast(`Saved ${handle.name || item.filename}`);
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    triggerBrowserDownload(item);
    showToast(`Downloading ${item.filename}`);
  }

  function findMediaItemById(itemId) {
    if (!itemId) return null;
    for (const p of state.posts) {
      for (const it of p.items) {
        if (it.id === itemId) return { item: it, post: p };
      }
    }
    for (const p of state.threadView.inlinePosts.values()) {
      for (const it of p.items) {
        if (it.id === itemId) return { item: it, post: p };
      }
    }
    for (const it of state.viewer.items) {
      if (it.id === itemId) return { item: it, post: state.viewer.post };
    }
    return null;
  }

  async function apiJson(path, opts = {}) {
    if (mcpTransport) {
      let body = opts.body;
      if (typeof body === 'string') {
        try {
          body = JSON.parse(body);
        } catch {
          // keep string
        }
      }
      return mcpTransport.rpc({
        method: opts.method || 'GET',
        path,
        body,
      });
    }
    const headers = { ...(opts.headers || {}) };
    if (authToken) headers['X-ZeroGravity-Token'] = authToken;
    const res = await fetch(urlFor(path), { ...opts, headers });
    if (!res.ok) {
      const errData = await res.json().catch(() => null);
      throw new Error(errData?.error || `HTTP ${res.status}`);
    }
    return res.json();
  }

  // In MCP RPC mode (Antigravity Remote mobile without direct HTTP/tunnel),
  // automatically hydrate [data-zg-asset] images via zg_asset -> cached blob: URLs
  if (mcpTransport) {
    const hydrateAssetNode = (node) => {
      const assetPath = node.dataset.zgAsset;
      if (!assetPath || node.dataset.zgAssetLoading === '1') return;
      node.dataset.zgAssetLoading = '1';
      fetchRpcAssetUrl(assetPath).then((objUrl) => {
        if (objUrl && node.isConnected) {
          if (node.tagName === 'VIDEO') node.poster = objUrl;
          else node.src = objUrl;
          node.removeAttribute('data-zg-asset');
        }
        delete node.dataset.zgAssetLoading;
      });
    };

    const assetObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          assetObserver.unobserve(entry.target);
          hydrateAssetNode(entry.target);
        }
      },
      { rootMargin: '320px 0px' },
    );

    const watchAssetsIn = (container) => {
      if (!container || container.nodeType !== 1) return;
      const targets = container.matches?.('[data-zg-asset]')
        ? [container]
        : [...(container.querySelectorAll?.('[data-zg-asset]') || [])];
      for (const node of targets) {
        if (node.closest('#zg-viewer')) hydrateAssetNode(node);
        else assetObserver.observe(node);
      }
    };

    const mo = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const added of m.addedNodes) watchAssetsIn(added);
      }
    });
    mo.observe(rootEl, { childList: true, subtree: true });
  }

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReducedMotion = reducedMotionQuery.matches;
  reducedMotionQuery.addEventListener('change', (e) => {
    prefersReducedMotion = e.matches;
    if (prefersReducedMotion) {
      for (const v of el.content.querySelectorAll('video')) {
        v.removeAttribute('autoplay');
        v.pause();
      }
    }
  });

  const visibleVideos = new Set();
  const videoObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const video = entry.target;
        if (entry.isIntersecting) {
          visibleVideos.add(video);
          if (!prefersReducedMotion && !el.viewer.open) {
            video.play().catch(() => {
              video.muted = true;
              video.play().catch(() => {});
            });
          }
        } else {
          visibleVideos.delete(video);
          video.pause();
        }
      }
    },
    { threshold: 0.25 },
  );

  const waveObserver = new IntersectionObserver(
    (entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const container = entry.target;
        observer.unobserve(container);
        hydrateWaveform(container);
      }
    },
    { rootMargin: '250px 0px' },
  );

  async function hydrateWaveform(container) {
    const itemId = container.dataset.waveId;
    if (!itemId || container.dataset.loaded === '1') return;
    container.dataset.loaded = '1';
    try {
      const data = await apiJson(`/api/waveform/${itemId}`);
      const peaks = data.peaks || [];
      container.innerHTML = peaks
        .map(
          (p, idx) =>
            `<span class="zg-wave-bar" data-idx="${idx}" style="block-size:${Math.max(12, Math.round(p * 100))}%"></span>`,
        )
        .join('');
      const durEl = container.closest('.zg-audio-card')?.querySelector('[data-audio-dur]');
      if (durEl && data.durationSec) durEl.textContent = formatDuration(data.durationSec);
    } catch {
      // keep placeholder bars
    }
  }

  function renderTabs() {
    const unreadCount = state.attention?.counts?.totalUnread || 0;
    const tabs = [
      { id: 'all', label: 'All' },
      { id: 'updates', label: 'Updates', badge: unreadCount },
      { id: 'image', label: 'Images' },
      { id: 'video', label: 'Video' },
      { id: 'audio', label: 'Audio' },
      { id: 'starred', label: 'Starred' },
    ];
    el.tabs.innerHTML = tabs
      .map((t) => {
        const active =
          (t.id === 'starred' && state.starredOnly) ||
          (!state.starredOnly && state.type === t.id);
        const badgeHtml = t.badge > 0 ? `<span class="zg-tab-badge">${t.badge > 99 ? '99+' : t.badge}</span>` : '';
        return `<button type="button" class="zg-tab ${active ? 'active' : ''}" data-type="${t.id}" role="tab" aria-selected="${active}">${t.label}${badgeHtml}</button>`;
      })
      .join('');
  }

  function renderAttentionStrip() {
    if (!el.attentionStrip) return;
    const items = state.attention?.items || [];
    const counts = state.attention?.counts || {};
    if (items.length === 0 || state.conversationId) {
      el.attentionStrip.hidden = true;
      el.attentionStrip.innerHTML = '';
      return;
    }

    const pills = [];
    if (counts.needsInput > 0) {
      pills.push(`<span class="zg-att-count-pill is-needs-input">${counts.needsInput} waiting</span>`);
    }
    if (counts.completed > 0) {
      pills.push(`<span class="zg-att-count-pill is-completed">${counts.completed} completed</span>`);
    }

    el.attentionStrip.hidden = false;
    el.attentionStrip.innerHTML = `
      <div class="zg-att-header">
        <span>Needs attention</span>
        <span class="zg-att-pills">${pills.join('')}</span>
        <button type="button" class="zg-att-clear" id="zg-att-clear-all">Clear all</button>
      </div>
      <div class="zg-att-rail">
        ${items
          .map((it) => {
            const cls = it.statusKind === 'needs_input' ? 'is-needs-input' : 'is-completed';
            const badgeText = it.statusKind === 'needs_input' ? 'Needs input' : 'Completed';
            const hasIcon = Boolean(projectIconUrl(it.projectName));
            return `
              <div class="zg-att-card ${cls}" role="button" tabindex="0" data-att-open="${escapeHtml(it.rootConversationId)}">
                <button type="button" class="zg-att-dismiss" data-att-dismiss="${escapeHtml(it.rootConversationId)}" aria-label="Dismiss" title="Dismiss">×</button>
                <div class="zg-att-card-top">
                  <span class="zg-avatar ${hasIcon ? 'has-icon' : ''}" style="inline-size:26px;block-size:26px;font-size:0.65rem;background:${avatarColor(it.projectName)}">${renderAvatarInner(it.projectName)}</span>
                  <div class="zg-att-card-meta">
                    <div class="zg-att-card-proj">
                      <span>${escapeHtml(it.projectName)}</span>
                      <span class="zg-att-card-time">· ${badgeText} · ${formatRelTime(it.updatedAt)}</span>
                    </div>
                    <div class="zg-att-card-title">${escapeHtml(it.threadTitle)}</div>
                  </div>
                </div>
                <div class="zg-att-card-summary">${escapeHtml(it.summary)}</div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;

    el.attentionStrip.querySelector('#zg-att-clear-all')?.addEventListener('click', async () => {
      try {
        await apiJson('/api/attention/clear', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ project: state.project, dismiss: false }),
        });
        await loadAttention();
      } catch {
        showToast('Could not clear attention strip');
      }
    });

    el.attentionStrip.querySelectorAll('[data-att-dismiss]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const convId = btn.dataset.attDismiss;
        await markThreadAttentionSeen(convId, { dismiss: true });
      });
    });

    el.attentionStrip.querySelectorAll('[data-att-open]').forEach((card) => {
      const open = () => {
        const convId = card.dataset.attOpen;
        if (convId) openThreadView(convId);
      };
      card.addEventListener('click', open);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
    });
  }

  async function loadAttention() {
    try {
      const q = state.project && state.project !== 'all'
        ? `?project=${encodeURIComponent(state.project)}`
        : '';
      const data = await apiJson(`/api/attention${q}`);
      state.attention = {
        items: data.items || [],
        counts: data.counts || { needsInput: 0, completed: 0, running: 0, totalUnread: 0 },
      };
      renderTabs();
      renderAttentionStrip();
    } catch {
      // retry quietly
    }
  }

  async function markThreadAttentionSeen(convId, { dismiss = false } = {}) {
    if (!convId) return;
    try {
      await apiJson(`/api/conversations/${encodeURIComponent(convId)}/seen`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dismiss }),
      });
      if (dismiss) {
        state.posts = state.posts.filter(
          (p) => !(p.kind === 'status' && p.rootConversationId === convId),
        );
        renderFeed({ append: false });
      }
      await loadAttention();
    } catch {
      // ignore
    }
  }

  function renderProjectTrigger() {
    const isAll = state.project === 'all';
    el.projTrigger.classList.toggle('filtered', !isAll);
    el.projTriggerLabel.textContent = isAll ? 'All projects' : state.project;
    if (isAll) {
      el.projTriggerDot.className = 'zg-proj-trigger-dot all';
      el.projTriggerDot.style.background = '';
      el.projTriggerDot.innerHTML = '';
    } else {
      const iconPath = projectIconPath(state.project);
      el.projTriggerDot.className = 'zg-proj-trigger-dot';
      if (iconPath) {
        el.projTriggerDot.style.background = 'transparent';
        el.projTriggerDot.innerHTML = `<img ${imgSrcAttr(iconPath)} alt="">`;
      } else {
        el.projTriggerDot.style.background = avatarColor(state.project);
        el.projTriggerDot.innerHTML = '';
      }
    }

    const existingDot = el.shareBtn.querySelector('.zg-btn-dot');
    if (state.stats?.tunnel?.status === 'running') {
      if (!existingDot) {
        const dot = document.createElement('span');
        dot.className = 'zg-btn-dot';
        el.shareBtn.appendChild(dot);
      }
      el.shareBtn.title = `Cloudflare live: ${state.stats.tunnel.url || 'Connected'}`;
    } else if (existingDot) {
      existingDot.remove();
      el.shareBtn.title = 'Wi-Fi & Cloudflare';
    }
  }

  function renderProjectPicker() {
    const stats = state.stats || { total: 0, projects: [] };
    const rows = [
      {
        name: 'all',
        label: 'All projects',
        count: stats.total || 0,
        isLive: (stats.projects || []).some((p) => p.isLive),
        isAll: true,
      },
      ...(stats.projects || []).map((p) => ({
        name: p.name,
        label: p.name,
        count: p.count,
        isLive: p.isLive,
        isAntigravityProject: p.isAntigravityProject,
        conversationCount: p.conversationCount || 0,
        isAll: false,
      })),
    ];

    el.projList.innerHTML = rows
      .map((p) => {
        const active = state.project === p.name;
        const hasIcon = Boolean(!p.isAll && projectIconUrl(p.name));
        const avatarHtml = p.isAll
          ? `<span class="zg-proj-avatar all"><span class="zg-proj-trigger-dot all" style="inline-size:14px;block-size:14px"></span></span>`
          : `<span class="zg-proj-avatar ${hasIcon ? 'has-icon' : ''}" style="background:${avatarColor(p.name)}">${renderAvatarInner(p.name)}${p.isLive ? '<span class="zg-avatar-live" title="Active thread"></span>' : ''}</span>`;
        const metaText = p.isAll
          ? `${p.count.toLocaleString()} ${p.count === 1 ? 'item' : 'items'}`
          : p.count > 0
            ? `${p.count.toLocaleString()} ${p.count === 1 ? 'item' : 'items'}${p.isLive ? ' · Active now' : ''}`
            : `No media yet${p.conversationCount ? ` · ${p.conversationCount} ${p.conversationCount === 1 ? 'thread' : 'threads'}` : ''}`;
        return `
          <button type="button" class="zg-proj-item ${active ? 'active' : ''}" data-pick-project="${escapeHtml(p.name)}">
            ${avatarHtml}
            <span class="zg-proj-item-info">
              <div class="zg-proj-item-name">${escapeHtml(p.label)}</div>
              <div class="zg-proj-item-meta">${metaText}</div>
            </span>
            ${active ? `<span class="zg-proj-check">${ICONS.check}</span>` : ''}
          </button>
        `;
      })
      .join('');
  }

  function renderOptionsDialog() {
    const byBucket = state.stats?.byBucket || {};
    const buckets = [
      { id: 'creations', label: 'Artifacts & scratch', count: byBucket.creations || 0 },
      { id: 'steps', label: 'Thread outputs', count: byBucket.steps || 0 },
      { id: 'browser', label: 'Browser captures', count: byBucket.browser || 0 },
      { id: 'uploads', label: 'My uploads', count: byBucket.uploads || 0 },
    ];

    const curTheme = theme.getMode();
    const sysLabel = `Auto (${theme.getResolvedSystem()})`;

    el.optionsBody.innerHTML = `
      <div class="zg-opt-group">
        <div class="zg-opt-label">Appearance</div>
        <div class="zg-seg three" role="group" aria-label="Theme">
          <button type="button" data-set-theme="system" class="${curTheme === 'system' ? 'active' : ''}">${sysLabel}</button>
          <button type="button" data-set-theme="light" class="${curTheme === 'light' ? 'active' : ''}">Light</button>
          <button type="button" data-set-theme="dark" class="${curTheme === 'dark' ? 'active' : ''}">Dark</button>
        </div>
      </div>

      <div class="zg-opt-group">
        <div class="zg-opt-label">Layout</div>
        <div class="zg-seg" role="group" aria-label="Layout">
          <button type="button" data-set-view="feed" class="${state.view === 'feed' ? 'active' : ''}">Timeline</button>
          <button type="button" data-set-view="grid" class="${state.view === 'grid' ? 'active' : ''}">Media grid</button>
        </div>
      </div>

      <div class="zg-opt-group">
        <div class="zg-opt-label">Sources</div>
        <div>
          ${buckets
            .map(
              (b) => `
              <label class="zg-check-row">
                <span class="zg-check-left">
                  <input type="checkbox" data-bucket-toggle="${b.id}" ${state.buckets.has(b.id) ? 'checked' : ''}>
                  <span>${b.label}</span>
                </span>
                <span>${b.count.toLocaleString()}</span>
              </label>`,
            )
            .join('')}
        </div>
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;padding-block-start:0.4rem;border-block-start:1px solid var(--zg-border)">
        <span style="font-size:0.78rem;color:var(--zg-text-2)">${(state.stats?.total || 0).toLocaleString()} items</span>
        <button type="button" class="zg-btn-tonal" id="zg-rescan-now">Rescan</button>
      </div>
    `;

    el.optionsBody.querySelectorAll('[data-set-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        theme.setMode(btn.dataset.setTheme);
        renderOptionsDialog();
      });
    });

    el.optionsBody.querySelectorAll('[data-set-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.setView;
        if (next === state.view) return;
        state.view = next;
        renderOptionsDialog();
        loadFeed({ reset: true });
      });
    });

    el.optionsBody.querySelectorAll('[data-bucket-toggle]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const id = cb.dataset.bucketToggle;
        if (cb.checked) state.buckets.add(id);
        else if (state.buckets.size > 1) state.buckets.delete(id);
        else {
          cb.checked = true;
          return;
        }
        loadStats().then(() => {
          if (el.optionsDialog.open) renderOptionsDialog();
        });
        loadFeed({ reset: true });
      });
    });

    el.optionsBody.querySelector('#zg-rescan-now')?.addEventListener('click', async () => {
      await apiJson('/api/rescan', { method: 'POST' });
      el.optionsDialog.close();
      showToast('Rescanning…');
      loadStats();
    });
  }

  function renderPendingBanner() {
    const count = state.pendingItems.size;
    if (count === 0) {
      el.inlineNewWrap.classList.remove('visible');
      el.newDrops.classList.remove('visible');
      return;
    }

    const groups = new Set();
    const projectNames = [];
    for (const item of state.pendingItems.values()) {
      groups.add(`${item.rootConversationId}:${item.folderLabel}:${item.mediaType}`);
      if (!projectNames.includes(item.projectName) && projectNames.length < 3) {
        projectNames.push(item.projectName);
      }
    }

    const postCount = groups.size;
    const label =
      postCount === 1 && count === 1
        ? 'Show 1 new post'
        : postCount === 1
          ? `Show ${count} new items`
          : `Show ${postCount} new posts`;

    const miniAvatars = `<span class="zg-mini-avatars">${projectNames
      .map((name) => {
        const hasIcon = Boolean(projectIconUrl(name));
        return `<span class="zg-mini-avatar ${hasIcon ? 'has-icon' : ''}" style="background:${avatarColor(name)}">${renderAvatarInner(name)}</span>`;
      })
      .join('')}</span>`;

    el.inlineNewBtn.innerHTML = `${miniAvatars}<span>${label}</span>`;
    el.inlineNewWrap.classList.add('visible');

    el.newDrops.innerHTML = `${ICONS.arrowUp}${miniAvatars}<span>${postCount === 1 ? `${count} new` : `${postCount} new posts`}</span>`;
    el.newDrops.classList.toggle('visible', window.scrollY > 170);
  }

  window.addEventListener(
    'scroll',
    () => {
      if (state.pendingItems.size > 0) {
        el.newDrops.classList.toggle('visible', window.scrollY > 170);
      }
    },
    { passive: true },
  );

  function buildMediaInnerHtml(post, isAboveFold) {
    const head = post.items[0];
    if (post.mediaType === 'image') {
      const visible = post.items.slice(0, 4);
      const extraCount = post.items.length - 4;
      const layoutClass = `count-${visible.length}`;
      const photosHtml = visible
        .map((item, idx) => {
          const ar =
            visible.length === 1 && item.width && item.height
              ? `aspect-ratio:${item.width}/${item.height};`
              : '';
          const lazyAttr = isAboveFold && idx === 0 ? '' : 'loading="lazy"';
          const moreOverlay =
            idx === 3 && extraCount > 0 ? `<div class="zg-more-overlay">+${extraCount}</div>` : '';
          return `<div class="zg-photo" data-open-post="${post.postId}" data-open-idx="${idx}" data-item-id="${item.id}">
            <img ${imgSrcAttr(thumbPath(item))} alt="${escapeHtml(item.filename)}" ${lazyAttr} decoding="async" style="${ar}">
            ${moreOverlay}
          </div>`;
        })
        .join('');
      return `<div class="zg-collage ${layoutClass}">${photosHtml}</div>`;
    }
    if (post.mediaType === 'video') {
      const w = head.width || 960;
      const h = head.height || 540;
      if (mcpTransport) {
        return `
          <div class="zg-video-wrap" data-open-post="${post.postId}" data-open-idx="0" data-item-id="${head.id}" title="Tap to watch">
            <img ${imgSrcAttr(thumbPath(head))} alt="${escapeHtml(head.filename)}" style="inline-size:100%;aspect-ratio:${w}/${h};object-fit:cover">
            <div class="zg-video-overlay-bar">
              <span class="zg-video-pill">${head.durationSec ? formatDuration(head.durationSec) : 'Video'}</span>
            </div>
          </div>
        `;
      }
      // Autoplay muted in timeline; tapping mute unmutes inline, tapping video opens unmuted theater viewer
      return `
        <div class="zg-video-wrap" data-open-post="${post.postId}" data-open-idx="0" data-item-id="${head.id}" title="Tap to watch full screen">
          <video autoplay muted loop playsinline webkit-playsinline width="${w}" height="${h}" poster="${thumbUrl(head)}" preload="metadata" src="${mediaUrl(head)}"></video>
          <div class="zg-video-overlay-bar">
            <span class="zg-video-pill">${head.durationSec ? formatDuration(head.durationSec) : 'Video'}</span>
            <button type="button" class="zg-video-mute-btn" data-inline-mute aria-label="Unmute video" title="Unmute">${ICONS.volOff}</button>
          </div>
        </div>
      `;
    }
    const placeholderBars = Array.from({ length: 48 }, (_, i) =>
      `<span class="zg-wave-bar" style="block-size:${18 + Math.round(44 * Math.abs(Math.sin(i * 0.4)))}%"></span>`,
    ).join('');
    const lazyAttr = isAboveFold ? '' : 'loading="lazy"';
    return `
      <div class="zg-audio-card" data-item-id="${head.id}">
        <div class="zg-audio-top">
          <button type="button" class="zg-audio-play" data-audio-toggle="${head.id}" aria-label="Play audio">${ICONS.play}</button>
          <div class="zg-audio-info">
            <div class="zg-audio-name">${escapeHtml(head.filename)}</div>
            <div class="zg-audio-sub">
              <span>${head.ext.slice(1).toUpperCase()}</span>
              <span> · </span>
              <span data-audio-dur>${head.durationSec ? formatDuration(head.durationSec) : '…'}</span>
            </div>
          </div>
        </div>
        <div class="zg-waveform" data-wave-id="${head.id}" title="Click to seek">${placeholderBars}</div>
        <audio class="zg-audio-native" controls ${lazyAttr} preload="metadata" ${mcpTransport ? `data-zg-audio="${escapeHtml(mediaPath(head))}"` : `src="${mediaUrl(head)}"`}></audio>
      </div>
    `;
  }

  function wireMediaBehaviors(article) {
    const videoEl = article.querySelector('video');
    if (videoEl) {
      // Explicitly enforce DOM muted/playsInline properties so muted autoplay always fires reliably
      videoEl.muted = true;
      videoEl.defaultMuted = true;
      videoEl.playsInline = true;
      videoObserver.observe(videoEl);

      const muteBtn = article.querySelector('[data-inline-mute]');
      const syncMuteBtn = () => {
        if (!muteBtn) return;
        muteBtn.innerHTML = videoEl.muted ? ICONS.volOff : ICONS.volOn;
        muteBtn.classList.toggle('unmuted', !videoEl.muted);
        muteBtn.setAttribute('aria-label', videoEl.muted ? 'Unmute video' : 'Mute video');
        muteBtn.title = videoEl.muted ? 'Unmute' : 'Mute';
      };
      syncMuteBtn();

      muteBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        const nextMuted = !videoEl.muted;
        if (!nextMuted) {
          // Mute all other inline timeline videos when unmuting this one
          for (const other of el.content.querySelectorAll('video')) {
            if (other !== videoEl && !other.muted) {
              other.muted = true;
              const otherBtn = other.closest('.zg-video-wrap')?.querySelector('[data-inline-mute]');
              if (otherBtn) {
                otherBtn.innerHTML = ICONS.volOff;
                otherBtn.classList.remove('unmuted');
              }
            }
          }
        }
        videoEl.muted = nextMuted;
        if (videoEl.paused) videoEl.play().catch(() => {});
        syncMuteBtn();
      });
    }

    const audioEl = article.querySelector('audio');
    const waveEl = article.querySelector('.zg-waveform');
    const playBtn = article.querySelector('[data-audio-toggle]');
    if (audioEl && waveEl && playBtn) {
      waveObserver.observe(waveEl);
      const ensureAudioSrc = async () => {
        if (!mcpTransport || audioEl.src) return;
        const p = audioEl.dataset.zgAudio;
        if (!p) return;
        const u = await fetchRpcAssetUrl(p, 6 * 1024 * 1024);
        if (u) audioEl.src = u;
      };
      playBtn.addEventListener('click', async () => {
        if (audioEl.paused) {
          for (const other of el.content.querySelectorAll('audio')) {
            if (other !== audioEl) other.pause();
          }
          await ensureAudioSrc();
          audioEl.play().catch(() => {});
        } else {
          audioEl.pause();
        }
      });
      audioEl.addEventListener('play', () => {
        playBtn.innerHTML = ICONS.pause;
        playBtn.setAttribute('aria-label', 'Pause audio');
      });
      audioEl.addEventListener('pause', () => {
        playBtn.innerHTML = ICONS.play;
        playBtn.setAttribute('aria-label', 'Play audio');
      });
      audioEl.addEventListener('timeupdate', () => {
        const ratio = audioEl.duration ? audioEl.currentTime / audioEl.duration : 0;
        const bars = waveEl.querySelectorAll('.zg-wave-bar');
        const lit = Math.floor(ratio * bars.length);
        bars.forEach((b, idx) => b.classList.toggle('played', idx <= lit && ratio > 0));
      });
      waveEl.addEventListener('click', (e) => {
        const rect = waveEl.getBoundingClientRect();
        const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        if (audioEl.duration && Number.isFinite(audioEl.duration)) {
          audioEl.currentTime = pct * audioEl.duration;
          if (audioEl.paused) audioEl.play().catch(() => {});
        } else {
          audioEl.play().catch(() => {});
        }
      });
    }
  }

  function formatHandle(projectName, folderLabel) {
    if (!folderLabel || folderLabel === 'Artifacts') return `@${projectName}`;
    if (folderLabel === 'Step Media') return '@thread';
    if (folderLabel === 'Browser Captures' || folderLabel === 'Browser Evidence') return '@browser';
    if (folderLabel === 'Uploads') return '@upload';
    return `@${folderLabel.replace(/^scratch\//, '')}`;
  }

  function renderTweetPost(post, postIndex, { entering = false } = {}) {
    const head = post.items?.[0];
    if (!head) return document.createDocumentFragment();
    const isAboveFold = postIndex < 2;
    const handle = formatHandle(post.projectName, post.folderLabel);
    const totalComments = post.items.reduce((sum, it) => sum + (it.commentCount || 0), 0);

    const article = document.createElement('article');
    article.className = entering ? 'zg-tweet zg-entering' : 'zg-tweet';
    article.dataset.postId = post.postId;
    article.dataset.itemIds = post.items.map((i) => i.id).join(',');
    const hasIcon = Boolean(projectIconUrl(post.projectName));
    article.innerHTML = `
      <button type="button" class="zg-avatar ${hasIcon ? 'has-icon' : ''}" data-filter-project="${escapeHtml(post.projectName)}" style="background:${avatarColor(post.projectName)}" title="Filter by ${escapeHtml(post.projectName)}">
        ${renderAvatarInner(post.projectName)}
        ${post.isLive ? '<span class="zg-avatar-live" title="Thread active"></span>' : ''}
      </button>

      <div class="zg-tweet-body">
        <div class="zg-author-row">
          <button type="button" class="zg-author-name" data-filter-project="${escapeHtml(post.projectName)}">${escapeHtml(post.projectName)}</button>
          <span class="zg-handle" title="${escapeHtml(post.folderLabel)}">${escapeHtml(handle)}</span>
          <span class="zg-dot-sep">·</span>
          <time class="zg-time" title="${new Date(post.createdAt).toLocaleString()}">${formatRelTime(post.createdAt)}</time>
        </div>

        <button type="button" class="zg-tweet-text-btn" data-open-thread="${escapeHtml(post.rootConversationId)}" title="Open conversation thread">${escapeHtml(post.threadTitle)}</button>
        ${post.note ? `<button type="button" class="zg-tweet-note" data-open-thread="${escapeHtml(post.rootConversationId)}" title="Open conversation thread">${escapeHtml(post.note)}</button>` : ''}

        <div class="zg-media-box">${buildMediaInnerHtml(post, isAboveFold)}</div>

        <div class="zg-actions">
          <button type="button" class="zg-act-btn" data-comment-post="${post.postId}" aria-label="Comment" title="Comment">
            ${ICONS.comment}
            <span data-post-comment-count="${post.postId}">${totalComments > 0 ? totalComments : ''}</span>
          </button>
          <button type="button" class="zg-act-btn ${head.starred ? 'starred' : ''}" data-star-id="${head.id}" aria-label="Star" aria-pressed="${head.starred}">
            ${head.starred ? ICONS.starFilled : ICONS.star}
          </button>
          <button type="button" class="zg-act-btn" data-open-post="${post.postId}" data-open-idx="0" aria-label="Open media viewer" title="Open viewer">
            ${ICONS.expand}
            ${post.items.length > 1 ? `<span>${post.items.length}</span>` : ''}
          </button>
          <button type="button" class="zg-act-btn" data-copy-title="${escapeHtml(post.threadTitle)}" aria-label="Copy title for ⌘K jump" title="Copy title for ⌘K in Antigravity">
            ${ICONS.shareLink}
          </button>
          <a class="zg-act-btn" href="${mediaUrl(head, true)}" download="${escapeHtml(head.filename)}" data-download-item="${head.id}" aria-label="Save" title="Save">
            ${ICONS.download}
          </a>
        </div>
      </div>
    `;

    wireMediaBehaviors(article);
    return article;
  }

  function renderGridTile(post, idx, { entering = false } = {}) {
    const item = post.items[0];
    const tile = document.createElement('article');
    tile.className = entering ? 'zg-tile zg-entering' : 'zg-tile';
    tile.dataset.postId = post.postId;
    tile.dataset.itemIds = item.id;
    tile.dataset.openPost = post.postId;
    tile.dataset.openIdx = '0';

    if (item.mediaType === 'audio') {
      tile.innerHTML = `
        <div class="zg-tile-audio">
          <div style="display:grid;place-items:center;gap:0.4rem;max-inline-size:100%">
            <div style="inline-size:36px;block-size:36px;border-radius:50%;background:var(--zg-accent-soft);color:var(--zg-accent);display:grid;place-items:center">${ICONS.play}</div>
            <div style="font-size:0.72rem;font-weight:500;max-inline-size:100%;overflow:clip;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(item.filename)}</div>
          </div>
        </div>
        <button type="button" class="zg-tile-star ${item.starred ? 'starred' : ''}" data-star-id="${item.id}" aria-label="Star">
          ${item.starred ? ICONS.starFilled : ICONS.star}
        </button>
      `;
      return tile;
    }

    const badge =
      item.mediaType === 'video'
        ? `<span class="zg-tile-pill">${item.durationSec ? formatDuration(item.durationSec) : 'Video'}</span>`
        : '';

    tile.innerHTML = `
      <img ${imgSrcAttr(thumbPath(item))} alt="${escapeHtml(item.filename)}" ${idx < 9 ? '' : 'loading="lazy"'} decoding="async">
      ${badge}
      <button type="button" class="zg-tile-star ${item.starred ? 'starred' : ''}" data-star-id="${item.id}" aria-label="Star">
        ${item.starred ? ICONS.starFilled : ICONS.star}
      </button>
    `;
    return tile;
  }

  function renderStatusPost(post, { entering = false } = {}) {
    const cls = post.statusKind === 'needs_input' ? 'is-needs-input' : 'is-completed';
    const badgeLabel = post.statusKind === 'needs_input' ? 'Needs input' : 'Completed';
    const handle = post.statusKind === 'needs_input' ? '@attention' : '@completed';
    const hasIcon = Boolean(projectIconUrl(post.projectName));

    const article = document.createElement('article');
    article.className = entering ? 'zg-tweet zg-entering' : 'zg-tweet';
    article.dataset.postId = post.postId;
    article.innerHTML = `
      <button type="button" class="zg-avatar ${hasIcon ? 'has-icon' : ''}" data-filter-project="${escapeHtml(post.projectName)}" style="background:${avatarColor(post.projectName)}" title="Filter by ${escapeHtml(post.projectName)}">
        ${renderAvatarInner(post.projectName)}
      </button>

      <div class="zg-tweet-body">
        <div class="zg-author-row">
          <button type="button" class="zg-author-name" data-filter-project="${escapeHtml(post.projectName)}">${escapeHtml(post.projectName)}</button>
          <span class="zg-handle">${handle}</span>
          <span class="zg-dot-sep">·</span>
          <time class="zg-time" title="${new Date(post.createdAt).toLocaleString()}">${formatRelTime(post.createdAt)}</time>
        </div>

        <div class="zg-status-card ${cls}" data-open-thread="${escapeHtml(post.rootConversationId)}" role="button" tabindex="0">
          <div class="zg-status-head">
            <span class="zg-status-badge ${cls}">${badgeLabel}</span>
            ${post.unread ? '<span class="zg-status-unread-dot" title="Unread update"></span>' : ''}
          </div>
          <div class="zg-status-title">${escapeHtml(post.threadTitle)}</div>
          ${post.note ? `<div class="zg-status-summary">${escapeHtml(post.note)}</div>` : ''}
          <div class="zg-status-actions">
            <button type="button" class="zg-status-btn" data-open-thread="${escapeHtml(post.rootConversationId)}">Open &amp; reply</button>
            <button type="button" class="zg-status-btn is-ghost" data-dismiss-status="${escapeHtml(post.rootConversationId)}">Dismiss</button>
          </div>
        </div>
      </div>
    `;

    article.querySelector('[data-dismiss-status]')?.addEventListener('click', async (e) => {
      e.stopPropagation();
      await markThreadAttentionSeen(post.rootConversationId, { dismiss: true });
    });

    return article;
  }

  function renderFeed({ append = false, newPosts = [] } = {}) {
    const isGrid = state.view === 'grid' && state.type !== 'updates';
    el.content.className = isGrid ? 'zg-media-grid' : 'zg-feed';
    if (!append) el.content.innerHTML = '';

    const list = (append ? newPosts : state.posts).filter((p) =>
      isGrid ? p.kind !== 'status' : true,
    );
    if (!append && list.length === 0) {
      el.content.className = 'zg-feed';
      el.content.innerHTML = `
        <div class="zg-empty">
          <h2>Nothing here yet</h2>
          <p>${state.type === 'updates' ? 'All caught up — completed and waiting threads will appear here.' : 'Switch tabs, pick another project, or let Antigravity generate new media.'}</p>
        </div>
      `;
      el.sentinel.textContent = '';
      return;
    }

    const frag = document.createDocumentFragment();
    const baseIdx = append ? state.posts.length - newPosts.length : 0;
    list.forEach((post, i) => {
      if (post.kind === 'status') {
        frag.appendChild(renderStatusPost(post));
      } else {
        frag.appendChild(
          isGrid ? renderGridTile(post, baseIdx + i) : renderTweetPost(post, baseIdx + i),
        );
      }
    });
    el.content.appendChild(frag);
    el.sentinel.textContent = state.nextCursor ? 'Loading…' : '';
  }

  function buildFeedParams(cursor = '') {
    const params = new URLSearchParams();
    params.set('buckets', Array.from(state.buckets).join(',') || 'creations');
    if (state.project !== 'all') params.set('project', state.project);
    if (state.conversationId) params.set('conversationId', state.conversationId);
    if (state.starredOnly) params.set('starred', '1');
    else if (state.type !== 'all') params.set('type', state.type);
    if (state.search.trim()) params.set('search', state.search.trim());
    params.set('grouped', state.view === 'feed' ? '1' : '0');
    if (state.view === 'feed' && state.type === 'all') params.set('includeStatus', '1');
    params.set('limit', state.view === 'grid' ? '36' : '18');
    if (cursor) params.set('cursor', cursor);
    return params;
  }

  function renderThreadBanner() {
    if (!state.conversationId) {
      el.threadBanner.hidden = true;
      return;
    }
    el.threadBanner.hidden = false;
    el.threadBannerTitle.textContent = state.conversationTitle || `Thread ${state.conversationId.slice(0, 8)}`;
  }

  function focusThread(convId, title) {
    state.conversationId = convId || '';
    state.conversationTitle = title || '';
    renderThreadBanner();
    loadFeed({ reset: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function copyQuickJumpTitle(title) {
    const clean = String(title || '').trim();
    if (!clean) return;
    await copyTextSmart(clean, 'Copied title — press ⌘K, ⌘V, ↩ in Antigravity');
  }

  // =========================================================
  // FULL IN-APP CONVERSATION THREAD VIEW + LIVE COMPOSER
  // =========================================================
  function renderThreadAttachChip() {
    const media = state.threadView.attachedMedia;
    if (!media) {
      el.tvAttach.hidden = true;
      return;
    }
    el.tvAttach.hidden = false;
    el.tvAttachLabel.textContent = `📎 ${media.filename}`;
  }

  function renderThreadStream(data, { scrollBottom = false } = {}) {
    const wasNearBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 140;

    state.threadView.inlinePosts.clear();
    const hasIcon = Boolean(data.hasIcon || projectIconUrl(data.projectName));
    if (data.hasIcon && !state.projectIcons.has(data.projectName)) {
      state.projectIcons.set(data.projectName, data.iconVersion || 1);
    }

    el.tvAvatar.innerHTML = `<span class="zg-avatar ${hasIcon ? 'has-icon' : ''}" style="inline-size:32px;block-size:32px;font-size:0.72rem;background:${avatarColor(data.projectName)}">${renderAvatarInner(data.projectName)}</span>`;
    el.tvTitle.textContent = data.threadTitle || `Thread ${data.conversationId.slice(0, 8)}`;
    el.tvSub.innerHTML = `
      <span>${escapeHtml(data.projectName)}</span>
      <span>·</span>
      ${
        data.isLive
          ? `<span style="color:var(--zg-live);font-weight:600">Running</span>`
          : `<span>${data.totalMessages || 0} messages</span>`
      }
    `;

    state.agentApiAvailable = Boolean(data.canSendMessage);
    el.tvInput.placeholder = data.isLive
      ? 'Queue a message while running…'
      : 'Message this thread…';

    if (data.canSendMessage || hostBridge?.canSendToThread) {
      el.tvBridgeHint.hidden = true;
    } else {
      el.tvBridgeHint.hidden = false;
      el.tvBridgeHint.innerHTML = `<span>Enable <strong>ZeroGravity Thread Bridge</strong> sidecar in Antigravity to send live — or send to copy & jump via ⌘K.</span>`;
    }

    const msgs = [...(data.messages || [])];
    // Append optimistic messages not yet visible in transcript
    const transcriptUserTexts = new Set(
      msgs.filter((m) => m.role === 'user').map((m) => m.text.trim()),
    );
    state.threadView.optimistic = state.threadView.optimistic.filter(
      (opt) => !transcriptUserTexts.has(opt.text.trim()),
    );

    const frag = document.createDocumentFragment();

    if (msgs.length === 0 && state.threadView.optimistic.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'zg-empty';
      empty.innerHTML = `<h2>No transcript messages yet</h2><p>Send a message below to wake this thread up.</p>`;
      frag.appendChild(empty);
    }

    const appendMsgNode = (m, isOptimistic = false) => {
      const wrap = document.createElement('div');
      wrap.className = `zg-msg ${m.role}`;

      if (m.role === 'user') {
        wrap.innerHTML = `
          <div class="zg-msg-bubble ${isOptimistic ? 'optimistic' : ''}">${escapeHtml(m.text)}</div>
          <div class="zg-msg-meta">${isOptimistic ? 'Queued / Sending…' : m.createdAt ? formatRelTime(m.createdAt) : ''}</div>
        `;
      } else {
        let mediaBlockHtml = '';
        if (m.media && m.media.length > 0) {
          const fakePostId = `tv_${m.id}`;
          const fakePost = {
            postId: fakePostId,
            projectName: data.projectName,
            conversationId: data.conversationId,
            rootConversationId: data.conversationId,
            threadTitle: data.threadTitle,
            threadPreview: '',
            folderLabel: m.media[0].folderLabel || 'Artifacts',
            mediaType: m.media[0].mediaType,
            createdAt: m.media[0].mtimeMs,
            items: m.media,
          };
          state.threadView.inlinePosts.set(fakePostId, fakePost);
          mediaBlockHtml = `<div class="zg-media-box" style="inline-size:100%">${buildMediaInnerHtml(fakePost, false)}</div>`;
        }

        const metaParts = [];
        if (m.toolSteps > 0) metaParts.push(`<span class="zg-tool-pill">Used ${m.toolSteps} ${m.toolSteps === 1 ? 'tool' : 'tools'}</span>`);
        if (m.createdAt) metaParts.push(`<span>${formatRelTime(m.createdAt)}</span>`);

        wrap.innerHTML = `
          ${metaParts.length ? `<div class="zg-msg-meta">${metaParts.join('')}</div>` : ''}
          ${m.text ? `<div class="zg-msg-assistant-body">${renderSafeMarkdown(m.text)}</div>` : ''}
          ${mediaBlockHtml}
        `;
        wireMediaBehaviors(wrap);
      }
      frag.appendChild(wrap);
    };

    for (const m of msgs) appendMsgNode(m, false);
    for (const opt of state.threadView.optimistic) appendMsgNode(opt, true);

    if (data.isLive) {
      const working = document.createElement('div');
      working.className = 'zg-thread-working';
      working.innerHTML = `<span class="zg-live-dot scanning"></span><span>Agent is running…${data.pendingToolSteps ? ` (${data.pendingToolSteps} tool calls)` : ''}</span>`;
      frag.appendChild(working);
    }

    el.tvStream.innerHTML = '';
    el.tvStream.appendChild(frag);

    if (scrollBottom || wasNearBottom) {
      requestAnimationFrame(() => {
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: scrollBottom ? 'instant' : 'smooth' });
      });
    }
  }

  async function refreshThreadView({ initial = false } = {}) {
    const convId = state.threadView.conversationId;
    if (!convId || !state.threadView.open) return;
    try {
      const data = await apiJson(
        `/api/conversations/${encodeURIComponent(convId)}/thread${initial ? '?markSeen=1' : ''}`,
      );
      if (initial) loadAttention();
      const lastMsg = data.messages?.[data.messages.length - 1];
      const sig = `${data.totalMessages}:${data.totalMedia}:${data.isLive}:${data.pendingToolSteps}:${data.canSendMessage}:${lastMsg?.id || ''}:${lastMsg?.text?.length || 0}`;
      if (!initial && sig === state.threadView.signature) return;
      state.threadView.signature = sig;
      state.threadView.data = data;
      renderThreadStream(data, { scrollBottom: initial });
    } catch {
      if (initial) {
        el.tvStream.innerHTML = `<div class="zg-empty"><h2>Could not load thread</h2><p>Check that ZeroGravity server is running.</p></div>`;
      }
    }
  }

  function openThreadView(convId, { attachedMedia = null } = {}) {
    if (!convId) return;
    state.timelineScrollY = window.scrollY;
    for (const v of el.content.querySelectorAll('video')) v.pause();

    state.threadView.open = true;
    state.threadView.conversationId = convId;
    state.threadView.signature = '';
    state.threadView.optimistic = [];
    state.threadView.attachedMedia = attachedMedia || null;

    el.timelineView.hidden = true;
    el.threadView.hidden = false;
    el.tvStream.innerHTML = `<div class="zg-empty"><p>Loading conversation…</p></div>`;
    renderThreadAttachChip();

    refreshThreadView({ initial: true });
    clearInterval(state.threadView.pollTimer);
    state.threadView.pollTimer = setInterval(() => {
      if (state.threadView.open) refreshThreadView({ initial: false });
    }, 3000);
  }

  function closeThreadView() {
    if (!state.threadView.open) return;
    state.threadView.open = false;
    state.threadView.conversationId = '';
    state.threadView.attachedMedia = null;
    state.threadView.draftAttachments = [];
    renderThreadDraftAttachments();
    clearInterval(state.threadView.pollTimer);
    state.threadView.pollTimer = null;

    el.threadView.hidden = true;
    el.timelineView.hidden = false;
    window.scrollTo({ top: state.timelineScrollY, behavior: 'instant' });
    if (state.pendingItems.size > 0 && state.timelineScrollY < 180 && !state.search.trim()) {
      loadFeed({ reset: true });
    }
    if (!prefersReducedMotion) {
      for (const v of visibleVideos) {
        if (v.isConnected) v.play().catch(() => {});
      }
    }
  }

  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Could not read file'));
      reader.readAsDataURL(file);
    });
  }

  function extractClipboardFiles(clipboardData) {
    if (!clipboardData) return [];
    const files = [];
    const seen = new Set();
    const pushFile = (f) => {
      if (!f || !f.size) return;
      const key = `${f.name}|${f.size}|${f.type}`;
      if (seen.has(key)) return;
      seen.add(key);
      files.push(f);
    };
    if (clipboardData.items) {
      for (const item of clipboardData.items) {
        if (item.kind === 'file') {
          const f = item.getAsFile();
          if (f) pushFile(f);
        }
      }
    }
    if (clipboardData.files) {
      for (const f of clipboardData.files) pushFile(f);
    }
    return files;
  }

  async function uploadAttachmentFile(file, conversationId = '') {
    if (!file) return null;
    if (file.size > 20 * 1024 * 1024) {
      showToast(`${file.name || 'File'} exceeds 20 MB limit`);
      return null;
    }
    const dataBase64 = await readFileAsBase64(file);
    const mime = file.type || 'application/octet-stream';
    const filename = file.name || (mime.startsWith('image/') ? `pasted.${mime.split('/')[1] || 'png'}` : 'attachment');
    const res = await apiJson('/api/uploads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversationId, filename, mime, dataBase64 }),
    });
    return {
      filename: res.filename,
      mime: res.mime,
      sizeBytes: res.sizeBytes,
      absPath: res.absPath,
      url: res.url,
      isImage: Boolean(res.isImage),
      previewUrl: res.isImage ? URL.createObjectURL(file) : '',
    };
  }

  function renderAttachmentStrip(stripEl, list, onRemove) {
    if (!stripEl) return;
    if (!list || list.length === 0) {
      stripEl.hidden = true;
      stripEl.innerHTML = '';
      return;
    }
    stripEl.hidden = false;
    stripEl.innerHTML = list
      .map((a, idx) =>
        a.isImage
          ? `<div class="zg-attach-item is-image" title="${escapeHtml(a.filename)}">
              <img src="${escapeHtml(a.previewUrl || urlFor(a.url))}" alt="${escapeHtml(a.filename)}">
              <button type="button" class="zg-attach-remove" data-att-idx="${idx}" aria-label="Remove attachment">×</button>
            </div>`
          : `<div class="zg-attach-item is-file" title="${escapeHtml(a.filename)}">
              ${ICONS.file}
              <span class="zg-attach-file-name">${escapeHtml(a.filename)}</span>
              <button type="button" class="zg-attach-remove" data-att-idx="${idx}" aria-label="Remove attachment">×</button>
            </div>`,
      )
      .join('');
    stripEl.querySelectorAll('[data-att-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.attIdx);
        onRemove(idx);
      });
    });
  }

  function renderThreadDraftAttachments() {
    renderAttachmentStrip(el.tvAttachments, state.threadView.draftAttachments, (idx) => {
      const [removed] = state.threadView.draftAttachments.splice(idx, 1);
      if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl);
      renderThreadDraftAttachments();
    });
  }

  async function sendDirectToConversation(
    convId,
    text,
    { mediaId = '', rawNote = '', videoTimeSec = null, attachments = [] } = {},
  ) {
    return apiJson(`/api/conversations/${encodeURIComponent(convId)}/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, mediaId, rawNote, videoTimeSec, attachments }),
    });
  }

  async function mergeLatestFeed() {
    if (state.loading) return;
    state.loading = true;
    try {
      const data = await apiJson(`/api/feed?${buildFeedParams().toString()}`);
      const freshPosts = data.posts || [];

      if (state.posts.length === 0) {
        state.posts = freshPosts;
        state.nextCursor = data.nextCursor || null;
        renderFeed({ append: false });
        return;
      }

      const existingNodesByItemId = new Map();
      for (const node of el.content.children) {
        const ids = (node.dataset.itemIds || '').split(',').filter(Boolean);
        for (const id of ids) existingNodesByItemId.set(id, node);
      }

      const freshItemIdSet = new Set();
      for (const p of freshPosts) {
        for (const it of p.items) freshItemIdSet.add(it.id);
      }

      const retainedTail = state.posts.filter(
        (oldPost) => !oldPost.items.some((it) => freshItemIdSet.has(it.id)),
      );
      state.posts = [...freshPosts, ...retainedTail];
      if (!state.nextCursor && data.nextCursor) state.nextCursor = data.nextCursor;

      let anchor = el.content.firstChild;
      const usedNodes = new Set();

      for (let i = 0; i < freshPosts.length; i += 1) {
        const post = freshPosts[i];
        const newIdsKey = post.items.map((it) => it.id).join(',');

        let matchNode = null;
        for (const it of post.items) {
          const candidate = existingNodesByItemId.get(it.id);
          if (candidate && !usedNodes.has(candidate)) {
            matchNode = candidate;
            break;
          }
        }

        if (matchNode) {
          usedNodes.add(matchNode);
          if (matchNode.dataset.itemIds === newIdsKey) {
            if (matchNode !== anchor) el.content.insertBefore(matchNode, anchor);
            else anchor = matchNode.nextSibling;
          } else {
            const prevImgs = new Map();
            matchNode.querySelectorAll('.zg-photo[data-item-id] img').forEach((img) => {
              prevImgs.set(img.closest('.zg-photo').dataset.itemId, img);
            });

            const replacement =
              state.view === 'grid'
                ? renderGridTile(post, i, { entering: false })
                : renderTweetPost(post, i, { entering: false });

            if (state.view === 'feed') {
              replacement.querySelectorAll('.zg-photo[data-item-id]').forEach((slot) => {
                const cachedImg = prevImgs.get(slot.dataset.itemId);
                if (cachedImg && cachedImg.complete) {
                  const newImg = slot.querySelector('img');
                  if (newImg) {
                    cachedImg.style.cssText = newImg.style.cssText;
                    newImg.replaceWith(cachedImg);
                  }
                }
              });
            }

            el.content.insertBefore(replacement, anchor);
            matchNode.remove();
          }
        } else {
          const node =
            state.view === 'grid'
              ? renderGridTile(post, i, { entering: true })
              : renderTweetPost(post, i, { entering: true });
          el.content.insertBefore(node, anchor);
        }
      }
    } catch {
      // keep existing posts intact
    } finally {
      state.loading = false;
      state.pendingItems.clear();
      renderPendingBanner();
    }
  }

  let statsTimer = null;
  function scheduleLoadStats(delay = 1200) {
    if (statsTimer) return;
    statsTimer = setTimeout(() => {
      statsTimer = null;
      loadStats();
    }, delay);
  }

  async function loadStats() {
    try {
      const buckets = Array.from(state.buckets).join(',') || 'creations';
      const stats = await apiJson(`/api/stats?buckets=${encodeURIComponent(buckets)}`);
      const prevIconCount = state.projectIcons.size;
      state.stats = stats;
      state.isRemote = Boolean(stats.isRemote);
      if (typeof stats.isLocalMachine === 'boolean') {
        state.isLocalMachine = stats.isLocalMachine;
      }
      state.projectIcons.clear();
      for (const p of stats.projects || []) {
        if (p.hasIcon) state.projectIcons.set(p.name, p.iconVersion || 1);
      }
      renderProjectTrigger();
      if (el.projectDialog.open) renderProjectPicker();
      // Upgrade any already-mounted monogram avatars once project icon metadata arrives
      if (prevIconCount === 0 && state.projectIcons.size > 0 && state.posts.length > 0 && state.view === 'feed') {
        for (const btn of el.content.querySelectorAll('.zg-avatar[data-filter-project]')) {
          const pName = btn.dataset.filterProject;
          const iconPath = projectIconPath(pName);
          if (iconPath && !btn.classList.contains('has-icon')) {
            btn.classList.add('has-icon');
            const liveDot = btn.querySelector('.zg-avatar-live')?.outerHTML || '';
            btn.innerHTML = `<img class="zg-avatar-img" ${imgSrcAttr(iconPath)} alt="${escapeHtml(pName)}" loading="lazy">${liveDot}`;
          }
        }
      }
      if (stats.scanning) {
        el.liveDot.className = 'zg-live-dot scanning';
        el.liveDot.title = 'Indexing…';
      } else if (state.connected) {
        el.liveDot.className = 'zg-live-dot';
        el.liveDot.title = `Live · ${stats.total.toLocaleString()} items`;
      }
    } catch {
      // retry quietly
    }
  }

  async function loadFeed({ reset = true } = {}) {
    if (state.loading) return;
    if (!reset && !state.nextCursor) return;
    state.loading = true;

    try {
      const params = buildFeedParams(reset ? '' : state.nextCursor || '');
      const data = await apiJson(`/api/feed?${params.toString()}`);
      if (reset) {
        state.posts = data.posts || [];
        state.pendingItems.clear();
        renderPendingBanner();
        renderFeed({ append: false });
        loadAttention();
      } else {
        const added = data.posts || [];
        state.posts.push(...added);
        renderFeed({ append: true, newPosts: added });
      }
      state.nextCursor = data.nextCursor || null;
      if (!state.nextCursor) el.sentinel.textContent = '';
    } catch {
      if (reset) {
        el.content.innerHTML = `
          <div class="zg-empty">
            <h2>Couldn't reach ZeroGravity</h2>
            <p>Make sure ZeroGravity is running on your Mac (or start the Cloudflare Tunnel for mobile access).</p>
            <button type="button" class="zg-btn-tonal" id="zg-retry-feed" style="margin-block-start:0.85rem">Retry</button>
          </div>
        `;
        el.content.querySelector('#zg-retry-feed')?.addEventListener('click', () => {
          loadStats();
          loadFeed({ reset: true });
        });
      }
    } finally {
      state.loading = false;
    }
  }

  async function toggleStar(itemId) {
    let target = null;
    for (const p of state.posts) {
      for (const it of p.items) {
        if (it.id === itemId) target = it;
      }
    }
    const nextStar = target ? !target.starred : true;
    try {
      const updated = await apiJson(`/api/media/${itemId}/star`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ starred: nextStar }),
      });
      for (const p of state.posts) {
        for (const it of p.items) {
          if (it.id === itemId) it.starred = updated.starred;
        }
      }
      for (const btn of rootEl.querySelectorAll(`[data-star-id="${itemId}"]`)) {
        btn.classList.toggle('starred', updated.starred);
        btn.setAttribute('aria-pressed', String(updated.starred));
        btn.innerHTML = updated.starred ? ICONS.starFilled : ICONS.star;
      }
      if (el.viewer.open) {
        const cur = state.viewer.items[state.viewer.index];
        if (cur?.id === itemId) {
          cur.starred = updated.starred;
          syncViewerStar(cur);
        }
      }
      showToast(updated.starred ? 'Starred' : 'Unstarred');
    } catch {
      showToast('Could not update star');
    }
  }

  function updateItemCommentCountInDom(mediaId, deltaOrExact, isExact = false) {
    for (const post of state.posts) {
      let touched = false;
      for (const it of post.items) {
        if (it.id === mediaId) {
          it.commentCount = isExact ? deltaOrExact : Math.max(0, (it.commentCount || 0) + deltaOrExact);
          touched = true;
        }
      }
      if (touched) {
        const total = post.items.reduce((s, x) => s + (x.commentCount || 0), 0);
        const span = el.content.querySelector(`[data-post-comment-count="${post.postId}"]`);
        if (span) span.textContent = total > 0 ? String(total) : '';
      }
    }
  }

  // =========================================================
  // X-STYLE FULL-VIEWPORT MEDIA & VIDEO VIEWER + COMMENTS
  // =========================================================
  let activeViewerVideo = null;
  let playHudTimer = null;

  function flashPlayHud(iconHtml) {
    el.playHud.innerHTML = iconHtml;
    el.playHud.classList.add('visible');
    clearTimeout(playHudTimer);
    playHudTimer = setTimeout(() => el.playHud.classList.remove('visible'), 550);
  }

  function syncViewerStar(item) {
    el.vStar.classList.toggle('starred', item.starred);
    el.vStar.innerHTML = `${item.starred ? ICONS.starFilled : ICONS.star}<span>${item.starred ? 'Starred' : 'Star'}</span>`;
  }

  function syncViewerCommentPill(item) {
    const c = item?.commentCount || state.viewer.comments.length || 0;
    el.vCommentCount.textContent = c > 0 ? String(c) : 'Comment';
  }

  function setViewerPanel(panel) {
    state.viewer.panel = panel;
    el.viewer.dataset.panel = panel;
    el.vInfo.classList.toggle('active', panel === 'info');
    el.vComment.classList.toggle('active', panel === 'comments');
    if (panel === 'info') renderInfoDrawer();
    else if (panel === 'comments') renderCommentsDrawer();
  }

  function setViewerZoom(zoomed) {
    state.viewer.zoomed = zoomed;
    el.viewerCanvas.classList.toggle('zoomed', zoomed);
    el.vZoom.classList.toggle('active', zoomed);
    el.vZoom.innerHTML = zoomed ? ICONS.zoomOut : ICONS.zoomIn;
  }

  function updateVideoTransportUi() {
    const v = activeViewerVideo;
    if (!v) return;
    const dur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 0;
    const cur = v.currentTime || 0;
    const pct = dur ? Math.min(100, (cur / dur) * 100) : 0;
    el.scrubFill.style.inlineSize = `${pct}%`;
    el.scrubTrack.setAttribute('aria-valuenow', String(Math.round(pct)));
    el.tPlay.innerHTML = v.paused ? ICONS.play : ICONS.pause;
    el.tMute.innerHTML = v.muted ? ICONS.volOff : ICONS.volOn;
    el.tRate.textContent = `${PLAYBACK_RATES[state.viewer.rateIdx]}x`;
    if (state.viewer.showRemaining && dur) {
      el.tTime.textContent = `-${formatDuration(Math.max(0, dur - cur))}`;
    } else {
      el.tTime.textContent = dur ? `${formatDuration(cur)} / ${formatDuration(dur)}` : formatDuration(cur);
    }
    const tsChip = el.drawerContent.querySelector('#zg-comment-ts-chip');
    if (tsChip) {
      tsChip.textContent = state.viewer.attachTimestamp ? `@ ${formatDuration(cur)}` : 'No timestamp';
    }
  }

  function renderInfoDrawer() {
    const item = state.viewer.items[state.viewer.index];
    if (!item) return;
    const post = state.viewer.post;
    el.viewerTitle.textContent = item.filename;
    el.drawerContent.innerHTML = `
      <div class="zg-lb-body">
        <dl class="zg-meta-list">
          <dt>Project</dt><dd>${escapeHtml(item.projectName)}</dd>
          <dt>Thread</dt><dd>${escapeHtml(item.threadTitle)}</dd>
          ${item.subagentLabel ? `<dt>Subagent</dt><dd>${escapeHtml(item.subagentLabel)}</dd>` : ''}
          <dt>Folder</dt><dd>${escapeHtml(item.folderLabel)}</dd>
          <dt>Created</dt><dd>${new Date(item.mtimeMs).toLocaleString()}</dd>
          <dt>Size</dt><dd>${formatBytes(item.sizeBytes)}${item.width && item.height ? ` · ${item.width}×${item.height}` : ''}${item.durationSec ? ` · ${formatDuration(item.durationSec)}` : ''}</dd>
          <dt>Path</dt><dd><code style="font-family:var(--zg-mono);font-size:0.74rem">${escapeHtml(item.relPath)}</code></dd>
        </dl>
        ${post?.note || post?.threadPreview ? `<p style="margin:0;color:var(--zg-text-2);font-size:0.8rem;line-height:1.5">${escapeHtml(post.note || post.threadPreview)}</p>` : ''}
      </div>
      <div class="zg-lb-actions">
        <button type="button" class="zg-btn-primary" id="zg-lb-open-thread">Open thread</button>
        <button type="button" class="zg-btn-tonal" id="zg-lb-copy">Copy path</button>
        ${state.isLocalMachine ? `<button type="button" class="zg-btn-tonal" id="zg-lb-finder">Finder</button>` : ''}
        ${hostBridge?.canOpenFileInAuxPane ? `<button type="button" class="zg-btn-tonal" id="zg-lb-open-agy">Open in pane</button>` : ''}
      </div>
    `;
    el.drawerContent.querySelector('#zg-lb-open-thread')?.addEventListener('click', () => {
      el.viewer.close();
      openThreadView(item.rootConversationId, { attachedMedia: item });
    });
    el.drawerContent.querySelector('#zg-lb-copy')?.addEventListener('click', () => {
      copyTextSmart(item.absPath, 'Copied path');
    });
    el.drawerContent.querySelector('#zg-lb-finder')?.addEventListener('click', () => {
      revealItemInFinder(item);
    });
    el.drawerContent.querySelector('#zg-lb-open-agy')?.addEventListener('click', async () => {
      await hostBridge.openFileInAuxPane(item.absPath);
    });
  }

  async function loadViewerComments(item) {
    try {
      const data = await apiJson(`/api/media/${item.id}/comments`);
      state.viewer.comments = data.comments || [];
      item.commentCount = state.viewer.comments.length;
      updateItemCommentCountInDom(item.id, item.commentCount, true);
      syncViewerCommentPill(item);
      if (state.viewer.panel === 'comments') renderCommentsDrawer();
    } catch {
      state.viewer.comments = [];
    }
  }

  function renderCommentsDrawer() {
    const item = state.viewer.items[state.viewer.index];
    if (!item) return;
    el.viewerTitle.textContent = `Comments${state.viewer.comments.length ? ` (${state.viewer.comments.length})` : ''}`;

    const isVideo = item.mediaType === 'video';
    const curTime = activeViewerVideo ? activeViewerVideo.currentTime || 0 : 0;

    const listHtml =
      state.viewer.comments.length === 0
        ? `<div style="padding:2rem 0.5rem;text-align:center;color:var(--zg-text-2);font-size:0.84rem">
            Leave feedback on this ${item.mediaType}. Any Antigravity thread can read it via ZeroGravity comments${hostBridge?.canSendToThread ? ', or send it straight into this thread below' : ''}.
          </div>`
        : state.viewer.comments
            .map((c) => {
              const tsBtn =
                c.videoTimeSec !== null && c.videoTimeSec !== undefined
                  ? `<button type="button" class="zg-comment-ts" data-seek-sec="${c.videoTimeSec}">@ ${formatDuration(c.videoTimeSec)}</button>`
                  : '';
              const statusLabel =
                c.status === 'resolved' ? 'Resolved' : c.status === 'sent' ? 'Sent' : '';
              const attHtml =
                Array.isArray(c.attachments) && c.attachments.length > 0
                  ? `<div class="zg-comment-attachments">${c.attachments
                      .map((a) =>
                        a.isImage && a.url
                          ? `<a class="zg-comment-att-img" href="${escapeHtml(urlFor(a.url))}" target="_blank" rel="noopener" title="${escapeHtml(a.filename)}"><img ${imgSrcAttr(a.url)} alt="${escapeHtml(a.filename)}" loading="lazy"></a>`
                          : `<a class="zg-comment-att-file" href="${escapeHtml(a.url ? urlFor(a.url) : '#')}" target="_blank" rel="noopener" title="${escapeHtml(a.filename)}">${ICONS.file}<span>${escapeHtml(a.filename)}</span></a>`,
                      )
                      .join('')}</div>`
                  : '';
              return `
                <div class="zg-comment-card ${c.status === 'resolved' ? 'resolved' : ''}" data-comment-id="${c.id}">
                  <div class="zg-comment-meta">
                    ${tsBtn}
                    <span>${formatRelTime(c.createdAt)}</span>
                    ${statusLabel ? `<span class="zg-comment-status">${statusLabel}</span>` : ''}
                  </div>
                  ${c.body ? `<div class="zg-comment-body">${escapeHtml(c.body)}</div>` : ''}
                  ${attHtml}
                  <div class="zg-comment-foot">
                    ${
                      hostBridge?.canSendToThread
                        ? `<button type="button" data-send-comment="${c.id}">Send to thread</button>`
                        : ''
                    }
                    <button type="button" data-copy-comment="${c.id}">Copy</button>
                    <button type="button" data-toggle-resolve="${c.id}" data-cur-status="${c.status}">${c.status === 'resolved' ? 'Reopen' : 'Resolve'}</button>
                    <button type="button" data-del-comment="${c.id}" style="margin-inline-start:auto">Delete</button>
                  </div>
                </div>
              `;
            })
            .join('');

    const canLiveSend = Boolean(state.agentApiAvailable || hostBridge?.canSendToThread);

    el.drawerContent.innerHTML = `
      <div class="zg-comments-list" id="zg-comments-list">${listHtml}</div>
      <form class="zg-comment-composer" id="zg-comment-form">
        <div class="zg-attach-strip" id="zg-comment-attachments" hidden></div>
        <textarea class="zg-comment-textarea" id="zg-comment-input" placeholder="Comment on ${escapeHtml(item.filename)}… (paste or drop images/files)"></textarea>
        <div class="zg-composer-bar">
          <button type="button" class="zg-attach-btn" id="zg-comment-attach-btn" aria-label="Attach image or file" title="Attach image or file">${ICONS.paperclip}</button>
          <input type="file" id="zg-comment-file" multiple hidden>
          ${
            isVideo
              ? `<button type="button" class="zg-comment-ts" id="zg-comment-ts-chip" title="Toggle timestamp attachment">${state.viewer.attachTimestamp ? `@ ${formatDuration(curTime)}` : 'No timestamp'}</button>`
              : ''
          }
          <span style="margin-inline-start:auto;display:inline-flex;gap:0.4rem">
            ${
              canLiveSend
                ? `<button type="button" class="zg-btn-tonal" id="zg-comment-post-only">Save</button>
                   <button type="submit" class="zg-btn-primary" data-mode="send">Send to thread</button>`
                : `<button type="submit" class="zg-btn-primary">Post comment</button>`
            }
          </span>
        </div>
      </form>
    `;

    const listEl = el.drawerContent.querySelector('#zg-comments-list');
    const formEl = el.drawerContent.querySelector('#zg-comment-form');
    const inputEl = el.drawerContent.querySelector('#zg-comment-input');
    const attStripEl = el.drawerContent.querySelector('#zg-comment-attachments');
    const attBtnEl = el.drawerContent.querySelector('#zg-comment-attach-btn');
    const fileInputEl = el.drawerContent.querySelector('#zg-comment-file');

    if (mcpTransport) hydrateRpcImages(listEl);

    const refreshCommentAttachments = () => {
      renderAttachmentStrip(attStripEl, state.viewer.draftAttachments, (idx) => {
        const [removed] = state.viewer.draftAttachments.splice(idx, 1);
        if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl);
        refreshCommentAttachments();
      });
    };
    refreshCommentAttachments();

    async function addCommentFiles(fileList) {
      const files = Array.from(fileList || []).filter(Boolean);
      if (!files.length) return;
      for (const f of files) {
        try {
          const uploaded = await uploadAttachmentFile(f, item.rootConversationId);
          if (uploaded) {
            state.viewer.draftAttachments.push(uploaded);
            refreshCommentAttachments();
          }
        } catch (err) {
          showToast(err?.message || `Could not attach ${f.name || 'file'}`);
        }
      }
    }

    attBtnEl?.addEventListener('click', () => fileInputEl?.click());
    fileInputEl?.addEventListener('change', async () => {
      await addCommentFiles(fileInputEl.files);
      fileInputEl.value = '';
      inputEl?.focus();
    });

    inputEl?.addEventListener('paste', async (e) => {
      const files = extractClipboardFiles(e.clipboardData);
      if (files.length === 0) return;
      const plainText = e.clipboardData?.getData('text/plain') || '';
      if (!plainText.trim()) e.preventDefault();
      await addCommentFiles(files);
    });

    formEl?.addEventListener('dragover', (e) => {
      if (e.dataTransfer?.types?.includes('Files')) {
        e.preventDefault();
        formEl.classList.add('zg-drop-active');
      }
    });
    formEl?.addEventListener('dragleave', (e) => {
      if (!formEl.contains(e.relatedTarget)) formEl.classList.remove('zg-drop-active');
    });
    formEl?.addEventListener('drop', async (e) => {
      formEl.classList.remove('zg-drop-active');
      if (e.dataTransfer?.files?.length) {
        e.preventDefault();
        await addCommentFiles(e.dataTransfer.files);
        inputEl?.focus();
      }
    });

    el.drawerContent.querySelector('#zg-comment-ts-chip')?.addEventListener('click', (e) => {
      state.viewer.attachTimestamp = !state.viewer.attachTimestamp;
      const t = activeViewerVideo ? activeViewerVideo.currentTime || 0 : 0;
      e.currentTarget.textContent = state.viewer.attachTimestamp ? `@ ${formatDuration(t)}` : 'No timestamp';
    });

    let commentSubmitting = false;
    async function submitComment({ sendToThread = false } = {}) {
      if (commentSubmitting) return;
      const text = inputEl.value.trim();
      const attachments = state.viewer.draftAttachments.map(({ previewUrl, ...rest }) => rest);
      if (!text && attachments.length === 0) return;
      commentSubmitting = true;
      const videoTimeSec =
        isVideo && state.viewer.attachTimestamp && activeViewerVideo
          ? Number((activeViewerVideo.currentTime || 0).toFixed(2))
          : null;

      try {
        const formatted = formatCommentForAntigravity(item, text, videoTimeSec, attachments);
        if (sendToThread && state.agentApiAvailable) {
          await sendDirectToConversation(item.rootConversationId, formatted, {
            mediaId: item.id,
            rawNote: text,
            videoTimeSec,
            attachments,
          });
          for (const a of state.viewer.draftAttachments) {
            if (a.previewUrl) URL.revokeObjectURL(a.previewUrl);
          }
          state.viewer.draftAttachments = [];
          await loadViewerComments(item);
          showToast('Sent to Antigravity thread');
          return;
        }

        const res = await apiJson(`/api/media/${item.id}/comments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            body: text,
            videoTimeSec,
            attachments,
            status: sendToThread ? 'sent' : 'open',
          }),
        });
        for (const a of state.viewer.draftAttachments) {
          if (a.previewUrl) URL.revokeObjectURL(a.previewUrl);
        }
        state.viewer.draftAttachments = [];
        state.viewer.comments.push(res.comment);
        item.commentCount = state.viewer.comments.length;
        updateItemCommentCountInDom(item.id, item.commentCount, true);
        syncViewerCommentPill(item);

        if (sendToThread && hostBridge?.canSendToThread) {
          await hostBridge.sendToThread(formatted);
          showToast('Sent comment to Antigravity thread');
        } else {
          showToast('Comment saved');
        }
        renderCommentsDrawer();
      } catch (err) {
        showToast(err?.message || 'Could not save comment');
      } finally {
        commentSubmitting = false;
      }
    }

    formEl?.addEventListener('submit', (e) => {
      e.preventDefault();
      submitComment({ sendToThread: canLiveSend });
    });

    el.drawerContent.querySelector('#zg-comment-post-only')?.addEventListener('click', () => {
      submitComment({ sendToThread: false });
    });

    inputEl?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        submitComment({ sendToThread: canLiveSend });
      }
    });

    listEl?.addEventListener('click', async (e) => {
      const seekBtn = e.target.closest('[data-seek-sec]');
      if (seekBtn && activeViewerVideo) {
        activeViewerVideo.currentTime = Number(seekBtn.dataset.seekSec);
        activeViewerVideo.play().catch(() => {});
        return;
      }
      const sendBtn = e.target.closest('[data-send-comment]');
      if (sendBtn && hostBridge?.canSendToThread) {
        const c = state.viewer.comments.find((x) => x.id === sendBtn.dataset.sendComment);
        if (!c) return;
        await hostBridge.sendToThread(
          formatCommentForAntigravity(item, c.body, c.videoTimeSec, c.attachments || []),
        );
        await apiJson(`/api/comments/${c.id}/sent`, { method: 'POST' });
        c.status = 'sent';
        renderCommentsDrawer();
        showToast('Sent to Antigravity thread');
        return;
      }
      const copyBtn = e.target.closest('[data-copy-comment]');
      if (copyBtn) {
        const c = state.viewer.comments.find((x) => x.id === copyBtn.dataset.copyComment);
        if (!c) return;
        const formatted = formatCommentForAntigravity(item, c.body, c.videoTimeSec, c.attachments || []);
        await copyTextSmart(formatted, 'Copied for Antigravity thread');
        return;
      }
      const resBtn = e.target.closest('[data-toggle-resolve]');
      if (resBtn) {
        const id = resBtn.dataset.toggleResolve;
        const nextAction = resBtn.dataset.curStatus === 'resolved' ? 'reopen' : 'resolve';
        const data = await apiJson(`/api/comments/${id}/${nextAction}`, { method: 'POST' });
        const target = state.viewer.comments.find((x) => x.id === id);
        if (target && data.comment) target.status = data.comment.status;
        renderCommentsDrawer();
        return;
      }
      const delBtn = e.target.closest('[data-del-comment]');
      if (delBtn) {
        const id = delBtn.dataset.delComment;
        await apiJson(`/api/comments/${id}`, { method: 'DELETE' });
        state.viewer.comments = state.viewer.comments.filter((x) => x.id !== id);
        item.commentCount = state.viewer.comments.length;
        updateItemCommentCountInDom(item.id, item.commentCount, true);
        syncViewerCommentPill(item);
        renderCommentsDrawer();
      }
    });
  }

  function preloadAdjacentViewerImages() {
    const { items, index } = state.viewer;
    if (items.length <= 1) return;
    for (const delta of [-1, 1]) {
      const neighbor = items[(index + delta + items.length) % items.length];
      if (neighbor && neighbor.mediaType === 'image') {
        if (mcpTransport) {
          fetchRpcAssetUrl(mediaPath(neighbor));
        } else {
          const pre = new Image();
          pre.src = mediaUrl(neighbor);
        }
      }
    }
  }

  function renderViewer({ direction = 0, startOffsetPx = 0, resumeTime = 0 } = {}) {
    const { items, index } = state.viewer;
    const item = items[index];
    if (!item) return;

    activeViewerVideo = null;
    setViewerZoom(false);

    const multi = items.length > 1;
    el.viewerCounter.hidden = !multi;
    if (multi) el.viewerCounter.textContent = `${index + 1} / ${items.length}`;
    el.vPrev.hidden = !multi;
    el.vNext.hidden = !multi;
    el.vZoom.hidden = item.mediaType !== 'image';

    // Bottom X-style author & caption
    const handle = formatHandle(item.projectName, item.folderLabel);

    const vHasIcon = Boolean(projectIconUrl(item.projectName));
    el.vAuthor.innerHTML = `
      <span class="zg-avatar ${vHasIcon ? 'has-icon' : ''}" style="inline-size:36px;block-size:36px;font-size:0.74rem;background:${avatarColor(item.projectName)}">${renderAvatarInner(item.projectName)}</span>
      <div class="zg-v-author-text">
        <span class="zg-v-author-name">${escapeHtml(item.projectName)}</span>
        <span class="zg-v-author-handle">${escapeHtml(handle)} · ${formatRelTime(item.mtimeMs)}</span>
      </div>
    `;
    const postNote = state.viewer.post?.note || '';
    el.viewerCaption.innerHTML = postNote
      ? `<div>${escapeHtml(item.threadTitle || item.filename)}</div><div class="zg-v-note">${escapeHtml(postNote)}</div>`
      : escapeHtml(item.threadTitle || item.filename);

    syncViewerStar(item);
    syncViewerCommentPill(item);
    el.vCopyImg.hidden = item.mediaType !== 'image';

    // Preserve outgoing slide for lightweight GPU cross-slide transition
    const prevSlide = el.viewerCanvas.querySelector('.zg-viewer-slide:not(.exiting)');
    for (const old of el.viewerCanvas.querySelectorAll('.zg-viewer-slide.exiting')) old.remove();
    for (const oldMedia of el.viewerCanvas.querySelectorAll('video, audio')) oldMedia.pause();

    const slide = document.createElement('div');
    slide.className = 'zg-viewer-slide';

    // Main Media Canvas
    if (item.mediaType === 'image') {
      el.vTransport.hidden = true;
      slide.innerHTML = `<img ${imgSrcAttr(mediaPath(item))} alt="${escapeHtml(item.filename)}" draggable="false">`;
      slide.querySelector('img')?.addEventListener('dblclick', () => {
        setViewerZoom(!state.viewer.zoomed);
      });
    } else if (item.mediaType === 'video') {
      // playsinline + custom X-style scrub bar = full screen in current phone orientation, unmuted on open!
      el.vTransport.hidden = false;
      const videoAttrs = mcpTransport
        ? `autoplay loop playsinline webkit-playsinline preload="auto"`
        : `autoplay loop playsinline webkit-playsinline preload="auto" poster="${thumbUrl(item)}" src="${mediaUrl(item)}"`;
      slide.innerHTML = `<video ${videoAttrs}></video>`;
      const v = slide.querySelector('video');
      activeViewerVideo = v;
      v.playsInline = true;
      v.muted = state.viewer.muted;
      v.playbackRate = PLAYBACK_RATES[state.viewer.rateIdx];
      if (mcpTransport) {
        fetchRpcAssetUrl(thumbPath(item)).then((pUrl) => {
          if (pUrl && v.isConnected) v.poster = pUrl;
        });
        fetchRpcAssetUrl(mediaPath(item), 6 * 1024 * 1024).then((vUrl) => {
          if (!v.isConnected) return;
          if (vUrl) {
            v.src = vUrl;
            v.play().catch(() => {
              v.muted = true;
              state.viewer.muted = true;
              v.play().catch(() => {});
              updateVideoTransportUi();
            });
          } else {
            showToast('Start Cloudflare Tunnel in Connect to stream HD video on mobile');
          }
        });
      }
      if (resumeTime > 0) {
        const applyResume = () => {
          if (Number.isFinite(v.duration) && resumeTime < v.duration) {
            v.currentTime = resumeTime;
          }
        };
        if (v.readyState >= 1) applyResume();
        else v.addEventListener('loadedmetadata', applyResume, { once: true });
      }
      v.addEventListener('timeupdate', updateVideoTransportUi);
      v.addEventListener('loadedmetadata', updateVideoTransportUi);
      v.addEventListener('play', updateVideoTransportUi);
      v.addEventListener('pause', updateVideoTransportUi);
      v.addEventListener('click', () => {
        if (v.paused) {
          v.play().catch(() => {});
          flashPlayHud(ICONS.play);
        } else {
          v.pause();
          flashPlayHud(ICONS.pause);
        }
      });
      v.play().catch(() => {
        // Only fall back to muted if browser autoplay policy rejects unmuted playback
        v.muted = true;
        state.viewer.muted = true;
        v.play().catch(() => {});
        updateVideoTransportUi();
      });
      updateVideoTransportUi();
    } else {
      el.vTransport.hidden = true;
      slide.innerHTML = `
        <div style="inline-size:min(90%, 460px);padding:1.6rem;border-radius:20px;background:rgba(255,255,255,0.08);backdrop-filter:blur(16px);display:flex;flex-direction:column;gap:0.9rem;text-align:center">
          <div style="font-weight:600;font-size:0.95rem">${escapeHtml(item.filename)}</div>
          <audio controls autoplay ${mcpTransport ? '' : `src="${mediaUrl(item)}"`} style="inline-size:100%"></audio>
        </div>
      `;
      if (mcpTransport) {
        const aEl = slide.querySelector('audio');
        fetchRpcAssetUrl(mediaPath(item), 6 * 1024 * 1024).then((aUrl) => {
          if (aUrl && aEl?.isConnected) {
            aEl.src = aUrl;
            aEl.play().catch(() => {});
          }
        });
      }
    }

    const animateSlide = direction !== 0 && !prefersReducedMotion;
    if (animateSlide && prevSlide) {
      prevSlide.classList.add('exiting');
      el.viewerCanvas.appendChild(slide);

      const exitTarget = direction > 0 ? -90 : 90;
      const enterStart = direction > 0 ? 72 : -72;
      const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';

      const exitAnim = prevSlide.animate(
        [
          { transform: `translate3d(${startOffsetPx}px, 0, 0)`, opacity: 1 },
          { transform: `translate3d(${startOffsetPx + exitTarget}px, 0, 0)`, opacity: 0 },
        ],
        { duration: 190, easing, fill: 'forwards' },
      );
      exitAnim.onfinish = () => prevSlide.remove();

      slide.animate(
        [
          { transform: `translate3d(${enterStart}px, 0, 0) scale(0.985)`, opacity: 0.2 },
          { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
        ],
        { duration: 220, easing },
      );
    } else {
      el.viewerCanvas.innerHTML = '';
      el.viewerCanvas.appendChild(slide);
    }

    // Filmstrip for multi-image posts
    if (multi && items.length <= 40) {
      el.viewerFilmstrip.hidden = false;
      el.viewerFilmstrip.innerHTML = items
        .map(
          (it, idx) => `
          <button type="button" class="zg-film-thumb ${idx === index ? 'active' : ''}" data-film-idx="${idx}" aria-label="View item ${idx + 1}">
            ${it.mediaType === 'audio' ? '<span style="display:grid;place-items:center;inline-size:100%;block-size:100%;color:#fff">♪</span>' : `<img ${imgSrcAttr(thumbPath(it))} alt="" loading="lazy">`}
          </button>`,
        )
        .join('');
      el.viewerFilmstrip.querySelector('.zg-film-thumb.active')?.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    } else {
      el.viewerFilmstrip.hidden = true;
      el.viewerFilmstrip.innerHTML = '';
    }

    preloadAdjacentViewerImages();
    loadViewerComments(item);
    if (state.viewer.panel === 'info') renderInfoDrawer();
    else if (state.viewer.panel === 'comments') renderCommentsDrawer();
  }

  function stepViewer(delta, startOffsetPx = 0) {
    const len = state.viewer.items.length;
    if (len <= 1) return;
    state.viewer.index = (state.viewer.index + delta + len) % len;
    renderViewer({ direction: delta > 0 ? 1 : -1, startOffsetPx });
  }

  function openViewer(postId, idx = 0, { panel = 'closed' } = {}) {
    const post =
      state.posts.find((p) => p.postId === postId) ||
      state.threadView.inlinePosts.get(postId);
    if (!post) return;

    // Seamlessly hand off timestamp from inline autoplaying timeline video, and unmute on open!
    let resumeTime = 0;
    const inlineVideo = el.content.querySelector(`[data-post-id="${postId}"] video`);
    if (inlineVideo && Number.isFinite(inlineVideo.currentTime)) {
      resumeTime = inlineVideo.currentTime;
    }

    // Pause background timeline videos while theater viewer is open
    for (const v of el.content.querySelectorAll('video')) v.pause();

    if (state.view === 'grid') {
      const flat = state.posts.flatMap((p) => p.items);
      const flatIdx = flat.findIndex((it) => it.id === post.items[0].id);
      state.viewer = {
        ...state.viewer,
        items: flat,
        index: Math.max(0, flatIdx),
        post,
        panel,
        zoomed: false,
        muted: false,
        comments: [],
      };
    } else {
      state.viewer = {
        ...state.viewer,
        items: post.items,
        index: idx,
        post,
        panel,
        zoomed: false,
        muted: false,
        comments: [],
      };
    }
    setViewerPanel(panel);
    if (!el.viewer.open) el.viewer.showModal();
    renderViewer({ direction: 0, resumeTime });
  }

  // Video Scrub Bar Pointer Dragging (Desktop & Mobile Touch)
  let scrubbing = false;
  function seekFromPointer(clientX) {
    const v = activeViewerVideo;
    if (!v || !Number.isFinite(v.duration) || v.duration <= 0) return;
    const rect = el.scrubTrack.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    v.currentTime = ratio * v.duration;
    updateVideoTransportUi();
  }
  el.scrubTrack.addEventListener('pointerdown', (e) => {
    scrubbing = true;
    el.scrubTrack.setPointerCapture(e.pointerId);
    seekFromPointer(e.clientX);
  });
  el.scrubTrack.addEventListener('pointermove', (e) => {
    if (scrubbing) seekFromPointer(e.clientX);
  });
  el.scrubTrack.addEventListener('pointerup', () => {
    scrubbing = false;
  });

  el.tPlay.addEventListener('click', () => {
    if (!activeViewerVideo) return;
    if (activeViewerVideo.paused) activeViewerVideo.play().catch(() => {});
    else activeViewerVideo.pause();
  });
  el.tTime.addEventListener('click', () => {
    state.viewer.showRemaining = !state.viewer.showRemaining;
    updateVideoTransportUi();
  });
  el.tRate.addEventListener('click', () => {
    state.viewer.rateIdx = (state.viewer.rateIdx + 1) % PLAYBACK_RATES.length;
    if (activeViewerVideo) activeViewerVideo.playbackRate = PLAYBACK_RATES[state.viewer.rateIdx];
    updateVideoTransportUi();
  });
  el.tMute.addEventListener('click', () => {
    state.viewer.muted = !state.viewer.muted;
    if (activeViewerVideo) activeViewerVideo.muted = state.viewer.muted;
    updateVideoTransportUi();
  });

  el.vPrev.addEventListener('click', () => stepViewer(-1));
  el.vNext.addEventListener('click', () => stepViewer(1));
  el.vZoom.addEventListener('click', () => setViewerZoom(!state.viewer.zoomed));
  el.vInfo.addEventListener('click', () =>
    setViewerPanel(state.viewer.panel === 'info' ? 'closed' : 'info'),
  );
  el.vComment.addEventListener('click', () =>
    setViewerPanel(state.viewer.panel === 'comments' ? 'closed' : 'comments'),
  );
  el.vDrawerClose.addEventListener('click', () => setViewerPanel('closed'));
  el.vStar.addEventListener('click', () => {
    const cur = state.viewer.items[state.viewer.index];
    if (cur) toggleStar(cur.id);
  });
  el.vCopyImg.addEventListener('click', () => {
    const cur = state.viewer.items[state.viewer.index];
    if (cur) copyImageSmart(cur);
  });
  el.vDownload.addEventListener('click', () => {
    const cur = state.viewer.items[state.viewer.index];
    if (cur) saveMediaToDownloadsSmart(cur);
  });
  el.vCopyRef.addEventListener('click', () => {
    const cur = state.viewer.items[state.viewer.index];
    if (!cur) return;
    const ts =
      cur.mediaType === 'video' && activeViewerVideo
        ? ` (${formatDuration(activeViewerVideo.currentTime || 0)})`
        : '';
    const ref = `[${cur.filename}](file://${cur.absPath})${ts}`;
    copyTextSmart(ref, 'Copied reference for Antigravity');
  });

  el.viewerFilmstrip.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-film-idx]');
    if (!btn) return;
    const nextIdx = Number(btn.dataset.filmIdx);
    const dir = nextIdx === state.viewer.index ? 0 : nextIdx > state.viewer.index ? 1 : -1;
    state.viewer.index = nextIdx;
    renderViewer({ direction: dir });
  });

  el.viewerCanvas.addEventListener('click', (e) => {
    const slide = el.viewerCanvas.querySelector('.zg-viewer-slide:not(.exiting)');
    if ((e.target === el.viewerCanvas || e.target === slide) && !state.viewer.zoomed) {
      el.viewer.close();
    }
  });

  // Mobile finger-tracking horizontal swipe (with velocity detection & spring-back)
  let swipe = null;
  el.viewerStage.addEventListener(
    'touchstart',
    (e) => {
      if (
        state.viewer.zoomed ||
        e.touches.length !== 1 ||
        e.target.closest('.zg-scrub-track, .zg-filmstrip, button, a')
      ) {
        swipe = null;
        return;
      }
      swipe = {
        startX: e.touches[0].clientX,
        startY: e.touches[0].clientY,
        startT: performance.now(),
        dx: 0,
        locked: null,
        slideEl: el.viewerCanvas.querySelector('.zg-viewer-slide:not(.exiting)'),
      };
    },
    { passive: true },
  );

  el.viewerStage.addEventListener(
    'touchmove',
    (e) => {
      if (!swipe || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - swipe.startX;
      const dy = e.touches[0].clientY - swipe.startY;
      if (!swipe.locked) {
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.15) {
          swipe.locked = 'x';
        } else if (Math.abs(dy) > 10) {
          swipe.locked = 'y';
          return;
        } else {
          return;
        }
      }
      if (swipe.locked !== 'x') return;
      e.preventDefault();
      const canStep = state.viewer.items.length > 1;
      const visualDx = canStep ? dx : dx * 0.28;
      swipe.dx = visualDx;
      if (swipe.slideEl) {
        swipe.slideEl.style.transition = 'none';
        swipe.slideEl.style.transform = `translate3d(${visualDx}px, 0, 0)`;
        if (canStep) {
          const fade = Math.max(0.55, 1 - Math.abs(visualDx) / 520);
          swipe.slideEl.style.opacity = String(fade);
        }
      }
    },
    { passive: false },
  );

  const finishSwipe = () => {
    if (!swipe) return;
    const { dx, startT, locked, slideEl } = swipe;
    swipe = null;
    if (locked !== 'x' || !slideEl) return;

    const dt = Math.max(1, performance.now() - startT);
    const velocity = Math.abs(dx) / dt;
    const canStep = state.viewer.items.length > 1;
    const shouldStep = canStep && (Math.abs(dx) > 52 || (Math.abs(dx) > 22 && velocity > 0.35));

    if (shouldStep) {
      slideEl.style.transition = '';
      stepViewer(dx < 0 ? 1 : -1, dx);
    } else {
      slideEl.style.transition = 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease';
      slideEl.style.transform = 'translate3d(0, 0, 0)';
      slideEl.style.opacity = '1';
      setTimeout(() => {
        if (slideEl) slideEl.style.transition = '';
      }, 210);
    }
  };

  el.viewerStage.addEventListener('touchend', finishSwipe, { passive: true });
  el.viewerStage.addEventListener('touchcancel', finishSwipe, { passive: true });

  el.viewer.addEventListener('keydown', (e) => {
    // Don't hijack typing inside comment textarea or when context menu has focus
    if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return;
    if (e.target.closest?.('.zg-ctx-menu')) return;
    if ((e.metaKey || e.ctrlKey) && (e.key === 'c' || e.key === 'C')) {
      if (window.getSelection?.()?.toString()) return;
      const cur = state.viewer.items[state.viewer.index];
      if (cur?.mediaType === 'image') {
        e.preventDefault();
        copyImageSmart(cur);
      }
      return;
    }
    if ((e.metaKey || e.ctrlKey) && (e.key === 's' || e.key === 'S')) {
      const cur = state.viewer.items[state.viewer.index];
      if (cur) {
        e.preventDefault();
        saveMediaAsSmart(cur);
      }
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepViewer(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepViewer(1);
    } else if (e.key === ' ' && activeViewerVideo) {
      e.preventDefault();
      if (activeViewerVideo.paused) activeViewerVideo.play().catch(() => {});
      else activeViewerVideo.pause();
    } else if (e.key === 'c' || e.key === 'C') {
      e.preventDefault();
      setViewerPanel(state.viewer.panel === 'comments' ? 'closed' : 'comments');
    } else if (e.key === 'i' || e.key === 'I') {
      e.preventDefault();
      setViewerPanel(state.viewer.panel === 'info' ? 'closed' : 'info');
    } else if (e.key === 's' || e.key === 'S') {
      e.preventDefault();
      const cur = state.viewer.items[state.viewer.index];
      if (cur) toggleStar(cur.id);
    } else if ((e.key === 'z' || e.key === 'Z') && !el.vZoom.hidden) {
      e.preventDefault();
      setViewerZoom(!state.viewer.zoomed);
    }
  });

  el.viewer.addEventListener('close', () => {
    for (const m of el.viewerCanvas.querySelectorAll('video, audio')) m.pause();
    activeViewerVideo = null;
    for (const a of state.viewer.draftAttachments) {
      if (a.previewUrl) URL.revokeObjectURL(a.previewUrl);
    }
    state.viewer.draftAttachments = [];
    // Resume muted autoplay on whichever timeline videos are still in the viewport
    if (!prefersReducedMotion) {
      for (const v of visibleVideos) {
        if (v.isConnected) v.play().catch(() => {});
      }
    }
  });

  // =========================================================
  // CONNECT SHEET
  // =========================================================
  async function renderShareModal() {
    el.shareBody.innerHTML = `<div style="color:var(--zg-text-2)">Loading…</div>`;
    try {
      const net = await apiJson('/api/network');
      const tunnelRunning = net.tunnel?.status === 'running';
      const tunnelStarting =
        net.tunnel?.status === 'starting' || net.tunnel?.status === 'reconnecting';

      el.shareBody.innerHTML = `
        ${
          state.deferredInstallPrompt
            ? `<div class="zg-net-card" style="justify-content:space-between">
                <div style="font-size:0.84rem"><strong>Install ZeroGravity</strong><div style="color:var(--zg-text-2);font-size:0.78rem">Add as a standalone app</div></div>
                <button type="button" class="zg-btn-primary" id="zg-install-pwa">Install</button>
              </div>`
            : ''
        }

        <div class="zg-net-card">
          <div class="zg-qr-box" title="Scan on Wi-Fi">${net.lanQrSvg || ''}</div>
          <div class="zg-net-info">
            <div class="zg-net-title">Local Wi-Fi</div>
            <div style="font-size:0.78rem;color:var(--zg-text-2)">Scan with your phone on the same network.</div>
            <div class="zg-url-row">
              <div class="zg-code-box">${escapeHtml(net.lanUrl)}</div>
              <button type="button" class="zg-btn-tonal" data-copy-text="${escapeHtml(net.lanUrl)}">Copy</button>
            </div>
          </div>
        </div>

        <div class="zg-net-card">
          ${tunnelRunning && net.tunnelQrSvg ? `<div class="zg-qr-box">${net.tunnelQrSvg}</div>` : ''}
          <div class="zg-net-info">
            <div class="zg-net-title">
              Cloudflare Tunnel
              <span style="font-size:0.74rem;color:var(--zg-text-2)">· ${escapeHtml(net.tunnel?.status || 'off')}</span>
            </div>
            <div style="font-size:0.78rem;color:var(--zg-text-2)">Access remotely over HTTPS with PIN protection.</div>

            ${
              tunnelRunning && net.tunnel?.url
                ? `<div class="zg-url-row">
                    <div class="zg-code-box">${escapeHtml(net.tunnel.url)}</div>
                    <button type="button" class="zg-btn-tonal" data-copy-text="${escapeHtml(net.tunnel.url)}">Copy</button>
                  </div>`
                : ''
            }

            ${net.tunnel?.error ? `<div style="font-size:0.78rem;color:var(--zg-danger)">${escapeHtml(net.tunnel.error)}</div>` : ''}

            <div class="zg-url-row">
              <span style="font-size:0.76rem;color:var(--zg-text-2)">PIN</span>
              <div class="zg-code-box" style="flex:0 0 auto;letter-spacing:0.12em;font-weight:600">${escapeHtml(net.accessKey)}</div>
              ${
                !net.isRemote
                  ? `<button type="button" class="zg-btn-tonal" data-copy-text="${escapeHtml(net.accessKey)}">Copy</button>
                     <button type="button" class="zg-btn-tonal" id="zg-rotate-key">Rotate</button>`
                  : ''
              }
            </div>

            ${
              !net.isRemote
                ? `<div style="display:flex;gap:0.45rem;margin-block-start:0.15rem">
                    ${
                      tunnelRunning || tunnelStarting
                        ? `<button type="button" class="zg-btn-danger" id="zg-stop-tunnel">Stop tunnel</button>`
                        : `<button type="button" class="zg-btn-primary" id="zg-start-quick-tunnel" ${net.tunnel?.available ? '' : 'disabled'}>Start Quick Tunnel</button>`
                    }
                  </div>
                  ${
                    !tunnelRunning && !tunnelStarting
                      ? `<details style="font-size:0.78rem;color:var(--zg-text-2);margin-block-start:0.2rem">
                          <summary style="cursor:pointer;font-weight:500">Custom named tunnel</summary>
                          <div style="display:flex;flex-direction:column;gap:0.45rem;margin-block-start:0.5rem">
                            <input id="zg-cf-token" type="password" placeholder="Tunnel token" class="zg-field">
                            <input id="zg-cf-url" type="url" placeholder="https://zerogravity.robertbuilt.com" class="zg-field">
                            <button type="button" class="zg-btn-tonal" id="zg-start-named-tunnel" style="align-self:flex-start">Connect</button>
                          </div>
                        </details>`
                      : ''
                  }`
                : ''
            }
          </div>
        </div>
      `;

      el.shareBody.querySelector('#zg-install-pwa')?.addEventListener('click', async () => {
        if (!state.deferredInstallPrompt) return;
        state.deferredInstallPrompt.prompt();
        await state.deferredInstallPrompt.userChoice;
        state.deferredInstallPrompt = null;
        renderShareModal();
      });

      el.shareBody.querySelectorAll('[data-copy-text]').forEach((btn) => {
        btn.addEventListener('click', () => {
          copyTextSmart(btn.dataset.copyText, 'Copied');
        });
      });

      el.shareBody.querySelector('#zg-start-quick-tunnel')?.addEventListener('click', async (e) => {
        e.currentTarget.disabled = true;
        e.currentTarget.textContent = 'Starting…';
        await apiJson('/api/tunnel/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'quick' }),
        });
        await renderShareModal();
        loadStats();
      });

      el.shareBody.querySelector('#zg-start-named-tunnel')?.addEventListener('click', async () => {
        const token = el.shareBody.querySelector('#zg-cf-token')?.value?.trim() || '';
        const publicUrl = el.shareBody.querySelector('#zg-cf-url')?.value?.trim() || '';
        if (!token) return showToast('Enter a tunnel token');
        await apiJson('/api/tunnel/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'named', token, publicUrl }),
        });
        await renderShareModal();
        loadStats();
      });

      el.shareBody.querySelector('#zg-stop-tunnel')?.addEventListener('click', async () => {
        await apiJson('/api/tunnel/stop', { method: 'POST' });
        await renderShareModal();
        loadStats();
        showToast('Tunnel stopped');
      });

      el.shareBody.querySelector('#zg-rotate-key')?.addEventListener('click', async () => {
        await apiJson('/api/auth/rotate', { method: 'POST' });
        await renderShareModal();
        showToast('PIN rotated');
      });
    } catch {
      el.shareBody.innerHTML = `<div style="color:var(--zg-danger)">Could not reach ZeroGravity server.</div>`;
    }
  }

  // =========================================================
  // EVENT WIRING
  // =========================================================
  el.tabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-type]');
    if (!btn) return;
    const t = btn.dataset.type;
    if (t === 'starred') {
      state.starredOnly = true;
      state.type = 'all';
    } else {
      state.starredOnly = false;
      state.type = t;
    }
    renderTabs();
    loadFeed({ reset: true });
  });

  el.projTrigger.addEventListener('click', () => {
    renderProjectPicker();
    el.projectDialog.showModal();
  });

  el.projList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pick-project]');
    if (!btn) return;
    state.project = btn.dataset.pickProject;
    el.projectDialog.close();
    renderProjectTrigger();
    loadFeed({ reset: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  el.searchToggle.addEventListener('click', () => {
    const open = el.headerRow.classList.toggle('searching');
    el.searchToggle.classList.toggle('active', open);
    if (open) el.search.focus();
  });

  el.searchClose.addEventListener('click', () => {
    el.headerRow.classList.remove('searching');
    el.searchToggle.classList.remove('active');
    if (state.search) {
      state.search = '';
      el.search.value = '';
      loadFeed({ reset: true });
    }
  });

  el.search.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') el.searchClose.click();
  });

  let searchTimer = null;
  el.search.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.search = el.search.value;
      loadFeed({ reset: true });
    }, 200);
  });

  el.optionsBtn.addEventListener('click', () => {
    renderOptionsDialog();
    el.optionsDialog.showModal();
  });

  el.shareBtn.addEventListener('click', () => {
    el.shareDialog.showModal();
    renderShareModal();
  });

  el.homeBtn.addEventListener('click', (e) => {
    e.preventDefault();
    state.project = 'all';
    state.conversationId = '';
    state.conversationTitle = '';
    state.type = 'all';
    state.starredOnly = false;
    state.search = '';
    el.search.value = '';
    el.headerRow.classList.remove('searching');
    el.searchToggle.classList.remove('active');
    renderTabs();
    renderThreadBanner();
    renderProjectTrigger();
    loadFeed({ reset: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  el.threadBack.addEventListener('click', () => focusThread('', ''));
  el.threadCopy.addEventListener('click', () => {
    if (state.conversationTitle) copyQuickJumpTitle(state.conversationTitle);
  });

  // Thread View controls
  el.tvBack.addEventListener('click', closeThreadView);
  el.tvCopyTitle.addEventListener('click', () => {
    if (state.threadView.data?.threadTitle) copyQuickJumpTitle(state.threadView.data.threadTitle);
  });
  el.tvAttachClear.addEventListener('click', () => {
    state.threadView.attachedMedia = null;
    renderThreadAttachChip();
  });

  // Clicking inline media inside Thread View opens the full-viewport media viewer
  el.tvStream.addEventListener('click', (e) => {
    const openEl = e.target.closest('[data-open-post]');
    if (openEl) {
      openViewer(openEl.dataset.openPost, Number(openEl.dataset.openIdx || 0));
    }
  });

  // Clicking author/caption in Media Viewer jumps right into that item's Thread View
  el.vAuthor.style.cursor = 'pointer';
  el.viewerCaption.style.cursor = 'pointer';
  const openViewerItemThread = () => {
    const cur = state.viewer.items[state.viewer.index];
    if (!cur) return;
    el.viewer.close();
    openThreadView(cur.rootConversationId, { attachedMedia: cur });
  };
  el.vAuthor.addEventListener('click', openViewerItemThread);
  el.viewerCaption.addEventListener('click', openViewerItemThread);

  // Auto-size thread composer textarea + file/paste/drop attachments
  async function addThreadFiles(fileList) {
    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length) return;
    for (const f of files) {
      try {
        const uploaded = await uploadAttachmentFile(f, state.threadView.conversationId);
        if (uploaded) {
          state.threadView.draftAttachments.push(uploaded);
          renderThreadDraftAttachments();
        }
      } catch (err) {
        showToast(err?.message || `Could not attach ${f.name || 'file'}`);
      }
    }
  }

  el.tvAttachBtn?.addEventListener('click', () => el.tvFile?.click());
  el.tvFile?.addEventListener('change', async () => {
    await addThreadFiles(el.tvFile.files);
    el.tvFile.value = '';
    el.tvInput?.focus();
  });
  el.tvInput.addEventListener('paste', async (e) => {
    const files = extractClipboardFiles(e.clipboardData);
    if (files.length === 0) return;
    const plainText = e.clipboardData?.getData('text/plain') || '';
    if (!plainText.trim()) e.preventDefault();
    await addThreadFiles(files);
  });
  el.tvForm.addEventListener('dragover', (e) => {
    if (e.dataTransfer?.types?.includes('Files')) {
      e.preventDefault();
      el.tvForm.classList.add('zg-drop-active');
    }
  });
  el.tvForm.addEventListener('dragleave', (e) => {
    if (!el.tvForm.contains(e.relatedTarget)) el.tvForm.classList.remove('zg-drop-active');
  });
  el.tvForm.addEventListener('drop', async (e) => {
    el.tvForm.classList.remove('zg-drop-active');
    if (e.dataTransfer?.files?.length) {
      e.preventDefault();
      await addThreadFiles(e.dataTransfer.files);
      el.tvInput?.focus();
    }
  });

  el.tvInput.addEventListener('input', () => {
    el.tvInput.style.blockSize = 'auto';
    el.tvInput.style.blockSize = `${Math.min(140, el.tvInput.scrollHeight)}px`;
  });
  el.tvInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      el.tvForm.requestSubmit();
    }
  });

  el.tvForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (state.threadView.sending) return;
    const rawText = el.tvInput.value.trim();
    const convId = state.threadView.conversationId;
    const attachments = state.threadView.draftAttachments.map(({ previewUrl, ...rest }) => rest);
    if ((!rawText && attachments.length === 0) || !convId) return;

    const attached = state.threadView.attachedMedia;
    const attBlock = formatAttachmentsForAntigravity(attachments);
    const payloadText = attached
      ? formatCommentForAntigravity(attached, rawText, null, attachments)
      : [rawText, attBlock].filter(Boolean).join('\n');

    // If direct sidecar sending isn't enabled yet, fall back cleanly
    if (!state.agentApiAvailable && !hostBridge?.canSendToThread) {
      await copyTextSmart(
        payloadText,
        'Copied message — enable Thread Bridge sidecar to send directly',
      );
      return;
    }

    state.threadView.sending = true;
    el.tvSend.disabled = true;
    el.tvInput.value = '';
    el.tvInput.style.blockSize = 'auto';
    state.threadView.attachedMedia = null;
    for (const a of state.threadView.draftAttachments) {
      if (a.previewUrl) URL.revokeObjectURL(a.previewUrl);
    }
    state.threadView.draftAttachments = [];
    renderThreadAttachChip();
    renderThreadDraftAttachments();

    state.threadView.optimistic.push({
      id: `opt-${Date.now()}`,
      role: 'user',
      text: payloadText,
      createdAt: Date.now(),
      media: [],
    });
    if (state.threadView.data) renderThreadStream(state.threadView.data, { scrollBottom: true });

    try {
      if (state.agentApiAvailable) {
        await sendDirectToConversation(convId, payloadText, {
          mediaId: attached?.id || '',
          rawNote: rawText,
          attachments,
        });
      } else if (hostBridge?.canSendToThread) {
        await hostBridge.sendToThread(payloadText);
      }
      showToast(state.threadView.data?.isLive ? 'Queued into running thread' : 'Sent to thread');
      setTimeout(() => refreshThreadView({ initial: false }), 1200);
    } catch (err) {
      state.threadView.optimistic.pop();
      if (state.threadView.data) renderThreadStream(state.threadView.data);
      el.tvInput.value = rawText;
      showToast(err?.message || 'Could not send message');
    } finally {
      state.threadView.sending = false;
      el.tvSend.disabled = false;
    }
  });

  // Escape closes Thread View when no dialog is open
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.threadView.open && !document.querySelector('dialog[open]')) {
      if (document.activeElement !== el.tvInput) closeThreadView();
    }
  });

  el.content.addEventListener('click', (e) => {
    const downloadLink = e.target.closest('[data-download-item]');
    if (downloadLink) {
      e.stopPropagation();
      if (hostBridge && state.isLocalMachine) {
        e.preventDefault();
        const found = findMediaItemById(downloadLink.dataset.downloadItem);
        if (found?.item) saveMediaToDownloadsSmart(found.item);
      }
      return;
    }
    const starBtn = e.target.closest('[data-star-id]');
    if (starBtn) {
      e.stopPropagation();
      toggleStar(starBtn.dataset.starId);
      return;
    }
    const commentBtn = e.target.closest('[data-comment-post]');
    if (commentBtn) {
      e.stopPropagation();
      openViewer(commentBtn.dataset.commentPost, 0, { panel: 'comments' });
      return;
    }
    const copyTitleBtn = e.target.closest('[data-copy-title]');
    if (copyTitleBtn) {
      e.stopPropagation();
      copyQuickJumpTitle(copyTitleBtn.dataset.copyTitle);
      return;
    }
    const openThreadBtn = e.target.closest('[data-open-thread]');
    if (openThreadBtn) {
      e.stopPropagation();
      openThreadView(openThreadBtn.dataset.openThread);
      return;
    }
    const projBtn = e.target.closest('[data-filter-project]');
    if (projBtn) {
      e.stopPropagation();
      state.project = projBtn.dataset.filterProject;
      state.conversationId = '';
      state.conversationTitle = '';
      renderThreadBanner();
      renderProjectTrigger();
      loadFeed({ reset: true });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const openEl = e.target.closest('[data-open-post]');
    if (openEl) {
      openViewer(openEl.dataset.openPost, Number(openEl.dataset.openIdx || 0));
      return;
    }
    // Clicking anywhere else on a timeline post (outside links/controls/media) opens the full Thread View!
    if (!e.target.closest('a, button, video, audio, .zg-waveform')) {
      const tweet = e.target.closest('.zg-tweet[data-post-id]');
      if (tweet) {
        const post = state.posts.find((p) => p.postId === tweet.dataset.postId);
        if (post?.rootConversationId) openThreadView(post.rootConversationId);
      }
    }
  });

  const handleLoadNewDrops = () => {
    if (window.scrollY > 40) window.scrollTo({ top: 0, behavior: 'smooth' });
    mergeLatestFeed();
    scheduleLoadStats(200);
  };

  el.inlineNewBtn.addEventListener('click', handleLoadNewDrops);
  el.newDrops.addEventListener('click', handleLoadNewDrops);

  const scrollObserver = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting) && state.nextCursor && !state.loading) {
        loadFeed({ reset: false });
      }
    },
    { rootMargin: '500px 0px' },
  );
  scrollObserver.observe(el.sentinel);

  let activeEventSource = null;
  let hadConnectedOnce = false;
  let lastForegroundSyncAt = 0;
  let foregroundSyncInFlight = false;

  async function syncOnReturn({ force = false } = {}) {
    const now = Date.now();
    if (!force && (foregroundSyncInFlight || now - lastForegroundSyncAt < 900)) return;
    lastForegroundSyncAt = now;

    if (state.threadView.open) {
      refreshThreadView({ initial: false });
      return;
    }

    // Reconnect SSE if it closed while the tab/plugin/phone was backgrounded
    if (!mcpTransport && (!activeEventSource || activeEventSource.readyState === EventSource.CLOSED)) {
      connectEvents();
    }

    scheduleLoadStats(150);
    loadAttention();

    // Don't disrupt open modals/viewer or active search typing
    if (el.viewer.open || el.optionsDialog.open || el.shareDialog.open) return;
    if (state.loading) return;

    const atTop = window.scrollY < 180 && !state.search.trim();

    // If pending items already arrived while away and user is at top, load them immediately
    if (state.pendingItems.size > 0 && atTop) {
      loadFeed({ reset: true });
      return;
    }

    foregroundSyncInFlight = true;
    try {
      const data = await apiJson(`/api/feed?${buildFeedParams().toString()}`);
      const freshPosts = data.posts || [];
      const existingIds = new Set(state.posts.flatMap((p) => p.items.map((i) => i.id)));
      const existingStatusIds = new Set(
        state.posts.filter((p) => p.kind === 'status').map((p) => p.postId),
      );
      const newItems = [];
      let hasNewStatus = false;
      for (const p of freshPosts) {
        if (p.kind === 'status') {
          if (!existingStatusIds.has(p.postId)) hasNewStatus = true;
          continue;
        }
        for (const it of p.items) {
          if (!existingIds.has(it.id)) newItems.push(it);
        }
      }

      if (newItems.length > 0 || (hasNewStatus && atTop)) {
        if (atTop) {
          loadFeed({ reset: true });
        } else if (newItems.length > 0) {
          for (const it of newItems) {
            state.pendingItems.set(it.id, it);
          }
          renderPendingBanner();
        }
      }
    } catch {
      // ignore transient foreground sync error
    } finally {
      foregroundSyncInFlight = false;
    }
  }

  // Gently refresh Needs Attention every 15s while visible so non-media completions appear live
  setInterval(() => {
    if (document.visibilityState === 'visible' && !state.threadView.open) {
      loadAttention();
    }
  }, 15000);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') syncOnReturn();
  });
  window.addEventListener('focus', () => syncOnReturn());
  window.addEventListener('pageshow', (ev) => {
    if (ev.persisted) syncOnReturn({ force: true });
  });
  if (typeof IntersectionObserver !== 'undefined') {
    let wasHiddenInPane = false;
    const visObs = new IntersectionObserver((entries) => {
      const visible = entries.some((e) => e.isIntersecting);
      if (visible && wasHiddenInPane) syncOnReturn();
      wasHiddenInPane = !visible;
    });
    visObs.observe(rootEl);
  }

  function connectEvents() {
    if (mcpTransport) {
      // MCP RPC mode (Antigravity Remote mobile without direct HTTP): poll gently for fresh media
      state.connected = true;
      el.liveDot.className = 'zg-live-dot';
      el.liveDot.title = 'Connected via Antigravity Remote';
      setInterval(async () => {
        if (document.visibilityState === 'hidden') return;
        try {
          const data = await apiJson(`/api/feed?${buildFeedParams().toString()}`);
          const freshPosts = data.posts || [];
          const existingIds = new Set(state.posts.flatMap((p) => p.items.map((i) => i.id)));
          let addedAny = false;
          for (const p of freshPosts) {
            for (const it of p.items) {
              if (!existingIds.has(it.id) && !state.pendingItems.has(it.id)) {
                state.pendingItems.set(it.id, it);
                addedAny = true;
              }
            }
          }
          if (addedAny) {
            renderPendingBanner();
            scheduleLoadStats(500);
          }
        } catch {
          // ignore transient poll error
        }
      }, 8000);
      return;
    }

    if (activeEventSource) {
      try {
        activeEventSource.close();
      } catch {}
    }

    const es = new EventSource(urlFor('/api/events'));
    activeEventSource = es;
    es.addEventListener('connected', () => {
      const wasReconnect = hadConnectedOnce && !state.connected;
      hadConnectedOnce = true;
      state.connected = true;
      loadStats();
      if (wasReconnect && document.visibilityState === 'visible') {
        syncOnReturn({ force: true });
      }
    });

    es.addEventListener('media:added', (ev) => {
      try {
        const item = JSON.parse(ev.data);
        scheduleLoadStats(1500);
        if (!state.buckets.has(item.sourceBucket)) return;
        if (state.project !== 'all' && item.projectName !== state.project) return;
        if (state.starredOnly) return;
        if (state.type !== 'all' && item.mediaType !== state.type) return;
        if (state.search.trim()) return;

        state.pendingItems.set(item.id, item);
        renderPendingBanner();
      } catch {
        // ignore
      }
    });

    es.addEventListener('comment:added', (ev) => {
      try {
        const { comment, item } = JSON.parse(ev.data);
        if (item) updateItemCommentCountInDom(item.id, item.commentCount, true);
        if (el.viewer.open && state.viewer.items[state.viewer.index]?.id === comment?.mediaId) {
          if (!state.viewer.comments.some((c) => c.id === comment.id)) {
            state.viewer.comments.push(comment);
            syncViewerCommentPill(state.viewer.items[state.viewer.index]);
            if (state.viewer.panel === 'comments') renderCommentsDrawer();
          }
        }
      } catch {
        // ignore
      }
    });

    es.addEventListener('scan:complete', () => {
      scheduleLoadStats(300);
      loadAttention();
      if (state.posts.length === 0) loadFeed({ reset: true });
    });

    es.addEventListener('attention', () => {
      loadAttention();
    });

    es.addEventListener('tunnel:status', () => {
      scheduleLoadStats(200);
      if (el.shareDialog.open) renderShareModal();
    });

    es.onerror = () => {
      state.connected = false;
      el.liveDot.className = 'zg-live-dot offline';
      el.liveDot.title = 'Reconnecting…';
    };
  }

  // =========================================================
  // RIGHT-CLICK MEDIA CONTEXT MENU (Popover + Anchor Positioning)
  // =========================================================
  const supportsAnchorPos =
    typeof CSS !== 'undefined' &&
    CSS.supports('position-area: block-end') &&
    typeof ToggleEvent !== 'undefined' &&
    'source' in ToggleEvent.prototype;
  const supportsNativeFocusgroup = 'focusGroup' in HTMLElement.prototype;

  function createMediaContextMenu({ anchorEl, popoverEl, inViewer = false }) {
    const listEl = popoverEl.querySelector('.zg-ctx-list');
    popoverEl.tabIndex = -1;
    let currentItem = null;
    let activeHandlers = new Map();
    let previousFocus = null;
    let openedByKeyboard = false;
    let swallowNextClick = false;
    let manualCloseListener = null;

    if (!supportsNativeFocusgroup) {
      listEl.setAttribute('role', 'menu');
    }

    function isOpen() {
      if (supportsPopover) {
        try {
          return popoverEl.matches(':popover-open');
        } catch {
          return false;
        }
      }
      return popoverEl.classList.contains('zg-ctx-open');
    }

    function hide() {
      if (!isOpen()) return;
      if (supportsPopover) {
        try {
          popoverEl.hidePopover();
        } catch {
          // ignore
        }
      } else {
        popoverEl.classList.remove('zg-ctx-open');
        if (manualCloseListener) {
          document.removeEventListener('pointerdown', manualCloseListener, true);
          manualCloseListener = null;
        }
      }
    }

    // Prevent an outside left-click that dismisses the context menu from also clicking through underneath
    document.addEventListener(
      'pointerdown',
      (e) => {
        if (isOpen() && !popoverEl.contains(e.target) && e.button === 0) {
          swallowNextClick = true;
          setTimeout(() => {
            swallowNextClick = false;
          }, 400);
        }
      },
      true,
    );
    document.addEventListener(
      'click',
      (e) => {
        if (swallowNextClick && !popoverEl.contains(e.target)) {
          swallowNextClick = false;
          e.preventDefault();
          e.stopPropagation();
        }
      },
      true,
    );

    function clampManualPosition(x, y) {
      popoverEl.dataset.manualPos = '1';
      popoverEl.style.left = `${x}px`;
      popoverEl.style.top = `${y}px`;
      requestAnimationFrame(() => {
        const rect = popoverEl.getBoundingClientRect();
        const pad = 8;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        let left = x;
        let top = y;
        if (left + rect.width > vw - pad) left = Math.max(pad, x - rect.width);
        if (top + rect.height > vh - pad) top = Math.max(pad, y - rect.height);
        popoverEl.style.left = `${Math.max(pad, Math.min(vw - rect.width - pad, left))}px`;
        popoverEl.style.top = `${Math.max(pad, Math.min(vh - rect.height - pad, top))}px`;
      });
    }

    function buildMenuItems(item) {
      const isImage = item.mediaType === 'image';
      const kindLabel = item.mediaType === 'video' ? 'video' : item.mediaType === 'audio' ? 'audio' : 'image';
      const canSaveAs = state.isLocalMachine || typeof window.showSaveFilePicker === 'function';
      const alreadyInThread =
        state.threadView.open && state.threadView.conversationId === item.rootConversationId;

      const entries = [];
      if (isImage) {
        entries.push({
          id: 'copy-image',
          icon: ICONS.copy,
          label: 'Copy image',
          hint: inViewer ? '⌘C' : '',
          run: () => copyImageSmart(item),
        });
      }
      entries.push({
        id: 'save-quick',
        icon: ICONS.download,
        label: state.isLocalMachine ? 'Save to Downloads' : `Save ${kindLabel}`,
        run: () => saveMediaToDownloadsSmart(item),
      });
      if (canSaveAs) {
        entries.push({
          id: 'save-as',
          icon: ICONS.saveAs,
          label: `Save ${kindLabel} as…`,
          hint: inViewer ? '⌘S' : '',
          run: () => saveMediaAsSmart(item),
        });
      }

      entries.push({ separator: true });
      entries.push({
        id: 'copy-path',
        icon: ICONS.link,
        label: 'Copy file path',
        run: () => copyTextSmart(item.absPath, 'Copied path'),
      });
      entries.push({
        id: 'copy-ref',
        icon: ICONS.shareLink,
        label: 'Copy Antigravity ref',
        run: () => copyTextSmart(`[${item.filename}](file://${item.absPath})`, 'Copied reference'),
      });
      if (state.isLocalMachine) {
        entries.push({
          id: 'reveal',
          icon: ICONS.folder,
          label: 'Reveal in Finder',
          run: () => revealItemInFinder(item),
        });
      }
      if (hostBridge?.canOpenFileInAuxPane) {
        entries.push({
          id: 'aux-pane',
          icon: ICONS.expand,
          label: 'Open in side pane',
          run: () => hostBridge.openFileInAuxPane(item.absPath),
        });
      }

      entries.push({ separator: true });
      entries.push({
        id: 'star',
        icon: item.starred ? ICONS.starFilled : ICONS.star,
        label: item.starred ? 'Remove star' : 'Star',
        run: () => toggleStar(item.id),
      });
      if (!alreadyInThread && item.rootConversationId) {
        entries.push({
          id: 'open-thread',
          icon: ICONS.comment,
          label: 'Open thread',
          run: () => {
            if (inViewer && el.viewer.open) el.viewer.close();
            openThreadView(item.rootConversationId, { attachedMedia: item });
          },
        });
      }
      return entries;
    }

    function openAt(item, clientX, clientY, targetEl) {
      if (!item) return;
      hide();
      currentItem = item;
      previousFocus = document.activeElement;
      activeHandlers = new Map();

      const entries = buildMenuItems(item);
      listEl.innerHTML = '';
      for (const entry of entries) {
        if (entry.separator) {
          listEl.appendChild(document.createElement('hr'));
          continue;
        }
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.ctxAction = entry.id;
        if (!supportsNativeFocusgroup) btn.setAttribute('role', 'menuitem');
        btn.innerHTML = `<span class="zg-ctx-ico" aria-hidden="true">${entry.icon}</span><span class="zg-ctx-label">${escapeHtml(entry.label)}</span>${entry.hint ? `<span class="hint" aria-hidden="true">${escapeHtml(entry.hint)}</span>` : ''}`;
        activeHandlers.set(entry.id, entry.run);
        listEl.appendChild(btn);
      }

      let x = clientX;
      let y = clientY;
      openedByKeyboard = x === 0 && y === 0;
      // Keyboard-invoked context menu (Shift+F10) sends (0, 0) -> anchor to element center
      if (openedByKeyboard && targetEl) {
        const r = targetEl.getBoundingClientRect();
        x = Math.round(r.left + r.width / 2);
        y = Math.round(r.top + r.height / 2);
      }

      if (supportsPopover && supportsAnchorPos) {
        delete popoverEl.dataset.manualPos;
        popoverEl.style.removeProperty('left');
        popoverEl.style.removeProperty('top');
        anchorEl.style.left = `${x}px`;
        anchorEl.style.top = `${y}px`;
        popoverEl.showPopover({ source: anchorEl });
      } else if (supportsPopover) {
        popoverEl.showPopover();
        clampManualPosition(x, y);
      } else {
        popoverEl.classList.add('zg-ctx-open');
        clampManualPosition(x, y);
        manualCloseListener = (ev) => {
          if (!popoverEl.contains(ev.target)) hide();
        };
        document.addEventListener('pointerdown', manualCloseListener, true);
      }
    }

    listEl.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-ctx-action]');
      if (!btn) return;
      const fn = activeHandlers.get(btn.dataset.ctxAction);
      hide();
      if (typeof fn === 'function') fn();
    });

    listEl.addEventListener('pointermove', (e) => {
      const btn = e.target.closest('button[data-ctx-action]');
      if (btn && document.activeElement !== btn) {
        btn.focus({ preventScroll: true });
      }
    });

    popoverEl.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Tab') {
          hide();
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          hide();
          previousFocus?.focus?.({ preventScroll: true });
          return;
        }
        if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
          const items = [...listEl.querySelectorAll('button:not(:disabled)')];
          if (!items.length) return;
          const cur = items.indexOf(document.activeElement);
          if (supportsNativeFocusgroup && cur >= 0 && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            return;
          }
          let next = 0;
          if (e.key === 'Home') next = 0;
          else if (e.key === 'End') next = items.length - 1;
          else if (cur < 0) next = e.key === 'ArrowUp' ? items.length - 1 : 0;
          else next = (cur + (e.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length;
          e.preventDefault();
          e.stopImmediatePropagation();
          items[next].focus({ preventScroll: true });
        }
      },
      true,
    );

    popoverEl.addEventListener('toggle', (e) => {
      if (e.newState === 'open') {
        if (openedByKeyboard) {
          const first = listEl.querySelector('button:not(:disabled)');
          first?.focus({ preventScroll: true });
        } else {
          popoverEl.focus({ preventScroll: true });
        }
      } else {
        currentItem = null;
      }
    });

    return { openAt, hide, isOpen };
  }

  const mainCtxMenu = createMediaContextMenu({
    anchorEl: el.ctxAnchorMain,
    popoverEl: el.ctxMenuMain,
    inViewer: false,
  });
  const viewerCtxMenu = createMediaContextMenu({
    anchorEl: el.ctxAnchorViewer,
    popoverEl: el.ctxMenuViewer,
    inViewer: true,
  });

  function resolveContextMediaItem(target) {
    const itemHolder = target.closest?.('[data-item-id]');
    if (itemHolder?.dataset.itemId) {
      return {
        item: findMediaItemById(itemHolder.dataset.itemId)?.item || null,
        targetEl: itemHolder,
      };
    }
    const tile = target.closest?.('.zg-tile[data-item-ids]');
    if (tile?.dataset.itemIds) {
      const firstId = tile.dataset.itemIds.split(',')[0];
      return { item: findMediaItemById(firstId)?.item || null, targetEl: tile };
    }
    return { item: null, targetEl: null };
  }

  // Track right-button / Ctrl-click press so macOS contextmenu (which fires on mousedown)
  // opens the popover right after pointerup finishes — avoiding Chromium's popover="auto"
  // light-dismiss closing the menu when the right mouse button is released.
  let rightPointerDown = false;
  let pendingCtxOpen = null;

  function scheduleContextMenuOpen(menu, item, clientX, clientY, targetEl) {
    if (rightPointerDown) {
      pendingCtxOpen = { menu, item, clientX, clientY, targetEl };
    } else {
      menu.openAt(item, clientX, clientY, targetEl);
    }
  }

  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button === 2 || (e.button === 0 && e.ctrlKey)) {
        rightPointerDown = true;
        pendingCtxOpen = null;
      }
    },
    true,
  );

  const finishRightPointer = (e) => {
    if (!rightPointerDown) return;
    rightPointerDown = false;
    const pending = pendingCtxOpen;
    pendingCtxOpen = null;
    if (pending) {
      const x = e && Number.isFinite(e.clientX) && (e.clientX || e.clientY) ? e.clientX : pending.clientX;
      const y = e && Number.isFinite(e.clientY) && (e.clientX || e.clientY) ? e.clientY : pending.clientY;
      // Defer past Chromium's pointerup default-action light-dismiss pass
      setTimeout(() => {
        pending.menu.openAt(pending.item, x, y, pending.targetEl);
      }, 0);
    }
  };
  document.addEventListener('pointerup', finishRightPointer, true);
  document.addEventListener('pointercancel', () => {
    rightPointerDown = false;
    pendingCtxOpen = null;
  }, true);

  function onSurfaceContextMenu(e) {
    // Allow Shift+Right-Click to access native browser menu when desired
    if (e.shiftKey) return;
    const { item, targetEl } = resolveContextMediaItem(e.target);
    if (!item) return;
    e.preventDefault();
    scheduleContextMenuOpen(mainCtxMenu, item, e.clientX, e.clientY, targetEl);
  }

  el.content.addEventListener('contextmenu', onSurfaceContextMenu);
  el.tvStream.addEventListener('contextmenu', onSurfaceContextMenu);

  el.viewer.addEventListener('contextmenu', (e) => {
    if (e.shiftKey) return;
    const filmThumb = e.target.closest?.('.zg-film-thumb[data-film-idx]');
    if (filmThumb) {
      const idx = Number(filmThumb.dataset.filmIdx);
      const item = state.viewer.items[idx];
      if (item) {
        e.preventDefault();
        scheduleContextMenuOpen(viewerCtxMenu, item, e.clientX, e.clientY, filmThumb);
      }
      return;
    }
    if (e.target.closest?.('#zg-viewer-canvas')) {
      const item = state.viewer.items[state.viewer.index];
      if (item) {
        e.preventDefault();
        scheduleContextMenuOpen(viewerCtxMenu, item, e.clientX, e.clientY, e.target);
      }
    }
  });

  // Close open context menu if user scrolls the feed
  window.addEventListener(
    'scroll',
    () => {
      if (mainCtxMenu.isOpen()) mainCtxMenu.hide();
    },
    { passive: true },
  );

  // Boot
  if (options.initialFilter) {
    if (options.initialFilter.project) state.project = options.initialFilter.project;
    if (options.initialFilter.type && options.initialFilter.type !== 'all') {
      state.type = options.initialFilter.type;
    }
  }
  renderTabs();
  renderProjectTrigger();
  apiJson('/api/health')
    .then((h) => {
      state.agentApiAvailable = Boolean(h?.agentApi?.available);
      if (typeof h?.isLocalMachine === 'boolean') {
        state.isLocalMachine = h.isLocalMachine;
      }
    })
    .catch(() => {});
  loadStats();
  loadFeed({ reset: true });
  connectEvents();

  return {
    applyFilter({ project, type } = {}) {
      if (project) state.project = project;
      if (type) {
        state.starredOnly = false;
        state.type = type;
      }
      renderTabs();
      renderProjectTrigger();
      loadFeed({ reset: true });
    },
    setHostTheme(t) {
      theme.setHostTheme(t);
    },
  };
}
