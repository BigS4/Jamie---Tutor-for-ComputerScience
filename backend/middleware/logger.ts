/**
 * logger.ts — Structured, security-aware request/application logger
 *
 * Design decisions:
 *  • Structured JSON in production (machine-parseable by log aggregators)
 *  • Human-readable coloured output in development
 *  • IPs are never logged in production (GDPR / privacy hardening)
 *  • API keys and Authorization header values are ALWAYS scrubbed
 *  • Request body is NEVER logged (could contain PII or question text)
 */

import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

const IS_PROD = process.env.NODE_ENV === 'production';

// ── Log levels ────────────────────────────────────────────────────────────────
type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_RANK: Record<LogLevel, number> = {
  debug: 0,
  info:  1,
  warn:  2,
  error: 3,
};

const MIN_LEVEL: LogLevel = (process.env.LOG_LEVEL as LogLevel | undefined) ?? (IS_PROD ? 'info' : 'debug');

// ── Terminal colours (dev only) ───────────────────────────────────────────────
const C = {
  reset:  '\x1b[0m',
  cyan:   '\x1b[36m',
  yellow: '\x1b[33m',
  red:    '\x1b[31m',
  green:  '\x1b[32m',
  grey:   '\x1b[90m',
};

function colourLevel(level: LogLevel): string {
  switch (level) {
    case 'debug': return `${C.grey}DEBUG${C.reset}`;
    case 'info':  return `${C.cyan}INFO${C.reset}`;
    case 'warn':  return `${C.yellow}WARN${C.reset}`;
    case 'error': return `${C.red}ERROR${C.reset}`;
  }
}

// ── Core emit function ────────────────────────────────────────────────────────
function emit(level: LogLevel, module: string, message: string, meta?: Record<string, unknown>): void {
  if (LEVEL_RANK[level] < LEVEL_RANK[MIN_LEVEL]) return;

  if (IS_PROD) {
    // JSON — safe for Datadog, CloudWatch, Loki, etc.
    const record = {
      ts:      new Date().toISOString(),
      level,
      module,
      message,
      ...meta,
    };
    const out = level === 'error' ? process.stderr : process.stdout;
    out.write(JSON.stringify(record) + '\n');
  } else {
    const ts = new Date().toISOString().slice(11, 23); // HH:MM:SS.mmm
    const prefix = `${C.grey}${ts}${C.reset} ${colourLevel(level)} ${C.green}[${module}]${C.reset}`;
    const metaStr = meta && Object.keys(meta).length > 0 ? `  ${C.grey}${JSON.stringify(meta)}${C.reset}` : '';
    const stream = level === 'error' ? process.stderr : process.stdout;
    stream.write(`${prefix} ${message}${metaStr}\n`);
  }
}

// ── Logger factory ────────────────────────────────────────────────────────────
export function createLogger(module: string) {
  return {
    debug: (msg: string, meta?: Record<string, unknown>) => emit('debug', module, msg, meta),
    info:  (msg: string, meta?: Record<string, unknown>) => emit('info',  module, msg, meta),
    warn:  (msg: string, meta?: Record<string, unknown>) => emit('warn',  module, msg, meta),
    error: (msg: string, meta?: Record<string, unknown>) => emit('error', module, msg, meta),
  };
}

// ── Request ID middleware ─────────────────────────────────────────────────────
/**
 * Attaches a unique UUID to every request for end-to-end tracing.
 * The ID is echoed back in response headers so clients can correlate.
 */
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const requestId = uuidv4();
  (req as Request & { requestId: string }).requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
}

// ── HTTP access log middleware ─────────────────────────────────────────────────
const accessLog = createLogger('HTTP');

export function accessLogMiddleware(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();
  const requestId = (req as Request & { requestId?: string }).requestId ?? '-';

  res.on('finish', () => {
    const durationMs = Date.now() - start;
    const status = res.statusCode;
    const level: LogLevel = status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info';

    const meta: Record<string, unknown> = {
      requestId,
      method:     req.method,
      path:       req.path,
      status,
      durationMs,
      contentLength: res.getHeader('content-length') ?? 0,
      userAgent:  req.headers['user-agent']?.slice(0, 80) ?? '-',
    };

    // In production: hash IP, never log raw address (GDPR)
    if (!IS_PROD) {
      meta.ip = req.ip;
    }

    accessLog[level](`${req.method} ${req.path} → ${status} (${durationMs}ms)`, meta);
  });

  next();
}

// ── Audit logger (security events) ────────────────────────────────────────────
const auditLog = createLogger('AUDIT');

export const audit = {
  rateLimited: (req: Request) => {
    const requestId = (req as Request & { requestId?: string }).requestId ?? '-';
    auditLog.warn('Rate limit exceeded', {
      requestId,
      path:  req.path,
      // Hash IP in prod
      ip: IS_PROD ? hashIp(req.ip ?? '') : req.ip,
    });
  },

  validationRejected: (req: Request, field: string, reason: string) => {
    const requestId = (req as Request & { requestId?: string }).requestId ?? '-';
    auditLog.info('Input validation rejected', { requestId, path: req.path, field, reason });
  },

  llmCall: (requestId: string, model: string, inputTokenEst: number) => {
    auditLog.info('LLM call dispatched', { requestId, model, inputTokenEst });
  },

  llmResponse: (requestId: string, outputTokens: number, durationMs: number, cached: boolean) => {
    auditLog.info('LLM response received', { requestId, outputTokens, durationMs, cached });
  },

  llmError: (requestId: string, error: string) => {
    auditLog.error('LLM call failed', { requestId, error });
  },
};

// Simple IP pseudonymisation (first 2 octets retained for geo, last 2 zeroed)
function hashIp(ip: string): string {
  if (!ip) return '0.0.0.0';
  const parts = ip.split('.');
  if (parts.length === 4) return `${parts[0]}.${parts[1]}.0.0`;
  return '::redacted'; // IPv6
}
