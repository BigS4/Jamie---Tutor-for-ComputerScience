/**
 * server.ts — Jamie Tutor API (production-hardened)
 *
 * Middleware order is intentional — do not reorder:
 *  1. requestId      — assign UUID before anything can log
 *  2. accessLog      — log all requests (after requestId is set)
 *  3. helmet         — security headers (before any response is sent)
 *  4. cors           — CORS preflight handled early
 *  5. bodySizeGuard  — reject huge payloads before JSON parsing
 *  6. json parser    — parse validated-size bodies only
 *  7. generalRateLimit — IP-based throttle on all /api routes
 *  8. Routes
 *  9. 404 handler
 * 10. Global error handler (must be last, 4-param)
 */

import express, { Request, Response } from 'express';

import { env } from './utils/env.js';
import { requestIdMiddleware, accessLogMiddleware, createLogger } from './middleware/logger.js';
import {
  helmetMiddleware,
  corsMiddleware,
  bodySizeGuard,
  generalRateLimiter,
} from './middleware/security.js';
import { globalErrorHandler } from './utils/errors.js';
import { probeLLMHealth } from './services/llm.service.js';

import hintsRouter     from './routes/hints.route.js';
import questionsRouter from './routes/questions.route.js';
import chatRouter      from './routes/chat.route.js';

const log = createLogger('Server');
const app = express();

// ── 1–2: Request identity + access logging ────────────────────────────────────
app.use(requestIdMiddleware);
app.use(accessLogMiddleware);

// ── 3–4: Security headers + CORS ─────────────────────────────────────────────
app.use(helmetMiddleware);
app.use(corsMiddleware);

// ── 5–6: Body size guard then JSON parser ────────────────────────────────────
app.use(bodySizeGuard);
app.use(express.json({ limit: env.MAX_BODY_SIZE }));

app.disable('x-powered-by');

// ── 7: General rate limiter on all /api routes ───────────────────────────────
app.use('/api', generalRateLimiter);

// ── 8: Application routes ────────────────────────────────────────────────────
app.use('/api/hints',     hintsRouter);
app.use('/api/questions', questionsRouter);
app.use('/api/chat',      chatRouter);

// ── Health check ─────────────────────────────────────────────────────────────
// Includes a lightweight probe of the configured LLM backend.
// A 2-second sub-timeout keeps the health response fast.
app.get('/api/health', async (req: Request, res: Response) => {
  const requestId = (req as Request & { requestId?: string }).requestId ?? '-';

  const llmProbe = await probeLLMHealth();

  const modelName = env.LLM_PROVIDER === 'ollama' ? env.OLLAMA_MODEL : env.ANTHROPIC_MODEL;

  res.status(200).json({
    status:    'ok',
    service:   'jamie-tutor-api',
    env:       env.NODE_ENV,
    timestamp: new Date().toISOString(),
    requestId,
    llm: {
      provider: env.LLM_PROVIDER,
      model:    modelName,
      online:   llmProbe.online,
      detail:   llmProbe.detail,
    },
  });
});

// ── 9: 404 catch-all ──────────────────────────────────────────────────────────
app.use((req: Request, res: Response) => {
  const requestId = (req as Request & { requestId?: string }).requestId ?? '-';
  res.status(404).json({
    success:   false,
    error:     { code: 4004, message: `Route not found: ${req.method} ${req.path}` },
    requestId,
  });
});

// ── 10: Global error handler (must be last 4-param middleware) ────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
app.use(globalErrorHandler as any);

// ── Server startup ────────────────────────────────────────────────────────────
if (process.env.VITEST !== 'true') {
  const modelName = env.LLM_PROVIDER === 'ollama' ? env.OLLAMA_MODEL : env.ANTHROPIC_MODEL;

  const server = app.listen(env.PORT, () => {
    log.info(`Jamie Tutor API started`, {
      port:     env.PORT,
      env:      env.NODE_ENV,
      origins:  env.ALLOWED_ORIGINS,
      provider: env.LLM_PROVIDER,
      model:    modelName,
    });
  });

  function shutdown(signal: string) {
    log.info(`Received ${signal}. Shutting down gracefully…`);
    server.close(() => {
      log.info('HTTP server closed.');
      process.exit(0);
    });
    setTimeout(() => {
      log.error('Graceful shutdown timeout — forcing exit.');
      process.exit(1);
    }, 10_000);
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT',  () => shutdown('SIGINT'));

  process.on('unhandledRejection', (reason) => {
    log.error('Unhandled promise rejection', {
      reason: reason instanceof Error ? reason.message : String(reason),
      stack:  env.NODE_ENV === 'development' && reason instanceof Error ? reason.stack : undefined,
    });
    if (env.NODE_ENV === 'development') process.exit(1);
  });

  process.on('uncaughtException', (err) => {
    log.error('Uncaught exception — forcing exit', { error: err.message });
    process.exit(1);
  });
}

export default app;
