/**
 * chat.service.ts — Streaming chat with context-aware Jamie responses
 *
 * Handles multi-turn conversation history + context injection.
 * Supports both Ollama (streaming) and Anthropic (streaming) backends.
 *
 * Flow:
 *  1. Build system prompt using buildJamieSystemPrompt(context)
 *  2. Convert message roles ('jamie' → 'assistant')
 *  3. Call the appropriate provider's streaming API
 *  4. Parse response line-by-line (Ollama) or event-by-event (Anthropic)
 *  5. Call onChunk for each partial text, onDone when complete
 */

import Anthropic from '@anthropic-ai/sdk';
import { env } from '../utils/env.js';
import { createLogger } from '../middleware/logger.js';
import { buildJamieSystemPrompt, JamieContextPayload } from '../utils/contextBuilder.js';

const log = createLogger('ChatService');

// ── Public types ──────────────────────────────────────────────────────────────

export interface ChatMessagePayload {
  role: 'user' | 'jamie';
  content: string;
}

export interface StreamChatOptions {
  messages: ChatMessagePayload[];
  context: JamieContextPayload;
  onChunk: (chunk: string) => void;
  onDone: (fullText: string) => void;
  signal?: AbortSignal;
  requestId?: string;
}

// ── Sanitisation (reuse from llm.service.ts) ──────────────────────────────────

function sanitiseOutput(raw: string): string {
  return raw
    .replace(/<\|[a-zA-Z0-9_]+\|>/g, '')          // <|eot_id|>, <|im_end|>, etc.
    .replace(/\[\/?(INST|SYS)\]/g, '')             // [/INST], [INST], [SYS]
    .replace(/<\/s>/gi, '')                        // </s> EOS token
    .replace(/<[^>]{0,50}>/g, '')                  // remaining XML/HTML tags
    .replace(/^(Hint|Tutor|Jamie|Assistant|AI|Response)\s*[:：]\s*/i, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')             // **bold** → bold
    .replace(/\*([^*]+)\*/g, '$1')                 // *italic* → italic
    .replace(/`([^`]+)`/g, '$1')                   // `code` → code
    .replace(/\s{3,}/g, '\n\n')
    .trim()
    .slice(0, 2000);
}

// ── Message conversion helpers ────────────────────────────────────────────────

function convertMessages(messages: ChatMessagePayload[]): Array<{ role: 'user' | 'assistant'; content: string }> {
  return messages.map((msg) => ({
    role: msg.role === 'jamie' ? 'assistant' : 'user',
    content: msg.content,
  }));
}

// ── Ollama streaming implementation ───────────────────────────────────────────
//
// Uses Ollama's /api/chat endpoint with stream:true.
// Response is NDJSON: each line is a JSON object with { message, done }.

interface OllamaMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface OllamaStreamLine {
  model?:             string;
  message?:           { role: string; content: string };
  done:               boolean;
  eval_count?:        number;
  prompt_eval_count?: number;
}

const OLLAMA_STOP_SEQUENCES = [
  '<|eot_id|>',
  '<|end_of_text|>',
  '<|im_end|>',
  '</s>',
  '[/INST]',
  '\n\nHuman:',
  '\n\nUser:',
  '\n\nStudent:',
];

async function streamOllama(options: StreamChatOptions): Promise<void> {
  const { messages, context, onChunk, onDone, signal, requestId } = options;

  const systemPrompt = buildJamieSystemPrompt(context);
  const ollamaMessages: OllamaMessage[] = convertMessages(messages);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (env.OLLAMA_API_KEY) {
    headers['Authorization'] = `Bearer ${env.OLLAMA_API_KEY}`;
  }

  const url = `${env.OLLAMA_BASE_URL}/api/chat`;
  const OLLAMA_TIMEOUT_MS = 120_000;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model:      env.OLLAMA_MODEL,
        messages:   ollamaMessages,
        system:     systemPrompt,
        stream:     true,
        keep_alive: '10m',
        options: {
          num_predict: 1024,  // chat is more generous than hints
          temperature: 0.5,   // slightly higher for more conversational tone
          top_p:       0.9,
          top_k:       40,
          num_ctx:     4096,  // allow more context for multi-turn
          stop:        OLLAMA_STOP_SEQUENCES,
        },
      }),
      signal: signal || AbortSignal.timeout(OLLAMA_TIMEOUT_MS),
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    if (requestId) log.error(`[${requestId}] Ollama request failed: ${detail}`);
    throw new Error(`Ollama unreachable at ${env.OLLAMA_BASE_URL}: ${detail}`);
  }

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    if (requestId) log.error(`[${requestId}] Ollama HTTP ${response.status}: ${body.slice(0, 100)}`);
    throw new Error(`Ollama returned HTTP ${response.status}`);
  }

  if (!response.body) {
    throw new Error('Ollama response has no body');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      // Process complete lines (NDJSON)
      const lines = buffer.split('\n');
      buffer = lines.pop() || ''; // Keep incomplete line in buffer

      for (const line of lines) {
        if (!line.trim()) continue;

        let parsed: OllamaStreamLine;
        try {
          parsed = JSON.parse(line);
        } catch {
          continue;
        }

        const chunk = parsed.message?.content ?? '';
        if (chunk) {
          fullText += chunk;
          onChunk(chunk);
        }

        if (parsed.done) {
          const sanitized = sanitiseOutput(fullText);
          onDone(sanitized);
          return;
        }
      }
    }

    // Handle any remaining buffer
    if (buffer.trim()) {
      const parsed: OllamaStreamLine = JSON.parse(buffer);
      const chunk = parsed.message?.content ?? '';
      if (chunk) {
        fullText += chunk;
        onChunk(chunk);
      }
    }

    const sanitized = sanitiseOutput(fullText);
    onDone(sanitized);
  } catch (err) {
    if (signal?.aborted) {
      if (requestId) log.debug(`[${requestId}] Chat stream aborted by client`);
      return;
    }
    throw err;
  }
}

// ── Anthropic streaming implementation ────────────────────────────────────────

const anthropicClient = new Anthropic({
  apiKey:     env.ANTHROPIC_API_KEY ?? 'not-configured',
  timeout:    30_000,
  maxRetries: 1,
});

async function streamAnthropic(options: StreamChatOptions): Promise<void> {
  const { messages, context, onChunk, onDone, signal, requestId } = options;

  const systemPrompt = buildJamieSystemPrompt(context);
  const convertedMessages = convertMessages(messages);

  let fullText = '';

  try {
    const stream = await anthropicClient.messages.stream({
      model:      env.ANTHROPIC_MODEL,
      max_tokens: 1024,
      system:     systemPrompt,
      messages:   convertedMessages,
    });

    // Handle stream events
    stream.on('text', (text: string) => {
      fullText += text;
      onChunk(text);
    });

    // Wait for the stream to complete
    await stream.finalMessage();

    const sanitized = sanitiseOutput(fullText);
    onDone(sanitized);
  } catch (err) {
    if (signal?.aborted) {
      if (requestId) log.debug(`[${requestId}] Chat stream aborted by client`);
      return;
    }

    const detail = err instanceof Error ? err.message : String(err);
    if (requestId) log.error(`[${requestId}] Anthropic streaming failed: ${detail}`);
    throw new Error(`Anthropic streaming error: ${detail}`);
  }
}

// ── Main streaming function ───────────────────────────────────────────────────

export async function streamChat(options: StreamChatOptions): Promise<void> {
  const { context, requestId } = options;

  if (env.LLM_PROVIDER === 'ollama') {
    if (requestId) log.debug(`[${requestId}] Starting Ollama chat stream (${context.dataStructure})`);
    await streamOllama(options);
  } else {
    if (requestId) log.debug(`[${requestId}] Starting Anthropic chat stream (${context.dataStructure})`);
    await streamAnthropic(options);
  }
}

// ── Non-streaming fallback ────────────────────────────────────────────────────

export async function chatSync(
  messages: ChatMessagePayload[],
  context: JamieContextPayload,
  requestId?: string
): Promise<string> {
  const systemPrompt = buildJamieSystemPrompt(context);
  const convertedMessages = convertMessages(messages);

  if (env.LLM_PROVIDER === 'ollama') {
    if (requestId) log.debug(`[${requestId}] Starting Ollama chat (sync, ${context.dataStructure})`);

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (env.OLLAMA_API_KEY) {
      headers['Authorization'] = `Bearer ${env.OLLAMA_API_KEY}`;
    }

    const url = `${env.OLLAMA_BASE_URL}/api/chat`;
    const OLLAMA_TIMEOUT_MS = 120_000;

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model:      env.OLLAMA_MODEL,
        messages:   convertedMessages,
        system:     systemPrompt,
        stream:     false,
        keep_alive: '10m',
        options: {
          num_predict: 1024,
          temperature: 0.5,
          top_p:       0.9,
          top_k:       40,
          num_ctx:     4096,
          stop:        OLLAMA_STOP_SEQUENCES,
        },
      }),
      signal: AbortSignal.timeout(OLLAMA_TIMEOUT_MS),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(`Ollama HTTP ${response.status}: ${body.slice(0, 100)}`);
    }

    const data = (await response.json()) as { message?: { content: string } };
    const text = data.message?.content ?? '';
    return sanitiseOutput(text);
  } else {
    if (requestId) log.debug(`[${requestId}] Starting Anthropic chat (sync, ${context.dataStructure})`);

    const response = await anthropicClient.messages.create({
      model:      env.ANTHROPIC_MODEL,
      max_tokens: 1024,
      system:     systemPrompt,
      messages:   convertedMessages,
    });

    const block = response.content[0];
    const text = block?.type === 'text' ? block.text : '';
    return sanitiseOutput(text);
  }
}
