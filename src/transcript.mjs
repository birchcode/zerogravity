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

function loadCachedTurns(rootConversationId) {
  if (!rootConversationId) return [];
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
    return [];
  }

  const cached = NOTE_CACHE.get(rootConversationId);
  if (cached && cached.mtimeMs === stat.mtimeMs) {
    return cached.turns;
  }

  const turns = [];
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
        const calls = Array.isArray(step.tool_calls) ? step.tool_calls : [];
        const askedQuestion = calls.some((tc) => {
          const name = String(tc?.name || tc?.function?.name || '').toLowerCase();
          if (name.includes('ask_question') || name.includes('ask_custom_permission')) return true;
          if (name.includes('write_file') || name.includes('edit_file')) {
            const argsStr = typeof tc?.arguments === 'string' ? tc.arguments : JSON.stringify(tc?.arguments || '');
            if (argsStr.includes('"RequestFeedback":true') || argsStr.includes('"RequestFeedback": true')) {
              return true;
            }
          }
          return false;
        });
        if (text || askedQuestion) {
          turns.push({ role: 'assistant', ts, raw: text, askedQuestion, toolCount: calls.length });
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
  NOTE_CACHE.set(rootConversationId, { mtimeMs: stat.mtimeMs, turns });
  return turns;
}

/**
 * Extracts a concise, human-readable context note for a feed post from its
 * conversation transcript:
 *   1. Exact bullet/line in an assistant reply mentioning any item's filename
 *   2. Nearest assistant reply right after/around the media timestamp
 *   3. Nearest preceding user prompt (or threadPreview) if agent hasn't replied yet
 */
export function extractPostNote(rootConversationId, items, threadTitle = '', threadPreview = '') {
  const turns = loadCachedTurns(rootConversationId);
  const head = items?.[0];
  const refMs = head?.mtimeMs || 0;
  const filenames = (items || [])
    .map((i) => String(i.filename || '').toLowerCase())
    .filter((f) => f.length >= 4);

  const normalizeCompare = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const titleNorm = normalizeCompare(threadTitle);
  const accept = (candidate) => {
    const s = String(candidate || '').trim();
    if (s.length < 12) return '';
    const norm = normalizeCompare(s);
    if (!norm || norm === titleNorm) return '';
    return s;
  };

  if (turns.length > 0) {
    // 1. Look for a specific line in an assistant turn that mentions one of the media filenames
    if (filenames.length > 0) {
      for (let i = turns.length - 1; i >= 0; i -= 1) {
        const turn = turns[i];
        if (turn.role !== 'assistant') continue;
        const lower = turn.raw.toLowerCase();
        const hitName = filenames.find((fn) => lower.includes(fn));
        if (!hitName) continue;
        const matchingLine = turn.raw
          .split('\n')
          .map((l) => l.trim())
          .find((l) => l.toLowerCase().includes(hitName));
        if (matchingLine) {
          const clean = accept(summarizeNote(matchingLine, 210));
          if (clean) return clean;
        }
        const cleanTurn = accept(summarizeNote(turn.raw, 210));
        if (cleanTurn) return cleanTurn;
      }
    }

    // 2. Nearest assistant reply right after (within 4 min) or just before (within 30s) the media
    if (refMs > 0) {
      let bestAssistant = null;
      let bestDelta = Infinity;
      for (const turn of turns) {
        if (turn.role !== 'assistant' || !turn.ts) continue;
        const delta = turn.ts - refMs;
        if (delta >= -30000 && delta <= 240000) {
          const score = delta >= 0 ? delta : Math.abs(delta) * 2;
          if (score < bestDelta) {
            bestDelta = score;
            bestAssistant = turn;
          }
        }
      }
      if (bestAssistant) {
        const clean = accept(summarizeNote(bestAssistant.raw, 210));
        if (clean) return clean;
      }

      // 3. Nearest preceding user prompt (within 15 min) while agent is still running
      let bestUser = null;
      for (let i = turns.length - 1; i >= 0; i -= 1) {
        const turn = turns[i];
        if (turn.role === 'user' && turn.ts && turn.ts <= refMs + 15000 && refMs - turn.ts <= 900000) {
          bestUser = turn;
          break;
        }
      }
      if (bestUser) {
        const clean = accept(summarizeNote(bestUser.raw, 190));
        if (clean) return clean;
      }
    }

    // Fallback: latest assistant turn in the thread
    for (let i = turns.length - 1; i >= 0; i -= 1) {
      if (turns[i].role === 'assistant') {
        const clean = accept(summarizeNote(turns[i].raw, 210));
        if (clean) return clean;
      }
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
