/**
 * env.ts — Validated environment loader
 *
 * Fails fast at startup if any required variable is missing or malformed.
 * This prevents the server from silently starting in a broken state.
 * Never logs actual secret values — only whether they are present.
 *
 * Provider selection:
 *   LLM_PROVIDER=anthropic  → requires ANTHROPIC_API_KEY
 *   LLM_PROVIDER=ollama     → requires OLLAMA_BASE_URL + OLLAMA_MODEL
 *                             no API key needed (Ollama runs locally)
 */

import { z } from 'zod';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),

    ALLOWED_ORIGINS: z
      .string()
      .default('http://localhost:5173')
      .transform((s) => s.split(',').map((o) => o.trim())),

    // ── LLM provider selection ──────────────────────────────────────────────
    LLM_PROVIDER: z.enum(['anthropic', 'ollama']).default('ollama'),

    // ── Anthropic (only required when LLM_PROVIDER=anthropic) ──────────────
    // NOTE: no .min(10) here — length is enforced conditionally in superRefine.
    // An empty string env var ("") must not cause a startup error when using Ollama.
    ANTHROPIC_API_KEY: z.string().optional(),
    ANTHROPIC_MODEL: z.string().default('claude-haiku-4-5-20251001'),
    ANTHROPIC_MAX_TOKENS: z.coerce.number().int().min(64).max(4096).default(512),

    // ── Ollama (only required when LLM_PROVIDER=ollama) ────────────────────
    OLLAMA_BASE_URL: z.string().url().default('http://localhost:11434'),
    OLLAMA_MODEL: z.string().default('llama3.2'),
    // Ollama doesn't use an API key — but you can set a bearer token for
    // remote Ollama instances protected by a reverse proxy
    OLLAMA_API_KEY: z.string().optional(),
    OLLAMA_MAX_TOKENS: z.coerce.number().int().min(64).max(8192).default(512),

    // ── Rate limiting ───────────────────────────────────────────────────────
    RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).default(60_000),
    RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().min(1).default(30),
    AI_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).default(60_000),
    AI_RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().min(1).default(10),

    // ── Security ────────────────────────────────────────────────────────────
    MAX_BODY_SIZE: z.string().default('8kb'),
    MAX_QUESTION_LENGTH: z.coerce.number().int().min(10).default(2000),
    MAX_STEP_ACTION_LENGTH: z.coerce.number().int().min(10).default(500),
  })
  // Cross-field validation: enforce provider-specific required fields
  .superRefine((data, ctx) => {
    if (data.LLM_PROVIDER === 'anthropic') {
      if (!data.ANTHROPIC_API_KEY || data.ANTHROPIC_API_KEY.length < 10) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['ANTHROPIC_API_KEY'],
          message: 'ANTHROPIC_API_KEY is required when LLM_PROVIDER=anthropic (get yours at https://console.anthropic.com)',
        });
      }
    }
    if (data.LLM_PROVIDER === 'ollama') {
      if (!data.OLLAMA_MODEL || data.OLLAMA_MODEL.trim() === '') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['OLLAMA_MODEL'],
          message: 'OLLAMA_MODEL is required when LLM_PROVIDER=ollama (e.g. llama3.2, mistral)',
        });
      }
    }
  });

function loadEnv() {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const missing = result.error.issues
      .map((i) => `  • ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    console.error('[STARTUP] ❌  Environment validation failed:\n' + missing);
    console.error('[STARTUP]     Copy backend/.env.example → backend/.env and fill in the values.');
    process.exit(1);
  }

  const cfg = result.data;

  // Startup audit log — never log the actual key values
  if (cfg.LLM_PROVIDER === 'anthropic') {
    const masked = cfg.ANTHROPIC_API_KEY
      ? cfg.ANTHROPIC_API_KEY.slice(0, 14) + '…[REDACTED]'
      : '(not set)';
    console.info(`[STARTUP] ✅  LLM provider: Anthropic (${cfg.ANTHROPIC_MODEL}) — key: ${masked}`);
  } else {
    console.info(
      `[STARTUP] ✅  LLM provider: Ollama — model: ${cfg.OLLAMA_MODEL} — base: ${cfg.OLLAMA_BASE_URL}`
    );
  }

  if (cfg.NODE_ENV === 'production') {
    if (cfg.ALLOWED_ORIGINS.includes('http://localhost:5173')) {
      console.warn('[STARTUP] ⚠️  localhost is in ALLOWED_ORIGINS — did you forget to set production origins?');
    }
  }

  return cfg;
}

export const env = loadEnv();
export type Env = typeof env;
