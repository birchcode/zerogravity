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
