/**
 * chat.ts — Types for the Jamie AI chat interface.
 *
 * Jamie is a Socratic CS tutor that responds in the context of the
 * student's currently active data structure and trace state.
 */

import { DataStructureType } from './dataStructure';

export type ChatRole = 'user' | 'jamie';

export type ChatMessage = {
  id:           string;
  role:         ChatRole;
  content:      string;
  timestamp:    number;
  isStreaming?: boolean; // true while the assistant message is still arriving
  error?:       boolean; // true if this message is an error notification
};

/**
 * JamieContext — injected into every chat API request so Jamie can give
 * contextually relevant Socratic guidance based on what is happening in the
 * visualiser at the moment the student sends a message.
 */
export type JamieContext = {
  dataStructure:     DataStructureType;
  codeMode:          string;
  currentStepAction: string | null;
  currentNodeValue:  string | null;
  traceStepNumber:   number | null;
  totalSteps:        number | null;
  isTracing:         boolean;
};

/** Builds a fresh JamieContext with all nulls — used as the default. */
export function emptyJamieContext(dataStructure: DataStructureType = 'binaryTree'): JamieContext {
  return {
    dataStructure,
    codeMode:          'csharp',
    currentStepAction: null,
    currentNodeValue:  null,
    traceStepNumber:   null,
    totalSteps:        null,
    isTracing:         false,
  };
}

/** API payload sent to POST /api/chat */
export type ChatRequest = {
  messages: Array<{ role: ChatRole; content: string }>;
  context:  JamieContext;
};

/** API response from POST /api/chat (non-streaming) */
export type ChatResponse = {
  reply:     string;
  provider:  'anthropic' | 'ollama';
  streaming: boolean;
};
