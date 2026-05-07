/**
 * hints.route.ts
 *
 *   POST /api/hints          — get a Socratic hint (LLM or scripted)
 *   GET  /api/hints/provider — returns which LLM provider is configured
 *
 * Security layers on POST:
 *  • aiRateLimiter  — strict per-IP cap (LLM calls cost $$$ or CPU)
 *  • validate()     — Zod schema before handler runs
 *  • No raw error detail ever reaches the response (handled by globalErrorHandler)
 */

import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { aiRateLimiter } from '../middleware/security.js';
import { validate } from '../middleware/validate.js';
import { getHint } from '../services/hint.service.js';
import { env } from '../utils/env.js';
import { createLogger } from '../middleware/logger.js';

const router = Router();
const log = createLogger('HintsRoute');

// ── Request schema ────────────────────────────────────────────────────────────
const HintRequestSchema = z.object({
  question: z
    .string()
    .min(1, 'question is required')
    .max(env.MAX_QUESTION_LENGTH, `question must be ≤ ${env.MAX_QUESTION_LENGTH} characters`)
    .transform((s) => s.trim()),

  stepAction: z
    .string()
    .min(1, 'stepAction is required')
    .max(env.MAX_STEP_ACTION_LENGTH, `stepAction must be ≤ ${env.MAX_STEP_ACTION_LENGTH} characters`)
    .transform((s) => s.trim()),

  hintLevel: z
    .number()
    .int('hintLevel must be an integer')
    .min(1, 'hintLevel must be between 1 and 4')
    .max(4, 'hintLevel must be between 1 and 4'),

  codeMode: z.enum(['csharp', 'java', 'pseudocode']).default('csharp'),

  functionCall: z
    .string()
    .max(100, 'functionCall too long')
    .optional()
    .transform((s) => s?.trim()),

  // Client opt-in to AI hints — server also applies its own rate limiting
  useLLM: z.boolean().default(false),
});

type HintRequestBody = z.infer<typeof HintRequestSchema>;

// ── POST /api/hints ───────────────────────────────────────────────────────────
async function handleHintRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
  const requestId = (req as Request & { requestId?: string }).requestId ?? '-';

  try {
    const body = req.body as HintRequestBody;

    log.debug(
      `[${requestId}] Hint request: level=${body.hintLevel} useLLM=${body.useLLM} ` +
      `codeMode=${body.codeMode} provider=${env.LLM_PROVIDER}`
    );

    const result = await getHint({
      requestId,
      question:     body.question,
      stepAction:   body.stepAction,
      hintLevel:    body.hintLevel,
      codeMode:     body.codeMode,
      functionCall: body.functionCall,
      useLLM:       body.useLLM,
    });

    log.info(
      `[${requestId}] Hint served (source=${result.source}, ` +
      `provider=${result.provider ?? 'n/a'}, cached=${result.cached ?? false})`
    );

    res.status(200).json({
      success: true,
      data: {
        hint:      result.hint,
        source:    result.source,
        provider:  result.provider ?? null,  // 'anthropic' | 'ollama' | null (scripted)
        hintLevel: body.hintLevel,
        cached:    result.cached ?? false,
      },
      requestId,
    });

  } catch (err) {
    next(err);
  }
}

// ── GET /api/hints/provider ───────────────────────────────────────────────────
// Lets the frontend display which LLM backend is active (no sensitive data exposed)
function handleProviderInfo(_req: Request, res: Response): void {
  const info =
    env.LLM_PROVIDER === 'anthropic'
      ? { provider: 'anthropic', model: env.ANTHROPIC_MODEL }
      : { provider: 'ollama',    model: env.OLLAMA_MODEL, baseUrl: env.OLLAMA_BASE_URL };

  res.status(200).json({ success: true, data: info });
}

// ── Route registration ────────────────────────────────────────────────────────
router.get('/provider', handleProviderInfo);
router.post('/', aiRateLimiter, validate(HintRequestSchema), handleHintRequest);

export default router;
