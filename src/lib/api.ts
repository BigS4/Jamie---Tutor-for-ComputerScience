/**
 * api.ts — Typed frontend API client for the Jamie Tutor backend
 *
 * Design:
 *  • All requests go through apiRequest() — a single error-handling wrapper
 *  • VITE_API_URL controls the backend base URL (dev vs prod)
 *  • VITE_HINT_TIMEOUT_MS lets you tune the wait budget per environment:
 *      - Default: 90 000 ms (90 s) — covers CPU-based local Ollama inference
 *      - For Anthropic cloud: 15 000 ms is plenty
 *      Set VITE_HINT_TIMEOUT_MS=15000 in .env.local when using Anthropic
 *  • fetchHint() returns null (never throws) so a missing/slow backend
 *    never breaks the UI — scripted hints are always the silent fallback
 */

import { CodeMode } from '../types/tree';

// ── Configuration ──────────────────────────────────────────────────────────
const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3001';

// Local Ollama on CPU can take 60-120s. Cloud Anthropic is 5-10s.
// Override with VITE_HINT_TIMEOUT_MS in your .env.local.
const HINT_TIMEOUT_MS = parseInt(
  (import.meta.env.VITE_HINT_TIMEOUT_MS as string | undefined) ?? '90000',
  10
);

// Short timeout for non-inference calls (health, provider info)
const META_TIMEOUT_MS = 4_000;

// ── Error type ─────────────────────────────────────────────────────────────
export class ApiError extends Error {
  public readonly code:      number;
  public readonly requestId: string | undefined;

  constructor(message: string, code: number, requestId?: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.requestId = requestId;
  }
}

// ── Core request helper ────────────────────────────────────────────────────
async function apiPost<T>(
  path:      string,
  body:      unknown,
  timeoutMs: number,
  signal?:   AbortSignal
): Promise<T> {
  const controller = new AbortController();
  const timeoutId  = setTimeout(() => controller.abort(), timeoutMs);

  // If caller supplies an AbortSignal (e.g. component unmount), honour it too
  if (signal) {
    signal.addEventListener('abort', () => controller.abort());
  }

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(body),
      signal:  controller.signal,
    });

    clearTimeout(timeoutId);

    const json = await res.json();

    if (!res.ok || json.success === false) {
      throw new ApiError(
        json?.error?.message ?? `HTTP ${res.status}`,
        json?.error?.code    ?? res.status,
        json?.requestId
      );
    }

    return json.data as T;

  } catch (err) {
    clearTimeout(timeoutId);

    if (err instanceof ApiError) throw err;

    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Request timed out.', 408);
    }

    throw new ApiError(
      `Could not reach the Jamie API at ${API_BASE}. Is the backend running?`,
      0
    );
  }
}

async function apiGet<T>(path: string, timeoutMs: number = META_TIMEOUT_MS): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new ApiError(`HTTP ${res.status}`, res.status);
  const json = await res.json();
  return json.data as T;
}

// ── Hint endpoint ──────────────────────────────────────────────────────────

export interface HintRequestParams {
  question:      string;
  stepAction:    string;
  hintLevel:     number;
  codeMode:      CodeMode;
  functionCall?: string;
  useLLM:        boolean;
}

export interface HintResponse {
  hint:      string;
  source:    'llm' | 'scripted';
  /** Which LLM backend served this hint — null when source is 'scripted' */
  provider:  'anthropic' | 'ollama' | null;
  hintLevel: number;
  cached:    boolean;
}

/**
 * Fetch a hint from the backend.
 * Returns null on any failure so the caller can silently use scripted hints.
 */
export async function fetchHint(
  params: HintRequestParams,
  signal?: AbortSignal
): Promise<HintResponse | null> {
  try {
    return await apiPost<HintResponse>('/api/hints', params, HINT_TIMEOUT_MS, signal);
  } catch {
    return null;
  }
}

// ── Provider info ──────────────────────────────────────────────────────────

export interface ProviderInfo {
  provider: 'anthropic' | 'ollama';
  model:    string;
  baseUrl?: string;  // present for ollama
}

/**
 * Returns which LLM provider the backend is configured to use.
 * Used by HintPanel to show "🦙 llama3.2" vs "✦ claude-haiku" badge.
 * Returns null if backend is offline.
 */
export async function fetchProviderInfo(): Promise<ProviderInfo | null> {
  try {
    return await apiGet<ProviderInfo>('/api/hints/provider');
  } catch {
    return null;
  }
}

// ── Health check ───────────────────────────────────────────────────────────

export interface HealthStatus {
  backendOnline: boolean;
  /** true when the LLM (Ollama or Anthropic) is also reachable */
  llmOnline:     boolean;
  provider?:     'anthropic' | 'ollama';
  model?:        string;
}

export async function checkBackendHealth(): Promise<HealthStatus> {
  try {
    const res = await fetch(`${API_BASE}/api/health`, {
      signal: AbortSignal.timeout(META_TIMEOUT_MS),
    });
    if (!res.ok) return { backendOnline: false, llmOnline: false };

    const json = await res.json();
    return {
      backendOnline: true,
      llmOnline:     json?.llm?.online === true,
      provider:      json?.llm?.provider,
      model:         json?.llm?.model,
    };
  } catch {
    return { backendOnline: false, llmOnline: false };
  }
}
