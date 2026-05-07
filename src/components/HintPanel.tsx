/**
 * HintPanel.tsx — Socratic hint display with LLM-primary, scripted fallback
 *
 * Behaviour:
 *  1. On "Get a Hint" click, immediately shows the scripted hint (zero latency).
 *  2. Simultaneously fires POST /api/hints in the background.
 *  3. If backend responds, replaces the scripted hint with the LLM hint.
 *  4. If backend is slow or offline, scripted hint stays — UX never breaks.
 *
 * For local Ollama models, inference can take 30-120 seconds on CPU.
 * The loading message reflects this so the student knows it is working.
 */

import { useState, useEffect, useRef } from 'react';
import { getHint, DataStructureKey } from '../lib/hints';
import { containsHebrew } from '../lib/rtl';
import { fetchHint } from '../lib/api';
import { CodeMode } from '../types/tree';
import { TraceStep } from '../types/trace';
import { DataStructureType } from '../types/dataStructure';

interface HintPanelProps {
  hintLevel:      number;
  hintsVisible:   boolean;
  onGetHint:      () => void;
  onHideHints:    () => void;
  question:       string;
  codeMode:       CodeMode;
  currentStep:    TraceStep | null;
  dataStructure:  DataStructureType;
  backendOnline:  boolean;
  /** Which LLM is running — from /api/health. Null when backend is offline. */
  llmOnline:      boolean;
  llmProvider?:   'anthropic' | 'ollama';
  llmModel?:      string;
}

const LEVEL_LABELS = ['First hint', 'Stronger hint', 'Visual cue', 'Full explanation'];
const MAX_LEVEL = 4;

export default function HintPanel({
  hintLevel,
  hintsVisible,
  onGetHint,
  onHideHints,
  question,
  codeMode,
  currentStep,
  dataStructure,
  backendOnline,
  llmOnline,
  llmProvider,
  llmModel,
}: HintPanelProps) {
  const useHebrew = containsHebrew(question);

  const [displayHint, setDisplayHint] = useState<string>('');
  const [hintSource, setHintSource]   = useState<'scripted' | 'llm' | 'loading'>('scripted');
  const [hintProvider, setHintProvider] = useState<'anthropic' | 'ollama' | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  // ── Sync hint whenever hintLevel changes ──────────────────────────────────
  useEffect(() => {
    if (!hintsVisible || hintLevel === 0) return;

    // Step 1: show scripted hint immediately (always works, zero latency)
    const scripted = getHint(dataStructure as DataStructureKey, hintLevel - 1, useHebrew);
    setDisplayHint(scripted.text);
    setHintSource('scripted');
    setHintProvider(null);

    // Step 2: attempt LLM upgrade in background
    const llmDisabled = import.meta.env.VITE_DISABLE_LLM === 'true';
    if (!backendOnline || !llmOnline || llmDisabled || !question.trim()) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setHintSource('loading');

    // Build a contextual fallback step action if no trace is active
    const dsLabel: Record<string, string> = {
      binaryTree: 'the CountLeaves algorithm',
      stack:      'stack push/pop operations',
      queue:      'queue enqueue/dequeue operations',
      linkedList: 'linked list operations',
    };
    const fallbackAction = `General question about ${dsLabel[dataStructure] ?? dataStructure}`;

    fetchHint(
      {
        question:     question.trim(),
        stepAction:   currentStep?.action ?? fallbackAction,
        hintLevel,
        codeMode,
        functionCall: currentStep?.functionCall,
        useLLM:       true,
      },
      controller.signal
    ).then((result) => {
      if (controller.signal.aborted) return;
      if (result && result.hint) {
        setDisplayHint(result.hint);
        setHintSource('llm');
        setHintProvider(result.provider);
      } else {
        // Backend returned null or empty → keep scripted hint
        setHintSource('scripted');
        setHintProvider(null);
      }
    });

    return () => controller.abort();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hintLevel, hintsVisible]);

  // ── Status dot helpers ─────────────────────────────────────────────────────
  const dotClass = !backendOnline
    ? 'backend-dot--offline'
    : llmOnline
      ? 'backend-dot--online'
      : 'backend-dot--warn';

  const dotTitle = !backendOnline
    ? 'Backend offline — scripted hints only'
    : llmOnline
      ? `AI hints ready (${llmProvider ?? 'unknown'}: ${llmModel ?? '…'})`
      : `Backend online but ${llmProvider === 'ollama'
          ? `Ollama model "${llmModel}" not ready — run: ollama pull ${llmModel}`
          : 'Anthropic key not configured'}`;

  // ── AI badge label ─────────────────────────────────────────────────────────
  function aiBadgeLabel(): string {
    if (hintProvider === 'ollama') {
      return `🦙 ${llmModel ?? 'Ollama'}`;
    }
    if (hintProvider === 'anthropic') {
      const shortName = (llmModel ?? 'Claude').replace('claude-', '').replace(/-\d{8}$/, '');
      return `✦ ${shortName}`;
    }
    return '✦ AI-contextualised';
  }

  // ── Loading message ────────────────────────────────────────────────────────
  // For local Ollama on CPU, inference takes time. Be transparent about it.
  function loadingMessage(): string {
    if (llmProvider === 'ollama') {
      return `Asking ${llmModel ?? 'Ollama'}… (local model — may take up to a minute)`;
    }
    return 'Thinking…';
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  const isRTL = useHebrew && containsHebrew(displayHint);

  return (
    <div className="hint-panel">
      <div className="hint-panel__header">
        <h3 className="panel__title">Hints</h3>
        <div className="hint-panel__header-actions">
          <span
            className={`backend-dot ${dotClass}`}
            title={dotTitle}
          />
          {hintsVisible && (
            <button className="btn btn--ghost btn--sm" onClick={onHideHints}>
              Hide
            </button>
          )}
        </div>
      </div>

      {!hintsVisible ? (
        <button className="btn btn--accent btn--full" onClick={onGetHint}>
          💡 Get a Hint
        </button>
      ) : (
        <>
          {/* Level progress dots */}
          <div className="hint-level-indicator">
            {LEVEL_LABELS.map((label, i) => (
              <div
                key={i}
                className={`hint-level-dot ${i < hintLevel ? 'hint-level-dot--active' : ''}`}
                title={label}
              />
            ))}
            <span className="hint-level-label">
              {LEVEL_LABELS[Math.min(hintLevel - 1, MAX_LEVEL - 1)]}
            </span>
          </div>

          {/* Hint content */}
          <div
            className={`hint-content ${isRTL ? 'hint-content--rtl' : ''} ${hintSource === 'loading' ? 'hint-content--loading' : ''}`}
            dir={isRTL ? 'rtl' : 'ltr'}
          >
            {hintSource === 'loading' ? (
              <span className="hint-loading-text">
                <span className="hint-spinner" /> {loadingMessage()}
              </span>
            ) : (
              displayHint
            )}
          </div>

          {/* Source badge */}
          {hintSource !== 'loading' && (
            <div className="hint-source-badge">
              {hintSource === 'llm' ? (
                <span className="hint-badge hint-badge--ai">{aiBadgeLabel()}</span>
              ) : (
                <span className="hint-badge hint-badge--scripted">Scripted hint</span>
              )}
            </div>
          )}

          {/* Next hint button */}
          {hintLevel < MAX_LEVEL && (
            <button
              className="btn btn--ghost btn--full"
              onClick={onGetHint}
              disabled={hintSource === 'loading'}
            >
              Next hint ({LEVEL_LABELS[hintLevel]})
            </button>
          )}
        </>
      )}
    </div>
  );
}
