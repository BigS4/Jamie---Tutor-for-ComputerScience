/**
 * chatApi.ts — Client for streaming and non-streaming chat requests.
 *
 * Handles POST /api/chat with full SSE streaming support.
 * Includes fallback to non-streaming when backend doesn't support it.
 */

import { ChatMessage, ChatRequest, JamieContext } from '../types/chat';

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

/**
 * Send a chat message and stream Jamie's response via Server-Sent Events.
 *
 * @param messages - Full conversation history (user + jamie messages)
 * @param context - Current Jamie context (active DS, trace step, etc.)
 * @param onChunk - Called for each text chunk as it streams in
 * @param onDone - Called when stream is complete with full response text
 * @param onError - Called if the request fails
 * @param signal - AbortSignal for cancellation
 */
export async function streamChatMessage(
  messages: ChatMessage[],
  context: JamieContext,
  onChunk: (chunk: string) => void,
  onDone: (fullText: string) => void,
  onError: (error: Error) => void,
  signal?: AbortSignal
): Promise<void> {
  try {
    const payload: ChatRequest = {
      messages: messages.map(m => ({
        role: m.role,
        content: m.content,
      })),
      context,
    };

    const response = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData?.error?.message ?? `HTTP ${response.status}`
      );
    }

    if (!response.body) {
      throw new Error('No response body');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullText = '';
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          // Process any remaining buffer
          if (buffer.trim()) {
            const lines = buffer.split('\n');
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const text = line.slice(6).trim();
                if (text && text !== '[DONE]') {
                  fullText += text;
                  onChunk(text);
                }
              }
            }
          }
          onDone(fullText);
          break;
        }

        buffer += decoder.decode(value, { stream: true });

        // Process complete lines from buffer
        const lines = buffer.split('\n');
        buffer = lines[lines.length - 1]; // Keep incomplete line in buffer

        for (let i = 0; i < lines.length - 1; i++) {
          const line = lines[i].trim();
          if (line.startsWith('data: ')) {
            const text = line.slice(6).trim();
            if (text && text !== '[DONE]') {
              fullText += text;
              onChunk(text);
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    onError(error);
  }
}

/**
 * Non-streaming fallback: POST /api/chat and get the full response.
 * Used when streaming is unavailable or for simple cases.
 *
 * @param messages - Full conversation history
 * @param context - Current Jamie context
 * @param signal - AbortSignal for cancellation
 */
export async function sendChatMessage(
  messages: ChatMessage[],
  context: JamieContext,
  signal?: AbortSignal
): Promise<string> {
  const payload: ChatRequest = {
    messages: messages.map(m => ({
      role: m.role,
      content: m.content,
    })),
    context,
  };

  const response = await fetch(`${API_BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData?.error?.message ?? `HTTP ${response.status}`
    );
  }

  const data = await response.json();
  return data.reply ?? '';
}
