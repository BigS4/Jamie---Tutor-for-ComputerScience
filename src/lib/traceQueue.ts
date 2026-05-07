/**
 * traceQueue.ts — Trace step generation for enqueue and dequeue operations.
 *
 * Generates TraceStep[] arrays that model the execution of enqueue() and dequeue()
 * with variable tracking, overflow/underflow checks, and detailed action steps.
 *
 * Follows the same pattern as traceStack.ts for consistency.
 */

import { TraceStep } from '../types/trace';
import { QueueState } from '../types/queue';
import { queueEnqueue, queueDequeue, isQueueFull, isQueueEmpty } from './queueUtils';

/**
 * Generate trace steps for an enqueue(value) operation.
 *
 * Shows: enter → check full → [overflow error OR add to rear, increment rear, complete]
 */
export function generateEnqueueTrace(state: QueueState, value: string): TraceStep[] {
  const steps: TraceStep[] = [];
  let stepNum = 0;

  // Highlight line mappings for enqueue operation
  const LINES = {
    ENTER: [1],
    CHECK_FULL: [3],
    OVERFLOW: [4],
    ADD_REAR: [6],
    INCREMENT: [7],
    COMPLETE: [8],
  };

  const currentRear = state.items.length - 1;

  // Step 1: Enter enqueue(value)
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: `enqueue(${value})`,
    currentNodeId: null,
    currentNodeValue: null,
    action: `Enter enqueue(${value})`,
    variables: { value, rear: currentRear },
    highlightLines: LINES.ENTER,
    dsType: 'queue',
  });

  // Step 2: Check if queue is full
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: `enqueue(${value})`,
    currentNodeId: null,
    currentNodeValue: null,
    action: 'Check if queue is full',
    variables: { size: state.items.length, maxSize: state.maxSize },
    highlightLines: LINES.CHECK_FULL,
    dsType: 'queue',
  });

  // If full, record overflow error and return
  if (isQueueFull(state)) {
    steps.push({
      stepNumber: stepNum++,
      callDepth: 0,
      functionCall: `enqueue(${value})`,
      currentNodeId: null,
      currentNodeValue: null,
      action: 'Queue overflow — enqueue aborted',
      variables: { size: state.items.length, maxSize: state.maxSize },
      returnValue: null,
      highlightLines: LINES.OVERFLOW,
      dsType: 'queue',
    });
    return steps;
  }

  // Step 3: Add to rear (not full, so we proceed)
  // Simulate the actual enqueue to get the new item ID
  let newState: QueueState;
  try {
    newState = queueEnqueue(state, value);
  } catch {
    // Should not reach here since we checked for full above
    steps.push({
      stepNumber: stepNum++,
      callDepth: 0,
      functionCall: `enqueue(${value})`,
      currentNodeId: null,
      currentNodeValue: null,
      action: 'Error: could not enqueue',
      variables: { value },
      returnValue: null,
      highlightLines: LINES.OVERFLOW,
      dsType: 'queue',
    });
    return steps;
  }

  const newItem = newState.items[newState.items.length - 1];
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: `enqueue(${value})`,
    currentNodeId: newItem.id,
    currentNodeValue: newItem.value,
    action: `Add to rear`,
    variables: { value, position: newState.items.length - 1 },
    highlightLines: LINES.ADD_REAR,
    dsType: 'queue',
  });

  // Step 4: Increment rear pointer
  const newRear = newState.items.length;
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: `enqueue(${value})`,
    currentNodeId: newItem.id,
    currentNodeValue: newItem.value,
    action: 'Increment rear pointer',
    variables: { newRear },
    highlightLines: LINES.INCREMENT,
    dsType: 'queue',
  });

  // Step 5: Enqueue complete
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: `enqueue(${value})`,
    currentNodeId: newItem.id,
    currentNodeValue: newItem.value,
    action: `Enqueue complete`,
    variables: { size: newState.items.length, value },
    returnValue: null,
    highlightLines: LINES.COMPLETE,
    dsType: 'queue',
  });

  return steps;
}

/**
 * Generate trace steps for a dequeue() operation.
 *
 * Shows: enter → check empty → [underflow error OR read front, remove, decrement, complete]
 */
export function generateDequeueTrace(state: QueueState): TraceStep[] {
  const steps: TraceStep[] = [];
  let stepNum = 0;

  // Highlight line mappings for dequeue operation
  const LINES = {
    ENTER: [1],
    CHECK_EMPTY: [3],
    UNDERFLOW: [4],
    READ: [6],
    REMOVE: [7],
    DECREMENT: [8],
    COMPLETE: [9],
  };

  // Step 1: Enter dequeue()
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: 'dequeue()',
    currentNodeId: null,
    currentNodeValue: null,
    action: 'Enter dequeue()',
    variables: { front: 0, size: state.items.length },
    highlightLines: LINES.ENTER,
    dsType: 'queue',
  });

  // Step 2: Check if queue is empty
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: 'dequeue()',
    currentNodeId: null,
    currentNodeValue: null,
    action: 'Check if queue is empty',
    variables: { isEmpty: isQueueEmpty(state) ? 1 : 0 },
    highlightLines: LINES.CHECK_EMPTY,
    dsType: 'queue',
  });

  // If empty, record underflow error and return
  if (isQueueEmpty(state)) {
    steps.push({
      stepNumber: stepNum++,
      callDepth: 0,
      functionCall: 'dequeue()',
      currentNodeId: null,
      currentNodeValue: null,
      action: 'Queue underflow — dequeue aborted',
      variables: {},
      returnValue: null,
      highlightLines: LINES.UNDERFLOW,
      dsType: 'queue',
    });
    return steps;
  }

  // Step 3: Read front item value
  const frontItem = state.items[0];
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: 'dequeue()',
    currentNodeId: frontItem.id,
    currentNodeValue: frontItem.value,
    action: `Read front item value`,
    variables: { frontValue: frontItem.value },
    highlightLines: LINES.READ,
    dsType: 'queue',
  });

  // Step 4: Remove front item, shift queue
  const removedValue = frontItem.value;
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: 'dequeue()',
    currentNodeId: frontItem.id,
    currentNodeValue: frontItem.value,
    action: 'Remove front, shift queue',
    variables: { removedValue },
    highlightLines: LINES.REMOVE,
    dsType: 'queue',
  });

  // Step 5: Decrement size (update pointers)
  const newSize = state.items.length - 1;
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: 'dequeue()',
    currentNodeId: frontItem.id,
    currentNodeValue: frontItem.value,
    action: 'Decrement size',
    variables: { newSize },
    highlightLines: LINES.DECREMENT,
    dsType: 'queue',
  });

  // Step 6: Dequeue complete
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: 'dequeue()',
    currentNodeId: frontItem.id,
    currentNodeValue: frontItem.value,
    action: 'Dequeue complete',
    variables: { dequeuedValue: removedValue },
    returnValue: null,
    highlightLines: LINES.COMPLETE,
    dsType: 'queue',
  });

  return steps;
}
