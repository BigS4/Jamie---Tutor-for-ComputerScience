/**
 * security.ts — Express security middleware stack
 *
 * Layers (applied in order in server.ts):
 *  1. Helmet   — sets 12 security-hardening HTTP headers
 *  2. CORS     — strict origin whitelist, no wildcard in production
 *  3. Body limits — reject oversized payloads before parsing
 *  4. Rate limiters — per-IP caps on general and AI endpoints
 *
 * Reference: OWASP Node.js Security Cheat Sheet
 */

import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { Request, Response, NextFunction } from 'express';
import { env } from '../utils/env.js';
import { audit } from './logger.js';

// ── 1. Helmet ─────────────────────────────────────────────────────────────────
export const helmetMiddleware = helmet({
  // Content-Security-Policy: API only, no HTML — lock it down tight
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'none'"],
      frameAncestors: ["'none'"],
    },
  },
  // Prevent MIME sniffing
  noSniff: true,
  // Force HTTPS in production
  hsts: env.NODE_ENV === 'production'
    ? { maxAge: 31_536_000, includeSubDomains: true, preload: true }
    : false,
  // Don't tell the world we're running Express
  hidePoweredBy: true,
  // Deny framing (clickjacking)
  frameguard: { action: 'deny' },
  // XSS filter header (legacy browsers)
  xssFilter: true,
  // Prevent IE from executing downloads in site context
  ieNoOpen: true,
  // Disable DNS prefetch
  dnsPrefetchControl: { allow: false },
  // Referrer policy — minimal leakage
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  // Cross-origin embedder/opener/resource policies
  crossOriginEmbedderPolicy: false, // API — not needed
  crossOriginResourcePolicy: { policy: 'cross-origin' },
});

// ── 2. CORS ───────────────────────────────────────────────────────────────────
const corsAllowList = new Set(env.ALLOWED_ORIGINS);

export const corsMiddleware = cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (same-origin, curl, Postman in dev)
    if (!origin) {
      if (env.NODE_ENV === 'production') {
        // In production, require an Origin header
        callback(new Error('CORS: missing Origin header'), false);
        return;
      }
      callback(null, true);
      return;
    }
    if (corsAllowList.has(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS: origin not allowed: ${origin}`), false);
    }
  },
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'X-Request-Id'],
  exposedHeaders: ['X-Request-Id'],
  credentials: false,    // No cookies/credentials on API
  maxAge: 600,           // Cache preflight for 10 minutes
});

// ── 3. Body size enforcer ─────────────────────────────────────────────────────
/**
 * Applied BEFORE body parsers so we can reject enormous payloads
 * before Express even tries to parse JSON (DoS vector).
 */
export function bodySizeGuard(req: Request, res: Response, next: NextFunction): void {
  const contentLength = parseInt(req.headers['content-length'] ?? '0', 10);
  const maxBytes = parseBodySize(env.MAX_BODY_SIZE);

  if (contentLength > maxBytes) {
    res.status(413).json({
      success: false,
      error: { code: 4130, message: 'Request payload too large.' },
    });
    return;
  }
  next();
}

function parseBodySize(size: string): number {
  const match = size.match(/^(\d+)(kb|mb|b)?$/i);
  if (!match) return 8192;
  const num = parseInt(match[1], 10);
  const unit = (match[2] ?? 'b').toLowerCase();
  if (unit === 'mb') return num * 1024 * 1024;
  if (unit === 'kb') return num * 1024;
  return num;
}

// ── 4. Rate limiters ──────────────────────────────────────────────────────────

/** General limiter — applied to all /api routes */
export const generalRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max:      env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: 'draft-7',  // RateLimit-* headers (RFC 6585 draft)
  legacyHeaders: false,
  keyGenerator: (req) => req.ip ?? 'unknown',
  handler: (req, res) => {
    audit.rateLimited(req);
    res.status(429).json({
      success: false,
      error: {
        code: 4029,
        message: 'Too many requests. Please wait before trying again.',
        retryAfterMs: env.RATE_LIMIT_WINDOW_MS,
      },
      requestId: (req as Request & { requestId?: string }).requestId,
    });
  },
  skip: () => env.NODE_ENV === 'test',
});

/** Strict AI limiter — applied only to /api/hints (LLM calls cost money) */
export const aiRateLimiter = rateLimit({
  windowMs: env.AI_RATE_LIMIT_WINDOW_MS,
  max:      env.AI_RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => req.ip ?? 'unknown',
  handler: (req, res) => {
    audit.rateLimited(req);
    res.status(429).json({
      success: false,
      error: {
        code: 4029,
        message: 'AI hint limit reached. Try again in a minute, or use the scripted hints.',
        retryAfterMs: env.AI_RATE_LIMIT_WINDOW_MS,
      },
      requestId: (req as Request & { requestId?: string }).requestId,
    });
  },
  skip: () => env.NODE_ENV === 'test',
});
