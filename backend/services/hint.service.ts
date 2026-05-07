/**
 * hint.service.ts — Hint delivery with LLM-primary, scripted fallback
 *
 * Flow:
 *  1. If useLLM=true → try the configured LLM provider (Anthropic or Ollama)
 *  2. If LLM is unavailable (circuit open, provider unreachable, error) → scripted fallback
 *  3. Return hint + metadata so the route can log + respond
 *
 * The caller never needs to know which provider was used — that detail is
 * surfaced in the response metadata for the frontend status badge.
 */

import { generateLLMHint, LLMHintRequest } from './llm.service.js';
import { env } from '../utils/env.js';
import { AppError } from '../utils/errors.js';
import { createLogger } from '../middleware/logger.js';

const log = createLogger('HintService');

// ── Scripted fallback hints ───────────────────────────────────────────────────
// Mirrors the frontend lib/hints.ts — used when LLM is unavailable.

const SCRIPTED_EN = [
  'Look at the current node. What does CountLeaves need to check first about any node it receives?',
  'There are two base cases: null → return 0, and leaf → return 1. Which base case applies here?',
  'For non-leaf nodes, CountLeaves calls itself on the left AND right child. Focus on just one side at a time — what will CountLeaves return for the left subtree?',
  'The function works as follows: if t is null, return 0; if t is a leaf, return 1; otherwise return CountLeaves(left) + CountLeaves(right). The total is the sum of leaves in both subtrees.',
];

const SCRIPTED_HE = [
  'הסתכל על הצומת הנוכחי. מה CountLeaves צריכה לבדוק ראשית עבור כל צומת?',
  'יש שני מקרי בסיס: null → 0, ועלה → 1. איזה מקרה בסיס רלוונטי כאן?',
  'עבור צמתים שאינם עלים, CountLeaves קוראת לעצמה על הבן השמאלי וגם על הימני. התמקד בצד אחד — מה תחזיר CountLeaves עבור תת-העץ השמאלי?',
  'הפונקציה עובדת כך: אם t הוא null, החזר 0; אם t הוא עלה, החזר 1; אחרת החזר CountLeaves(שמאל) + CountLeaves(ימין).',
];

function isHebrew(text: string): boolean {
  return /[\u0590-\u05FF\uFB1D-\uFB4F]/.test(text);
}

function getScriptedHint(level: number, question: string): string {
  const hints = isHebrew(question) ? SCRIPTED_HE : SCRIPTED_EN;
  const idx = Math.max(0, Math.min(level - 1, hints.length - 1));
  return hints[idx];
}

// ── Public interface ──────────────────────────────────────────────────────────

export interface HintRequest {
  requestId:    string;
  question:     string;
  stepAction:   string;
  hintLevel:    number;
  codeMode:     string;
  functionCall?: string;
  useLLM:       boolean;  // Client opt-in; server still enforces its own rate limit
}

export interface HintResult {
  hint:        string;
  source:      'llm' | 'scripted';
  provider?:   'anthropic' | 'ollama';  // present when source='llm'
  cached?:     boolean;
  tokensUsed?: number;
}

export async function getHint(req: HintRequest): Promise<HintResult> {
  if (req.useLLM) {
    try {
      const llmReq: LLMHintRequest = {
        requestId:    req.requestId,
        question:     req.question,
        stepAction:   req.stepAction,
        hintLevel:    req.hintLevel,
        codeMode:     req.codeMode,
        functionCall: req.functionCall,
      };

      const result = await generateLLMHint(llmReq);
      return {
        hint:       result.hint,
        source:     'llm',
        provider:   result.provider,
        cached:     result.cached,
        tokensUsed: result.tokensUsed,
      };

    } catch (err) {
      if (err instanceof AppError) {
        log.warn(
          `[${req.requestId}] LLM hint failed via ${env.LLM_PROVIDER} (code ${err.code}), falling back to scripted.`
        );
      } else {
        log.error(`[${req.requestId}] Unexpected error in LLM hint path — falling back to scripted.`);
      }
    }
  }

  // Scripted fallback — always works, zero latency
  const hint = getScriptedHint(req.hintLevel, req.question);
  return { hint, source: 'scripted' };
}
