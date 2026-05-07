/**
 * errors.ts — Structured error types + safe serialisation
 *
 * Rules:
 *  1. NEVER send raw Error.stack or internal paths to the client.
 *  2. Operator-facing detail lives in `internalMessage` (logged, never sent).
 *  3. Client gets a safe `message` and a stable numeric `code`.
 */

import { Request, Response } from 'express';
import { createLogger } from '../middleware/logger.js';

const log = createLogger('ErrorHandler');

// ── Error codes (stable — safe to expose to client) ──────────────────────────
export const ErrorCode = {
  VALIDATION_ERROR:    4001,
  RATE_LIMITED:        4029,
  NOT_FOUND:           4004,
  LLM_UNAVAILABLE:     5031,
  LLM_CONTENT_POLICY:  5032,
  INTERNAL_ERROR:      5000,
} as const;

export type ErrorCodeValue = (typeof ErrorCode)[keyof typeof ErrorCode];

// ── Custom application error ──────────────────────────────────────────────────
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCodeValue;
  public readonly internalMessage: string;

  constructor({
    message,
    internalMessage,
    statusCode,
    code,
  }: {
    message: string;           // Safe, user-visible
    internalMessage?: string;  // Logged only
    statusCode: number;
    code: ErrorCodeValue;
  }) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.internalMessage = internalMessage ?? message;
  }
}

// ── Convenience factories ─────────────────────────────────────────────────────
export const Errors = {
  validation: (msg: string, internal?: string) =>
    new AppError({
      message: msg,
      internalMessage: internal,
      statusCode: 400,
      code: ErrorCode.VALIDATION_ERROR,
    }),

  notFound: (resource: string) =>
    new AppError({
      message: `${resource} not found.`,
      statusCode: 404,
      code: ErrorCode.NOT_FOUND,
    }),

  llmUnavailable: (detail: string) =>
    new AppError({
      message: 'AI hints are temporarily unavailable. Scripted hints are active.',
      internalMessage: `LLM call failed: ${detail}`,
      statusCode: 503,
      code: ErrorCode.LLM_UNAVAILABLE,
    }),

  llmContentPolicy: () =>
    new AppError({
      message: 'The question content could not be processed by the AI.',
      statusCode: 422,
      code: ErrorCode.LLM_CONTENT_POLICY,
    }),

  internal: (detail: string) =>
    new AppError({
      message: 'An unexpected error occurred.',
      internalMessage: detail,
      statusCode: 500,
      code: ErrorCode.INTERNAL_ERROR,
    }),
};

// ── Global Express error handler ─────────────────────────────────────────────
export function globalErrorHandler(
  err: unknown,
  req: Request,
  res: Response,
  // Express requires 4-param signature for error middleware — next is intentional
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: never
): void {
  const requestId = (req as Request & { requestId?: string }).requestId ?? 'unknown';

  if (err instanceof AppError) {
    // Structured, expected errors
    log.warn(`[${requestId}] AppError ${err.code}: ${err.internalMessage}`, {
      path: req.path,
      method: req.method,
      statusCode: err.statusCode,
    });

    res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
      },
      requestId,
    });
    return;
  }

  // Unexpected errors — log the full detail, return nothing useful to client
  const rawErr = err instanceof Error ? err : new Error(String(err));
  log.error(`[${requestId}] Unhandled error on ${req.method} ${req.path}: ${rawErr.message}`, {
    // Only log stack in development
    stack: process.env.NODE_ENV === 'development' ? rawErr.stack : undefined,
  });

  res.status(500).json({
    success: false,
    error: {
      code: ErrorCode.INTERNAL_ERROR,
      message: 'An unexpected error occurred.',
    },
    requestId,
  });
}
