/**
 * traceStack.ts — Trace step generation for push and pop operations.
 *
 * Generates TraceStep[] arrays that model the execution of push() and pop()
 * with variable tracking, overflow/underflow checks, and detailed action steps.
 *
 * Follows the same pattern as traceCountLeaves.ts for consistency.
 */

import { TraceStep } from '../types/trace';
import { StackState, StackItem } from '../types/stack';
import { stackPush, stackPop, isStackFull, isStackEmpty } from './stackUtils';

/**
 * Generate trace steps for a push(value) operation.
 *
 * Shows: enter → check full → [overflow error OR increment top, store value, complete]
 */
export function generatePushTrace(state: StackState, value: string): TraceStep[] {
  const steps: TraceStep[] = [];
  let stepNum = 0;

  // Highlight line mappings for push operation
  const LINES = {
    ENTER: [1],
    CHECK_FULL: [3],
    OVERFLOW: [4],
    INCREMENT: [6],
    STORE: [7],
    COMPLETE: [8],
  };

  const currentTop = state.items.length - 1;

  // Step 1: Enter push(value)
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: `push(${value})`,
    currentNodeId: null,
    currentNodeValue: null,
    action: `Enter push(${value})`,
    variables: { value, top: currentTop },
    highlightLines: LINES.ENTER,
    dsType: 'stack',
  });

  // Step 2: Check if stack is full
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: `push(${value})`,
    currentNodeId: null,
    currentNodeValue: null,
    action: 'Check if stack is full',
    variables: { top: currentTop, maxSize: state.maxSize },
    highlightLines: LINES.CHECK_FULL,
    dsType: 'stack',
  });

  // If full, record overflow error and return
  if (isStackFull(state)) {
    steps.push({
      stepNumber: stepNum++,
      callDepth: 0,
      functionCall: `push(${value})`,
      currentNodeId: null,
      currentNodeValue: null,
      action: 'Stack overflow — push aborted',
      variables: { top: currentTop, maxSize: state.maxSize },
      returnValue: null,
      highlightLines: LINES.OVERFLOW,
      dsType: 'stack',
    });
    return steps;
  }

  // Step 3: Increment top pointer (not full, so we proceed)
  const newTop = state.items.length;
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: `push(${value})`,
    currentNodeId: null,
    currentNodeValue: null,
    action: 'Increment top pointer',
    variables: { newTop },
    highlightLines: LINES.INCREMENT,
    dsType: 'stack',
  });

  // Step 4: Assign value to top
  // Simulate the actual push to get the new item ID
  let newState: StackState;
  try {
    newState = stackPush(state, value);
  } catch {
    // Should not reach here since we checked for full above
    steps.push({
      stepNumber: stepNum++,
      callDepth: 0,
      functionCall: `push(${value})`,
      currentNodeId: null,
      currentNodeValue: null,
      action: 'Error: could not push',
      variables: { value },
      returnValue: null,
      highlightLines: LINES.OVERFLOW,
      dsType: 'stack',
    });
    return steps;
  }

  const newItem = newState.items[newState.items.length - 1];
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: `push(${value})`,
    currentNodeId: newItem.id,
    currentNodeValue: newItem.value,
    action: `Assign value to stack position ${newTop}`,
    variables: { value, position: newTop },
    highlightLines: LINES.STORE,
    dsType: 'stack',
  });

  // Step 5: Push complete
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: `push(${value})`,
    currentNodeId: newItem.id,
    currentNodeValue: newItem.value,
    action: `Push complete`,
    variables: { top: newTop, value },
    returnValue: null,
    highlightLines: LINES.COMPLETE,
    dsType: 'stack',
  });

  return steps;
}

/**
 * Generate trace steps for a pop() operation.
 *
 * Shows: enter → check empty → [underflow error OR read top, decrement, complete]
 */
export function generatePopTrace(state: StackState): TraceStep[] {
  const steps: TraceStep[] = [];
  let stepNum = 0;

  // Highlight line mappings for pop operation
  const LINES = {
    ENTER: [1],
    CHECK_EMPTY: [3],
    UNDERFLOW: [4],
    READ: [6],
    DECREMENT: [7],
    COMPLETE: [8],
  };

  const currentTop = state.items.length - 1;

  // Step 1: Enter pop()
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: 'pop()',
    currentNodeId: null,
    currentNodeValue: null,
    action: 'Enter pop()',
    variables: { top: currentTop },
    highlightLines: LINES.ENTER,
    dsType: 'stack',
  });

  // Step 2: Check if stack is empty
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: 'pop()',
    currentNodeId: null,
    currentNodeValue: null,
    action: 'Check if stack is empty',
    variables: { isEmpty: isStackEmpty(state) ? 1 : 0 },
    highlightLines: LINES.CHECK_EMPTY,
    dsType: 'stack',
  });

  // If empty, record underflow error and return
  if (isStackEmpty(state)) {
    steps.push({
      stepNumber: stepNum++,
      callDepth: 0,
      functionCall: 'pop()',
      currentNodeId: null,
      currentNodeValue: null,
      action: 'Stack underflow — pop aborted',
      variables: {},
      returnValue: null,
      highlightLines: LINES.UNDERFLOW,
      dsType: 'stack',
    });
    return steps;
  }

  // Step 3: Get top item (read)
  const topItem = state.items[state.items.length - 1];
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: 'pop()',
    currentNodeId: topItem.id,
    currentNodeValue: topItem.value,
    action: `Get top item value`,
    variables: { poppedValue: topItem.value },
    highlightLines: LINES.READ,
    dsType: 'stack',
  });

  // Step 4: Decrement top pointer
  const newTop = currentTop - 1;
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: 'pop()',
    currentNodeId: topItem.id,
    currentNodeValue: topItem.value,
    action: 'Decrement top pointer',
    variables: { newTop },
    highlightLines: LINES.DECREMENT,
    dsType: 'stack',
  });

  // Step 5: Pop complete
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: 'pop()',
    currentNodeId: topItem.id,
    currentNodeValue: topItem.value,
    action: 'Pop complete',
    variables: { poppedValue: topItem.value },
    returnValue: null,
    highlightLines: LINES.COMPLETE,
    dsType: 'stack',
  });

  return steps;
}
