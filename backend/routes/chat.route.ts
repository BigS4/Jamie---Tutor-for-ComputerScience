/**
 * chat.route.ts — Real-time streaming chat endpoint
 *
 * POST /api/chat
 *   Body: { messages: ChatMessagePayload[], context: JamieContextPayload }
 *   Response: text/event-stream (SSE) with incremental chunks
 *
 * SSE format:
 *   data: { "text": "Hello", "done": false }
 *   data: { "text": " world", "done": false }
 *   data: { "text": "", "done": true, "fullText": "Hello world" }
 *   data: { "error": "message" } — on error
 *
 * Security:
 *   • validate() schema ensures messages and context are well-formed
 *   • aiRateLimiter applied to prevent LLM cost spikes
 *   • AbortSignal registered on client disconnect to cancel streaming
 */

import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { aiRateLimiter } from '../middleware/security.js';
import { validate } from '../middleware/validate.js';
import { streamChat } from '../services/chat.service.js';
import { createLogger } from '../middleware/logger.js';

const router = Router();
const log = createLogger('ChatRoute');

// ── Request schema ────────────────────────────────────────────────────────────

const ChatMessageSchema = z.object({
  role: z.enum(['user', 'jamie']),
  content: z
    .string()
    .min(1, 'message content is required')
    .max(2000, 'message content must be ≤ 2000 characters')
    .transform((s) => s.trim()),
});

const JamieContextSchema = z.object({
  dataStructure: z.enum(['binaryTree', 'stack', 'queue', 'linkedList']),
  codeMode: z.string().max(50).default('csharp'),
  currentStepAction: z.string().max(500).nullable().default(null),
  currentNodeValue: z.string().max(100).nullable().default(null),
  traceStepNumber: z.number().int().min(0).nullable().default(null),
  totalSteps: z.number().int().min(1).nullable().default(null),
  isTracing: z.boolean().default(false),
});

const ChatRequestSchema = z.object({
  messages: z
    .array(ChatMessageSchema)
    .min(1, 'messages array must have at least 1 message')
    .max(50, 'messages array must have at most 50 messages'),
  context: JamieContextSchema,
});

type ChatRequestBody = z.infer<typeof ChatRequestSchema>;

// ── SSE response helpers ──────────────────────────────────────────────────────

function sendSSEHeaders(res: Response): void {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering
  res.flushHeaders();
}

function sendSSEData(res: Response, data: Record<string, unknown>): void {
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

function sendSSEError(res: Response, message: string): void {
  sendSSEData(res, { error: message });
  res.end();
}

function sendSSEChunk(res: Response, text: string): void {
  sendSSEData(res, { text, done: false });
}

function sendSSEDone(res: Response, fullText: string): void {
  sendSSEData(res, { text: '', done: true, fullText });
  res.end();
}

// ── POST /api/chat ───────────────────────────────────────────────────────────

async function handleChatRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
  const requestId = (req as Request & { requestId?: string }).requestId ?? '-';

  try {
    const body = req.body as ChatRequestBody;

    log.debug(
      `[${requestId}] Chat request: messages=${body.messages.length} ` +
      `dataStructure=${body.context.dataStructure} isTracing=${body.context.isTracing}`
    );

    // Setup SSE headers before streaming begins
    sendSSEHeaders(res);

    // Create AbortController for cleanup on client disconnect
    const controller = new AbortController();

    // Cancel streaming if client closes the connection
    req.on('close', () => {
      controller.abort();
    });

    // Streaming callbacks
    const chunks: string[] = [];

    const onChunk = (text: string): void => {
      chunks.push(text);
      sendSSEChunk(res, text);
    };

    const onDone = (fullText: string): void => {
      log.info(
        `[${requestId}] Chat served (dataStructure=${body.context.dataStructure}, ` +
        `messageCount=${body.messages.length}, tokens=${fullText.length})`
      );
      sendSSEDone(res, fullText);
    };

    // Start streaming
    await streamChat({
      messages: body.messages,
      context: body.context,
      onChunk,
      onDone,
      signal: controller.signal,
      requestId,
    });

  } catch (err) {
    // If headers haven't been sent yet, use global error handler
    if (!res.headersSent) {
      next(err);
      return;
    }

    // Headers already sent — must respond via SSE
    const message = err instanceof Error ? err.message : 'Unknown error';
    log.error(`[${requestId}] Chat stream error: ${message}`);
    sendSSEError(res, 'Chat request failed.');
  }
}

// ── Route registration ────────────────────────────────────────────────────────

router.post('/', aiRateLimiter, validate(ChatRequestSchema), handleChatRequest);

export default router;
