/**
 * Layout.tsx — Master layout for Jamie CS Tutor.
 *
 * Structure:
 *   ┌─────────────────────────────────────────────────────┐
 *   │ Header: brand + DataStructureSelector + status toast │
 *   ├───────────┬──────────────────┬──────────────────────┤
 *   │ Left      │ Center           │ Right                 │
 *   │ DS Ctrl   │ DS Canvas        │ JamieChat             │
 *   │ + Trace   │                  │ + CodePanel           │
 *   │ Controls  │                  │ + HintPanel           │
 *   ├───────────┴──────────────────┴──────────────────────┤
 *   │ Bottom: TraceTable                                   │
 *   └─────────────────────────────────────────────────────┘
 *
 * DS state ownership:
 *  - Stack/Queue: Controls manage items internally → call onStateChange → Layout
 *    feeds Canvas with the propagated state.
 *  - LinkedList: Layout owns llState, passes to both Controls and Canvas.
 *  - BinaryTree: App.tsx owns nodes/rootId, passes through Layout.
 *
 * Trace state is always owned by App.tsx (steps[], currentStepIndex, isTracing).
 * DS modules call onTraceGenerated(steps) to hand steps up to App.tsx.
 */

import { useState, useCallback } from 'react';
import { TreeNode, CodeMode }     from '../types/tree';
import { TraceStep }              from '../types/trace';
import { DataStructureType }      from '../types/dataStructure';
import { ChatMessage, JamieContext } from '../types/chat';
import { StackState, emptyStackState, DEFAULT_STACK_MAX_SIZE } from '../types/stack';
import { QueueState, emptyQueueState, DEFAULT_QUEUE_MAX_SIZE } from '../types/queue';
import { LinkedListState, LinkedListOperation, emptyLinkedListState } from '../types/linkedList';
import { OnTraceGenerated }       from '../types/modules';

import { insertHead, insertTail, deleteNode, computeListLayout } from '../lib/linkedListUtils';
import { generateCountNodesTrace, generateSearchTrace }          from '../lib/traceLinkedList';

import DataStructureSelector from './DataStructureSelector';
import TreeCanvas            from './TreeCanvas';
import TreeControls          from './TreeControls';
import StackCanvas           from './StackCanvas';
import StackControls         from './StackControls';
import QueueCanvas           from './QueueCanvas';
import QueueControls         from './QueueControls';
import LinkedListCanvas      from './LinkedListCanvas';
import LinkedListControls    from './LinkedListControls';
import JamieChat             from './JamieChat';
import CodePanel             from './CodePanel';
import HintPanel             from './HintPanel';
import TraceControls         from './TraceControls';
import TraceTable            from './TraceTable';

// ── Prop interface ─────────────────────────────────────────────────────────────

interface LayoutProps {
  // ── Active DS ───────────────────────────────────────────────────
  activeStructure:          DataStructureType;
  onActiveStructureChange:  (ds: DataStructureType) => void;

  // ── Binary tree ─────────────────────────────────────────────────
  nodes:             Record<string, TreeNode>;
  rootId:            string | null;
  selectedNodeId:    string | null;
  activeTraceNodeId: string | null;
  onSelectNode:      (id: string | null) => void;
  onMoveNode:        (nodeId: string, x: number, y: number) => void;
  onCreateRoot:      () => void;
  onAddLeft:         () => void;
  onAddRight:        () => void;
  onEditNodeValue:   (value: string) => void;
  onDeleteSelected:  () => void;
  onResetTree:       () => void;

  // ── Shared trace ────────────────────────────────────────────────
  traceSteps:        TraceStep[];
  currentStepIndex:  number;
  isTracing:         boolean;
  /** For binary tree: App.tsx calls this directly. */
  onStartTrace:      () => void;
  /** For other DS modules: the module generates steps and hands them up. */
  onTraceGenerated:  OnTraceGenerated;
  onNextStep:        () => void;
  onPrevStep:        () => void;
  onResetTrace:      () => void;

  // ── Code selector ───────────────────────────────────────────────
  codeMode:          CodeMode;
  onCodeModeChange:  (mode: CodeMode) => void;

  // ── Hints ───────────────────────────────────────────────────────
  hintLevel:    number;
  hintsVisible: boolean;
  onGetHint:    () => void;
  onHideHints:  () => void;

  // ── Jamie chat ──────────────────────────────────────────────────
  chatMessages:  ChatMessage[];
  jamieContext:  JamieContext;
  onSendMessage: (content: string) => Promise<void>;
  onClearChat:   () => void;

  // ── Backend + LLM health ────────────────────────────────────────
  backendOnline: boolean;
  llmOnline:     boolean;
  llmProvider?:  'anthropic' | 'ollama';
  llmModel?:     string;

  // ── Status toast ─────────────────────────────────────────────────
  statusMessage: string;
}

// ── Component ──────────────────────────────────────────────────────────────────

export default function Layout(props: LayoutProps) {
  const currentStep: TraceStep | null =
    props.isTracing && props.currentStepIndex >= 0
      ? props.traceSteps[props.currentStepIndex]
      : null;

  // ── Stack canvas state ── Controls notify us on every state change ──────────
  const [stackCanvasState, setStackCanvasState] = useState<StackState>(
    emptyStackState(DEFAULT_STACK_MAX_SIZE),
  );
  const [stackCanvasActiveIndex, setStackCanvasActiveIndex] = useState<number>(-1);

  const handleStackStateChange = useCallback(
    (state: StackState, activeIndex: number) => {
      setStackCanvasState(state);
      setStackCanvasActiveIndex(activeIndex);
    },
    [],
  );

  // ── Queue canvas state ── Controls notify us on every state change ──────────
  const [queueCanvasState, setQueueCanvasState] = useState<QueueState>(
    emptyQueueState(DEFAULT_QUEUE_MAX_SIZE),
  );
  const [queueCanvasActiveIndex, setQueueCanvasActiveIndex] = useState<number>(-1);

  const handleQueueStateChange = useCallback(
    (state: QueueState, activeIndex: number) => {
      setQueueCanvasState(state);
      setQueueCanvasActiveIndex(activeIndex);
    },
    [],
  );

  // ── Linked List state ── Layout owns it, passes to both Controls and Canvas ─
  const [llState, setLlState] = useState<LinkedListState>(emptyLinkedListState());

  const handleLLInsertHead = useCallback((value: string) => {
    setLlState(prev => computeListLayout(insertHead(prev, value)));
  }, []);

  const handleLLInsertTail = useCallback((value: string) => {
    setLlState(prev => computeListLayout(insertTail(prev, value)));
  }, []);

  const handleLLDeleteSelected = useCallback(() => {
    setLlState(prev => {
      if (!prev.selectedNodeId) return prev;
      const updated = deleteNode(prev, prev.selectedNodeId);
      return computeListLayout({ ...updated, selectedNodeId: null });
    });
  }, []);

  const handleLLSelectNode = useCallback((id: string | null) => {
    setLlState(prev => ({ ...prev, selectedNodeId: id }));
  }, []);

  const handleLLReset = useCallback(() => {
    setLlState(emptyLinkedListState());
    props.onResetTrace();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.onResetTrace]);

  const handleLLStartTrace = useCallback(
    (operation: LinkedListOperation, target?: string) => {
      const steps =
        operation === 'search'
          ? generateSearchTrace(llState, target ?? '')
          : generateCountNodesTrace(llState); // 'traverse' | 'countNodes' both hit here
      if (steps.length > 0) {
        props.onTraceGenerated(steps);
      }
    },
    // Snapshot llState at trace-start time
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [llState, props.onTraceGenerated],
  );

  // ── Active index/node during tracing ─────────────────────────────────────────
  // During tracing we use the currentNodeId from the trace step to drive
  // highlighting in the canvas. For stack/queue it's an index (stringified
  // integer). For linked list it's an actual node ID. When not tracing, we
  // fall back to the canvas-derived index set by Controls.onStateChange.
  const activeStackIndex: number =
    props.isTracing && currentStep?.dsType === 'stack'
      ? parseInt(currentStep.currentNodeId ?? '-1', 10)
      : stackCanvasActiveIndex;

  const activeQueueIndex: number =
    props.isTracing && currentStep?.dsType === 'queue'
      ? parseInt(currentStep.currentNodeId ?? '-1', 10)
      : queueCanvasActiveIndex;

  const activeLLNodeId: string | null =
    props.isTracing && currentStep?.dsType === 'linkedList'
      ? (currentStep.currentNodeId ?? null)
      : null;

  // ── Canvas labels per DS ──────────────────────────────────────────────────────
  const canvasTitles: Record<DataStructureType, string> = {
    binaryTree: 'Binary Tree',
    stack:      'Stack',
    queue:      'Queue',
    linkedList: 'Linked List',
  };

  // ── TraceControls rootId shim ─────────────────────────────────────────────────
  // TraceControls disables "Start Trace" if rootId is null (binary tree check).
  // For other DS modules, we pass a sentinel string so the button stays enabled.
  const traceControlsRootId =
    props.activeStructure === 'binaryTree' ? props.rootId : 'ds-ready';

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div className="app-shell">

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <header className="app-header">
        <div className="app-header__brand">
          <span className="app-header__icon">🎓</span>
          <div>
            <span className="app-header__title">Jamie</span>
            {' '}
            <span className="app-header__subtitle">CS Visual Tutor</span>
          </div>
        </div>

        <DataStructureSelector
          active={props.activeStructure}
          onChange={props.onActiveStructureChange}
        />

        <div className="app-header__right">
          {props.statusMessage && (
            <div className="app-header__status">{props.statusMessage}</div>
          )}
          <span
            className={`backend-dot ${
              !props.backendOnline
                ? 'backend-dot--offline'
                : props.llmOnline
                  ? 'backend-dot--online'
                  : 'backend-dot--warn'
            }`}
            title={
              !props.backendOnline
                ? 'Backend offline'
                : props.llmOnline
                  ? `Jamie AI ready (${props.llmProvider}: ${props.llmModel})`
                  : 'Backend online · LLM not ready'
            }
          />
        </div>
      </header>

      {/* ── 3-column main area ──────────────────────────────────────────────── */}
      <div className="app-main">

        {/* ── Left: DS Controls + Trace Controls ──────────────────────────── */}
        <aside className="panel panel--left">

          {props.activeStructure === 'binaryTree' && (
            <TreeControls
              nodes={props.nodes}
              rootId={props.rootId}
              selectedNodeId={props.selectedNodeId}
              isTracing={props.isTracing}
              onCreateRoot={props.onCreateRoot}
              onAddLeft={props.onAddLeft}
              onAddRight={props.onAddRight}
              onEditNodeValue={props.onEditNodeValue}
              onDeleteSelected={props.onDeleteSelected}
              onResetTree={props.onResetTree}
            />
          )}

          {props.activeStructure === 'stack' && (
            <StackControls
              isTracing={props.isTracing}
              currentStep={currentStep}
              onTraceGenerated={props.onTraceGenerated}
              onResetTrace={props.onResetTrace}
              onStateChange={handleStackStateChange}
            />
          )}

          {props.activeStructure === 'queue' && (
            <QueueControls
              isTracing={props.isTracing}
              currentStep={currentStep}
              onTraceGenerated={props.onTraceGenerated}
              onResetTrace={props.onResetTrace}
              onStateChange={handleQueueStateChange}
            />
          )}

          {props.activeStructure === 'linkedList' && (
            <LinkedListControls
              state={llState}
              isTracing={props.isTracing}
              onInsertHead={handleLLInsertHead}
              onInsertTail={handleLLInsertTail}
              onDeleteSelected={handleLLDeleteSelected}
              onSelectNode={handleLLSelectNode}
              onReset={handleLLReset}
              onStartTrace={handleLLStartTrace}
              onResetTrace={props.onResetTrace}
            />
          )}

          <div className="panel-divider" />

          <TraceControls
            isTracing={props.isTracing}
            currentStepIndex={props.currentStepIndex}
            totalSteps={props.traceSteps.length}
            currentStep={currentStep}
            onStartTrace={props.onStartTrace}
            onNextStep={props.onNextStep}
            onPrevStep={props.onPrevStep}
            onResetTrace={props.onResetTrace}
            rootId={traceControlsRootId}
          />
        </aside>

        {/* ── Center: DS Canvas ────────────────────────────────────────────── */}
        <main className="panel panel--center">
          <div className="canvas-panel-header">
            <div className="canvas-panel-title">
              <span className="canvas-panel-title__icon">
                {props.activeStructure === 'binaryTree' ? '🌳' :
                 props.activeStructure === 'stack'      ? '📚' :
                 props.activeStructure === 'queue'      ? '🔄' : '🔗'}
              </span>
              {canvasTitles[props.activeStructure]}
            </div>
            {props.isTracing && props.traceSteps.length > 0 && (
              <span className="trace-step-counter">
                Step {props.currentStepIndex + 1} / {props.traceSteps.length}
              </span>
            )}
          </div>

          <div className="canvas-area">
            {props.activeStructure === 'binaryTree' && (
              <TreeCanvas
                nodes={props.nodes}
                rootId={props.rootId}
                selectedNodeId={props.selectedNodeId}
                activeTraceNodeId={props.activeTraceNodeId}
                onSelectNode={props.onSelectNode}
                onMoveNode={props.onMoveNode}
              />
            )}

            {props.activeStructure === 'stack' && (
              <StackCanvas
                state={stackCanvasState}
                activeIndex={activeStackIndex}
              />
            )}

            {props.activeStructure === 'queue' && (
              <QueueCanvas
                state={queueCanvasState}
                activeIndex={activeQueueIndex}
              />
            )}

            {props.activeStructure === 'linkedList' && (
              <LinkedListCanvas
                state={llState}
                activeNodeId={activeLLNodeId}
                selectedNodeId={llState.selectedNodeId}
                onSelectNode={handleLLSelectNode}
              />
            )}
          </div>
        </main>

        {/* ── Right: Jamie Chat + Code + Hints ─────────────────────────────── */}
        <aside className="panel panel--right">
          <JamieChat
            messages={props.chatMessages}
            context={props.jamieContext}
            onSendMessage={props.onSendMessage}
            codeMode={props.codeMode}
            currentStep={currentStep}
            backendOnline={props.backendOnline}
            llmOnline={props.llmOnline}
            llmProvider={props.llmProvider}
            llmModel={props.llmModel}
          />

          <div className="panel-divider" />

          <CodePanel
            codeMode={props.codeMode}
            onCodeModeChange={props.onCodeModeChange}
            currentStep={currentStep}
          />

          <div className="panel-divider" />

          <HintPanel
            hintLevel={props.hintLevel}
            hintsVisible={props.hintsVisible}
            onGetHint={props.onGetHint}
            onHideHints={props.onHideHints}
            question={props.chatMessages.filter(m => m.role === 'user').pop()?.content ?? ''}
            codeMode={props.codeMode}
            currentStep={currentStep}
            dataStructure={props.activeStructure}
            backendOnline={props.backendOnline}
            llmOnline={props.llmOnline}
            llmProvider={props.llmProvider}
            llmModel={props.llmModel}
          />
        </aside>

      </div>

      {/* ── Bottom: Trace Table ────────────────────────────────────────────── */}
      <div className="panel panel--bottom">
        <TraceTable
          steps={props.traceSteps}
          currentStepIndex={props.currentStepIndex}
          isTracing={props.isTracing}
        />
      </div>

    </div>
  );
}
