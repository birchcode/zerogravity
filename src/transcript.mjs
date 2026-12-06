import fs from 'node:fs';
import path from 'node:path';
import { BRAIN_DIR } from './config.mjs';

function cleanUserContent(raw) {
  if (!raw) return '';
  let text = String(raw);
  const reqMatch = /<USER_REQUEST>\s*([\s\S]*?)\s*<\/USER_REQUEST>/i.exec(text);
  if (reqMatch) {
    text = reqMatch[1];
  } else {
    // Strip metadata/system blocks if present without USER_REQUEST wrapper
    text = text
      .replace(/<ADDITIONAL_METADATA>[\s\S]*?<\/ADDITIONAL_METADATA>/gi, '')
      .replace(/<USER_SETTINGS_CHANGE>[\s\S]*?<\/USER_SETTINGS_CHANGE>/gi, '');
  }
  return text.trim();
}

function parseIsoMs(str) {
  if (!str) return 0;
  const ms = Date.parse(str);
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * Reads a conversation's transcript.jsonl and returns clean chronological messages
 * (user prompts + agent replies + compact tool activity counts) merged with any
 * indexed media generated during that conversation.
 */
export function readConversationThread(rootConversationId, indexer) {
  const meta = indexer.metadata.get(rootConversationId);
  const transcriptPath = path.join(
    BRAIN_DIR,
    rootConversationId,
    '.system_generated',
    'logs',
    'transcript.jsonl',
  );

  const messages = [];
  let toolCountSinceLastText = 0;

  if (fs.existsSync(transcriptPath)) {
    try {
      const raw = fs.readFileSync(transcriptPath, 'utf8');
      const lines = raw.split('\n');
      for (const line of lines) {
        if (!line.trim()) continue;
        let step;
        try {
          step = JSON.parse(line);
        } catch {
          continue;
        }

        const ts = parseIsoMs(step.created_at);

        if (step.type === 'USER_INPUT' && step.source !== 'SYSTEM') {
          const text = cleanUserContent(step.content);
          if (!text || text.startsWith('<SYSTEM_MESSAGE>')) continue;
          toolCountSinceLastText = 0;
          messages.push({
            id: `step-${step.step_index}`,
            stepIndex: step.step_index,
            role: 'user',
            text,
            createdAt: ts,
            media: [],
          });
        } else if (step.type === 'PLANNER_RESPONSE') {
          const calls = Array.isArray(step.tool_calls) ? step.tool_calls.length : 0;
          const text = typeof step.content === 'string' ? step.content.trim() : '';

          if (text) {
            messages.push({
              id: `step-${step.step_index}`,
              stepIndex: step.step_index,
              role: 'assistant',
              text,
              model: step.model || '',
              toolSteps: toolCountSinceLastText + calls,
              createdAt: ts,
              media: [],
            });
            toolCountSinceLastText = 0;
          } else if (calls > 0) {
            toolCountSinceLastText += calls;
          }
        }
      }
    } catch {
      // Return empty messages gracefully if transcript is unreadable
    }
  }

  // Fetch all indexed media (deduplicated) for this conversation & its subagents
  const mediaRes = indexer.queryFeed({
    conversationId: rootConversationId,
    buckets: ['creations', 'steps', 'browser'],
    grouped: false,
    limit: 100,
  });
  const allMedia = (mediaRes.posts || [])
    .flatMap((p) => p.items)
    .sort((a, b) => a.mtimeMs - b.mtimeMs);

  // Attach media items to the nearest preceding assistant/user turn, or append as trailing output turn
  if (messages.length > 0 && allMedia.length > 0) {
    const trailingMedia = [];
    for (const item of allMedia) {
      // Find the last message created at or before item.mtimeMs (+60s tolerance for same turn)
      let target = null;
      for (let i = messages.length - 1; i >= 0; i -= 1) {
        if (messages[i].createdAt && messages[i].createdAt <= item.mtimeMs + 60000) {
          target = messages[i];
          break;
        }
      }
      if (!target) {
        trailingMedia.push(item);
      } else if (target.role === 'user') {
        // Media created after a user turn while agent is working -> attach to next assistant turn if any
        const idx = messages.indexOf(target);
        const nextAssistant = messages.slice(idx + 1).find((m) => m.role === 'assistant');
        if (nextAssistant && nextAssistant.createdAt >= item.mtimeMs - 15000) {
          nextAssistant.media.push(item);
        } else {
          trailingMedia.push(item);
        }
      } else {
        target.media.push(item);
      }
    }
    if (trailingMedia.length > 0) {
      messages.push({
        id: `media-latest-${trailingMedia[trailingMedia.length - 1].id}`,
        role: 'assistant',
        text: '',
        toolSteps: toolCountSinceLastText,
        createdAt: trailingMedia[trailingMedia.length - 1].mtimeMs,
        media: trailingMedia,
      });
    }
  } else if (allMedia.length > 0) {
    messages.push({
      id: `media-only-${rootConversationId}`,
      role: 'assistant',
      text: '',
      toolSteps: 0,
      createdAt: allMedia[allMedia.length - 1].mtimeMs,
      media: allMedia,
    });
  }

  // Also include recent trailing activity indicator if tools ran after the last reply
  const hasPendingActivity = toolCountSinceLastText > 0 && meta.isLive;
  const icon = indexer.metadata.getProjectIcon(meta.projectName);

  return {
    conversationId: rootConversationId,
    projectName: meta.projectName,
    hasIcon: Boolean(icon),
    iconVersion: icon?.mtimeMs || 0,
    threadTitle: meta.threadTitle,
    isLive: meta.isLive,
    pendingToolSteps: hasPendingActivity ? toolCountSinceLastText : 0,
    hasTranscript: fs.existsSync(transcriptPath),
    messages: messages.slice(-80), // Cap to most recent 80 turns for instant rendering
    totalMessages: messages.length,
    totalMedia: allMedia.length,
  };
}

// =========================================================
// FAST MTIME-CACHED POST NOTE EXTRACTION FOR FEED CARDS
// =========================================================
const NOTE_CACHE = new Map(); // rootConversationId -> { mtimeMs, turns: [{ role, ts, raw }] }
const NOTE_CACHE_MAX = 80;

function stripMarkdownToPlain(text) {
  if (!text) return '';
  return String(text)
    // Remove fenced code blocks completely
    .replace(/```[\s\S]*?```/g, ' ')
    // Remove HTML tags / system blocks
    .replace(/<[^>]+>/g, ' ')
    // Convert markdown links [label](url) -> label (drop if label is just a bare filename or URL)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label) => label)
    // Remove bare file:// or http(s):// URLs
    .replace(/\b(?:file|https?):\/\/\S+/gi, '')
    // Strip markdown formatting chars
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*•>]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*([^*\n]+)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function summarizeNote(raw, maxLen = 210) {
  if (!raw) return '';
  // Split into meaningful lines, skipping markdown tables, dividers, and tiny headings
  const lines = String(raw)
    .replace(/```[\s\S]*?```/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('|') && !/^[-*_]{3,}$/.test(l) && !/^#{1,6}\s+/.test(l));

  let picked = '';
  for (const line of lines) {
    const clean = stripMarkdownToPlain(line);
    if (clean.length < 18) continue;
    picked = picked ? `${picked} ${clean}` : clean;
    if (picked.length >= maxLen) break;
  }
  if (!picked) picked = stripMarkdownToPlain(raw);
  if (picked.length > maxLen) {
    picked = `${picked.slice(0, maxLen - 1).replace(/\s+\S*$/, '').trim()}…`;
  }
  return picked;
}

function loadCachedTranscript(rootConversationId) {
  if (!rootConversationId) return { turns: [], steps: [] };
  const transcriptPath = path.join(
    BRAIN_DIR,
    rootConversationId,
    '.system_generated',
    'logs',
    'transcript.jsonl',
  );

  let stat;
  try {
    stat = fs.statSync(transcriptPath);
  } catch {
    NOTE_CACHE.delete(rootConversationId);
    return { turns: [], steps: [] };
  }

  const cached = NOTE_CACHE.get(rootConversationId);
  if (cached && cached.mtimeMs === stat.mtimeMs) {
    return cached;
  }

  const turns = [];
  const steps = [];
  try {
    const raw = fs.readFileSync(transcriptPath, 'utf8');
    for (const line of raw.split('\n')) {
      if (!line.trim()) continue;
      let step;
      try {
        step = JSON.parse(line);
      } catch {
        continue;
      }
      const ts = parseIsoMs(step.created_at);
      if (step.type === 'USER_INPUT' && step.source !== 'SYSTEM') {
        const text = cleanUserContent(step.content);
        if (text && !text.startsWith('<SYSTEM_MESSAGE>')) {
          turns.push({ role: 'user', ts, raw: text });
        }
      } else if (step.type === 'PLANNER_RESPONSE') {
        const text = typeof step.content === 'string' ? step.content.trim() : '';
        const thinking = typeof step.thinking === 'string' ? step.thinking.trim().slice(0, 700) : '';
        const calls = Array.isArray(step.tool_calls) ? step.tool_calls : [];
        let askedQuestion = false;
        let focus = '';
        let toolSummary = '';
        let activeStep = '';
        const readNames = [];

        for (const tc of calls) {
          const name = String(tc?.name || tc?.function?.name || '').toLowerCase();
          let args = tc?.arguments || tc?.args || null;
          if (typeof args === 'string') {
            try {
              args = JSON.parse(args);
            } catch {
              args = null;
            }
          }
          if (name.includes('ask_question') || name.includes('ask_custom_permission')) {
            askedQuestion = true;
          }
          if ((name.includes('write_file') || name.includes('edit_file')) && args?.ArtifactMetadata?.RequestFeedback) {
            askedQuestion = true;
          }
          if (name === 'update_focus' && typeof args?.focus === 'string' && args.focus.trim()) {
            focus = args.focus.trim();
          }
          if (name === 'run_command' && typeof args?.toolSummary === 'string' && args.toolSummary.trim()) {
            toolSummary = args.toolSummary.trim();
          }
          if (name === 'update_steps' && Array.isArray(args?.steps)) {
            const cur = args.steps.find((s) => s?.status === 'in_progress' && s?.title);
            if (cur?.title) activeStep = String(cur.title).trim();
          }
          if (name === 'read_file' && typeof args?.Path === 'string' && args.Path) {
            readNames.push(path.basename(args.Path));
          }
        }

        if (text || askedQuestion) {
          turns.push({ role: 'assistant', ts, raw: text, askedQuestion, toolCount: calls.length });
        }
        if (text || thinking || focus || toolSummary || activeStep || readNames.length > 0) {
          steps.push({
            stepIndex: Number(step.step_index) || 0,
            ts,
            content: text,
            thinking,
            focus,
            toolSummary,
            activeStep,
            readNames,
          });
        }
      }
    }
  } catch {
    // ignore unreadable transcript
  }

  if (NOTE_CACHE.size >= NOTE_CACHE_MAX) {
    const firstKey = NOTE_CACHE.keys().next().value;
    if (firstKey) NOTE_CACHE.delete(firstKey);
  }
  const entry = { mtimeMs: stat.mtimeMs, turns, steps };
  NOTE_CACHE.set(rootConversationId, entry);
  return entry;
}

function loadCachedTurns(rootConversationId) {
  return loadCachedTranscript(rootConversationId).turns;
}

function formatReadableFilenames(items) {
  const generic = /^(step_\d+_media_\d+|final_step_\d+|step_\d+|image|screenshot|media_\d+)\./i;
  const names = (items || [])
    .map((i) => String(i.filename || '').trim())
    .filter((fn) => fn && !generic.test(fn))
    .map((fn) =>
      fn
        .replace(/\.[^.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter((s) => s.length >= 4);
  if (names.length === 0) return '';
  const unique = Array.from(new Set(names));
  const head = unique.slice(0, 3).join(' · ');
  return unique.length > 3 ? `${head} (+${unique.length - 3} more)` : head;
}

/**
 * Extracts a concise, per-post context note from its conversation transcript:
 *   1. Exact reaction (`content` or `thinking`) immediately following `step_<N>_media_*`
 *   2. Exact line in assistant `content` or `thinking` mentioning a descriptive filename
 *   3. Nearest `PLANNER_RESPONSE` around the media timestamp (`content` -> `thinking` -> `toolSummary`/`focus`)
 *   4. Readable filenames or non-duplicate fallback (avoids repeating the same prompt across posts)
 */
export function extractPostNote(
  rootConversationId,
  items,
  threadTitle = '',
  threadPreview = '',
  { avoidNotes = null } = {},
) {
  const { turns, steps } = loadCachedTranscript(rootConversationId);
  const head = items?.[0];
  const refMs = head?.mtimeMs || 0;
  const genericRe = /^(step_\d+_media_\d+|final_step_\d+|step_\d+)\./i;
  const descriptiveFilenames = (items || [])
    .map((i) => String(i.filename || '').toLowerCase())
    .filter((f) => f.length >= 4 && !genericRe.test(f));

  const normalizeCompare = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const titleNorm = normalizeCompare(threadTitle);
  const accept = (candidate, { allowDuplicate = false } = {}) => {
    const s = String(candidate || '').trim();
    if (s.length < 10) return '';
    const norm = normalizeCompare(s);
    if (!norm || norm === titleNorm) return '';
    if (!allowDuplicate && avoidNotes && avoidNotes.has(norm)) return '';
    return s;
  };

  // 1. For Step Media (`step_<N>_media_*.jpg`), find the exact step reaction right after N
  const stepNums = (items || [])
    .map((i) => /^step_(\d+)_media_/i.exec(String(i.filename || '')))
    .filter(Boolean)
    .map((m) => Number(m[1]));

  if (stepNums.length > 0 && steps.length > 0) {
    const maxStep = Math.max(...stepNums);
    const minStep = Math.min(...stepNums);
    // Reaction right after the agent inspected these images
    const afterStep = steps.find((s) => s.stepIndex > maxStep && s.stepIndex <= maxStep + 8);
    if (afterStep) {
      const fromContent = accept(summarizeNote(afterStep.content, 210));
      if (fromContent) return fromContent;
      const fromThinking = accept(summarizeNote(afterStep.thinking, 210));
      if (fromThinking) return fromThinking;
      const fromMeta = accept(afterStep.focus || afterStep.toolSummary || afterStep.activeStep);
      if (fromMeta) return fromMeta;
    }
    // If the agent is still thinking on this exact batch, check the step that invoked read_file
    for (let i = steps.length - 1; i >= 0; i -= 1) {
      const s = steps[i];
      if (s.stepIndex < minStep && s.stepIndex >= minStep - 4) {
        if (s.readNames.length > 0) {
          const cleanReads = s.readNames
            .slice(0, 3)
            .map((n) => n.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim())
            .filter(Boolean);
          if (cleanReads.length > 0) {
            const label = accept(`Inspecting ${cleanReads.join(', ')}${s.readNames.length > 3 ? ` (+${s.readNames.length - 3})` : ''}`);
            if (label) return label;
          }
        }
        const fromPreThink = accept(summarizeNote(s.thinking, 210));
        if (fromPreThink) return fromPreThink;
        break;
      }
    }
  }

  // 2. Exact line in assistant `content` or `thinking` mentioning any descriptive filename
  if (descriptiveFilenames.length > 0 && steps.length > 0) {
    for (let i = steps.length - 1; i >= 0; i -= 1) {
      const st = steps[i];
      for (const field of [st.content, st.thinking]) {
        if (!field) continue;
        const lower = field.toLowerCase();
        const hitName = descriptiveFilenames.find((fn) => lower.includes(fn));
        if (!hitName) continue;
        const matchingLine = field
          .split('\n')
          .map((l) => l.trim())
          .find((l) => l.toLowerCase().includes(hitName));
        if (matchingLine) {
          const clean = accept(summarizeNote(matchingLine, 210));
          if (clean) return clean;
        }
        const cleanTurn = accept(summarizeNote(field, 210));
        if (cleanTurn) return cleanTurn;
      }
    }
  }

  // 3. Nearest PLANNER_RESPONSE around refMs: visible content -> live thinking -> toolSummary/focus
  if (refMs > 0 && steps.length > 0) {
    let bestContent = null;
    let bestContentScore = Infinity;
    let bestThinking = null;
    let bestThinkingScore = Infinity;
    let bestMeta = null;
    let bestMetaScore = Infinity;

    for (const st of steps) {
      if (!st.ts) continue;
      const delta = st.ts - refMs;
      if (st.content && delta >= -25000 && delta <= 180000) {
        const score = delta >= 0 ? delta : Math.abs(delta) * 2;
        if (score < bestContentScore) {
          bestContentScore = score;
          bestContent = st;
        }
      }
      if (st.thinking && delta >= -15000 && delta <= 120000) {
        const score = delta >= 0 ? delta : Math.abs(delta) * 2;
        if (score < bestThinkingScore) {
          bestThinkingScore = score;
          bestThinking = st;
        }
      }
      const metaText = st.toolSummary || st.focus || st.activeStep;
      if (metaText && delta >= -45000 && delta <= 60000) {
        const score = Math.abs(delta);
        if (score < bestMetaScore) {
          bestMetaScore = score;
          bestMeta = { text: metaText, st };
        }
      }
    }

    if (bestContent) {
      const clean = accept(summarizeNote(bestContent.content, 210));
      if (clean) return clean;
    }
    if (bestThinking) {
      const clean = accept(summarizeNote(bestThinking.thinking, 210));
      if (clean) return clean;
    }
    if (bestMeta) {
      const countSuffix = items && items.length > 1 ? ` · ${items.length} items` : '';
      const clean = accept(`${bestMeta.text}${countSuffix}`);
      if (clean) return clean;
    }
  }

  // 4. Descriptive filenames summary (avoids repeating the same prompt on every burst)
  const readableNames = accept(formatReadableFilenames(items));
  if (readableNames) return readableNames;

  // 5. Non-duplicate fallback: nearest user prompt or latest assistant turn
  if (refMs > 0 && turns.length > 0) {
    for (let i = turns.length - 1; i >= 0; i -= 1) {
      const turn = turns[i];
      if (turn.role === 'user' && turn.ts && turn.ts <= refMs + 15000 && refMs - turn.ts <= 900000) {
        const clean = accept(summarizeNote(turn.raw, 190));
        if (clean) return clean;
        break;
      }
    }
  }

  for (let i = turns.length - 1; i >= 0; i -= 1) {
    if (turns[i].role === 'assistant') {
      const clean = accept(summarizeNote(turns[i].raw, 210));
      if (clean) return clean;
    }
  }

  return accept(summarizeNote(threadPreview, 190));
}

/**
 * Summarizes the latest turn of a conversation for ZeroGravity's Needs Attention
 * strip and feed status cards.
 */
export function extractThreadAttentionSummary(rootConversationId, threadTitle = '', threadPreview = '') {
  const turns = loadCachedTurns(rootConversationId);
  if (turns.length === 0) {
    const fallback = summarizeNote(threadPreview, 220);
    return {
      lastRole: '',
      lastTurnTs: 0,
      summary: fallback,
      needsInput: false,
      turnCount: 0,
    };
  }

  const last = turns[turns.length - 1];
  let lastAssistant = null;
  for (let i = turns.length - 1; i >= 0; i -= 1) {
    if (turns[i].role === 'assistant' && turns[i].raw) {
      lastAssistant = turns[i];
      break;
    }
  }

  const rawText = lastAssistant?.raw || '';
  const summary = summarizeNote(rawText || threadPreview, 230);

  // Detect whether the agent is waiting for a user decision/answer
  let needsInput = Boolean(last.role === 'assistant' && last.askedQuestion);
  if (!needsInput && last.role === 'assistant' && rawText) {
    const tail = rawText.trim().slice(-240);
    const nonEmptyLines = tail.split('\n').map((l) => l.trim()).filter(Boolean);
    const finalLine = nonEmptyLines[nonEmptyLines.length - 1] || '';
    if (finalLine.endsWith('?')) {
      needsInput = true;
    }
  }

  return {
    lastRole: last.role,
    lastTurnTs: last.ts || 0,
    summary: summary || summarizeNote(threadTitle, 140),
    needsInput,
    turnCount: turns.length,
  };
}
