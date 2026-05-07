/**
 * modules.ts — Prop interface contracts for all DS module components.
 *
 * This file is the SINGLE SOURCE OF TRUTH for the prop interfaces
 * that parallel agents must implement. Every DS canvas/controls
 * component MUST conform to the interface defined here.
 *
 * Layout.tsx reads from this file to understand what to pass.
 * Agents building DS modules read this file to know what to implement.
 */

import { TraceStep } from './trace';
import { StackState, StackOperation } from './stack';
import { QueueState, QueueOperation } from './queue';
import { LinkedListState, LinkedListOperation } from './linkedList';
import { ChatMessage, JamieContext } from './chat';
import { CodeMode } from './tree';

// ─── Stack Module ────────────────────────────────────────────────────────────

export interface StackCanvasProps {
  state:        StackState;
  /** Index of item highlighted by the active trace step (-1 = none). */
  activeIndex:  number;
}

export interface StackControlsProps {
  isTracing:      boolean;
  currentStep:    TraceStep | null;
  /** Called when student starts a trace; StackControls generates and returns steps. */
  onTraceGenerated: (steps: TraceStep[]) => void;
  onResetTrace:   () => void;
  /** Called when stack state changes (push/pop/reset). Canvas uses this to update. */
  onStateChange:  (state: StackState, activeIndex: number) => void;
}

// ─── Queue Module ────────────────────────────────────────────────────────────

export interface QueueCanvasProps {
  state:        QueueState;
  activeIndex:  number;
}

export interface QueueControlsProps {
  isTracing:         boolean;
  currentStep:       TraceStep | null;
  /** Called when queue state changes — Layout.tsx passes this to QueueCanvas. */
  onStateChange:     (state: QueueState, activeIndex: number) => void;
  /** Called when student starts a trace — Controls generate steps internally. */
  onTraceGenerated:  (steps: TraceStep[]) => void;
  onResetTrace:      () => void;
}

// ─── Linked List Module ──────────────────────────────────────────────────────

export interface LinkedListCanvasProps {
  state:          LinkedListState;
  activeNodeId:   string | null;
}

export interface LinkedListControlsProps {
  state:          LinkedListState;
  isTracing:      boolean;
  onInsertHead:   (value: string) => void;
  onInsertTail:   (value: string) => void;
  onDeleteSelected: () => void;
  onSelectNode:   (id: string | null) => void;
  onReset:        () => void;
  onStartTrace:   (operation: LinkedListOperation, target?: string) => void;
  onResetTrace:   () => void;
}

// ─── Jamie Chat ──────────────────────────────────────────────────────────────

export interface JamieChatProps {
  messages:      ChatMessage[];
  context:       JamieContext;
  onSendMessage: (content: string) => Promise<void>;
  codeMode:      CodeMode;
  currentStep:   TraceStep | null;
  backendOnline: boolean;
  llmOnline:     boolean;
  llmProvider?:  'anthropic' | 'ollama';
  llmModel?:     string;
}

// ─── Shared trace callback ───────────────────────────────────────────────────

/**
 * DS modules call this when the student starts a trace.
 * App.tsx stores the returned steps and drives Next/Prev/Reset globally.
 */
export type OnTraceGenerated = (steps: TraceStep[]) => void;
