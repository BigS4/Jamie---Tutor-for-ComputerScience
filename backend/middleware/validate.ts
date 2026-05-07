/**
 * validate.ts — Zod-based request validation middleware
 *
 * Usage:
 *   router.post('/', validate(MySchema), handler)
 *
 * On failure: returns 400 with structured field errors (no stack traces).
 * On success: attaches `req.body` as the typed, validated value.
 */

import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { audit } from './logger.js';
import { createLogger } from './logger.js';

const log = createLogger('Validate');

type ValidatedRequest<T> = Request & { validatedBody: T };

export function validate<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    const requestId = (req as Request & { requestId?: string }).requestId ?? '-';

    if (!result.success) {
      const fieldErrors = formatZodErrors(result.error);

      // Log which fields failed (but NOT their values — could contain PII)
      fieldErrors.forEach(({ field, message }) => {
        audit.validationRejected(req, field, message);
      });

      log.debug(`[${requestId}] Validation failed on ${req.method} ${req.path}`, {
        fields: fieldErrors.map((f) => f.field),
      });

      res.status(400).json({
        success: false,
        error: {
          code: 4001,
          message: 'Invalid request.',
          fields: fieldErrors,
        },
        requestId,
      });
      return;
    }

    // Attach validated + parsed body (type-safe downstream)
    (req as ValidatedRequest<T>).validatedBody = result.data;
    req.body = result.data; // also replace req.body so handlers don't need casting
    next();
  };
}

function formatZodErrors(error: ZodError): { field: string; message: string }[] {
  return error.issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
}
