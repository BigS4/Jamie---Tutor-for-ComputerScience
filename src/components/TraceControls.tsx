/**
 * TraceControls.tsx — Navigation controls for the active trace session.
 *
 * Handles:
 *  - Binary tree: shows "▶ Start Trace" button that fires props.onStartTrace
 *    (App.tsx generates the steps from the tree).
 *  - Other DS (Stack, Queue, Linked List): "Start Trace" lives in each DS's
 *    own Controls component. TraceControls shows only navigation + progress
 *    once isTracing is true.
 *
 * Detection: Layout.tsx passes rootId='ds-ready' for non-binary-tree DSes,
 * so TraceControls can distinguish between "empty tree" (null) and "non-tree
 * DS that manages its own trace start" ('ds-ready').
 */

import { TraceStep } from '../types/trace';

interface TraceControlsProps {
  isTracing:        boolean;
  currentStepIndex: number;
  totalSteps:       number;
  currentStep:      TraceStep | null;
  /** null = empty binary tree; 'ds-ready' = non-binary-tree DS; otherwise = tree node id. */
  rootId:           string | null;
  onStartTrace:     () => void;
  onNextStep:       () => void;
  onPrevStep:       () => void;
  onResetTrace:     () => void;
}

/** Returns a CSS modifier class for the action type so the panel can color-code it. */
function actionSeverity(action: string): string {
  const a = action.toLowerCase();
  if (a.includes('null') && (a.includes('base') || a.includes('return') || a.includes('check')))
    return 'action--null';
  if (a.includes('leaf') || a.includes('base case')) return 'action--leaf';
  if (a.includes('return') || a.includes('combine') || a.includes('result')) return 'action--return';
  if (a.includes('left') || a.includes('right') || a.includes('recurse') || a.includes('go'))
    return 'action--recurse';
  if (
    a.includes('enter') ||
    a.includes('push') ||
    a.includes('enqueue') ||
    a.includes('insert') ||
    a.includes('start')
  )
    return 'action--enter';
  if (a.includes('pop') || a.includes('dequeue') || a.includes('delete') || a.includes('remove'))
    return 'action--remove';
  if (a.includes('check') || a.includes('full') || a.includes('empty')) return 'action--check';
  return '';
}

export default function TraceControls({
  isTracing,
  currentStepIndex,
  totalSteps,
  currentStep,
  rootId,
  onStartTrace,
  onNextStep,
  onPrevStep,
  onResetTrace,
}: TraceControlsProps) {
  const atStart = currentStepIndex <= 0;
  const atEnd   = currentStepIndex >= totalSteps - 1;

  // 'ds-ready' means a non-binary-tree DS — it handles its own trace start.
  const isBinaryTreeMode = rootId !== 'ds-ready';
  const title = isBinaryTreeMode ? 'Trace: CountLeaves' : 'Trace Navigator';

  return (
    <div className="trace-controls">
      {/* ── Section header ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '10px' }}>
        <div style={{
          width: '28px', height: '28px', borderRadius: '8px',
          background: '#ede9fe', display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontSize: '15px', flexShrink: 0,
        }}>▶️</div>
        <span style={{
          fontSize: '11px', fontWeight: 800,
          textTransform: 'uppercase', letterSpacing: '0.08em', color: '#3d5278',
        }}>{title}</span>
      </div>

      {!isTracing ? (
        isBinaryTreeMode ? (
          <button
            className="btn btn--purple btn--full"
            onClick={onStartTrace}
            disabled={!rootId}
            title={!rootId ? 'Create a root node first' : 'Start CountLeaves trace'}
          >
            ▶ Start Trace
          </button>
        ) : (
          <div className="trace-controls__ds-hint">
            Use <strong>Start Trace</strong> in the panel above to begin tracing.
          </div>
        )
      ) : (
        <>
          {/* Progress bar */}
          <div className="trace-progress">
            <span className="trace-progress__text">
              Step {currentStepIndex + 1} / {totalSteps}
            </span>
            <div className="trace-progress__bar">
              <div
                className="trace-progress__fill"
                style={{ width: `${((currentStepIndex + 1) / totalSteps) * 100}%` }}
              />
            </div>
          </div>

          {/* Prev / Next */}
          <div className="ctrl-group ctrl-group--row">
            <button
              className="btn btn--ghost"
              style={{ flex: 1 }}
              onClick={onPrevStep}
              disabled={atStart}
              title="Previous step"
            >
              ◀ Prev
            </button>
            <button
              className="btn btn--purple"
              style={{ flex: 1 }}
              onClick={onNextStep}
              disabled={atEnd}
              title="Next step"
            >
              Next ▶
            </button>
          </div>

          {/* Reset */}
          <button className="btn btn--ghost btn--full btn--sm" onClick={onResetTrace}>
            ✕ Reset Trace
          </button>

          {/* Current step summary */}
          {currentStep && (
            <div className="trace-step-info">
              <div className="trace-step-info__label">Current Action</div>
              <div className={`trace-step-info__action ${actionSeverity(currentStep.action)}`}>
                {currentStep.action}
              </div>
              {currentStep.returnValue !== undefined && currentStep.returnValue !== null && (
                <div className="trace-step-info__return">
                  Returns: <strong>{String(currentStep.returnValue)}</strong>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
