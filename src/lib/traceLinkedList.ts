/**
 * traceLinkedList.ts — Trace step generation for Linked List operations.
 *
 * Generates detailed TraceStep arrays for CountNodes (traversal) and Search operations,
 * following the pattern established by traceCountLeaves.ts.
 */

import { LinkedListState } from '../types/linkedList';
import { TraceStep } from '../types/trace';
import { traverseList } from './linkedListUtils';

/**
 * Generate trace steps for a CountNodes traversal operation.
 *
 * Traces the pointer chain from head to null, counting nodes along the way.
 */
export function generateCountNodesTrace(state: LinkedListState): TraceStep[] {
  const steps: TraceStep[] = [];
  let stepNum = 0;

  const LINES = {
    ENTER: [1],
    INIT: [2, 3],
    LOOP_CHECK: [4],
    VISIT_BODY: [5],
    INCREMENT: [6],
    MOVE_POINTER: [7],
    RETURN: [9],
  };

  function getNodeLabel(nodeId: string | null): string {
    if (nodeId === null) return 'null';
    return state.nodes[nodeId]?.value ?? '?';
  }

  // Step 1: Enter function
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: 'CountNodes(head)',
    currentNodeId: null,
    currentNodeValue: null,
    action: 'Enter CountNodes(head)',
    variables: { current: 'head', count: 0 },
    highlightLines: LINES.ENTER,
    dsType: 'linkedList',
  });

  // Step 2: Initialize variables
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: 'CountNodes(head)',
    currentNodeId: null,
    currentNodeValue: null,
    action: 'Initialize: current = head, count = 0',
    variables: { current: getNodeLabel(state.headId), count: 0 },
    highlightLines: LINES.INIT,
    dsType: 'linkedList',
  });

  // Get the ordered list of node IDs
  const nodeIds = traverseList(state);

  if (nodeIds.length === 0) {
    // Empty list case
    steps.push({
      stepNumber: stepNum++,
      callDepth: 0,
      functionCall: 'CountNodes(head)',
      currentNodeId: null,
      currentNodeValue: null,
      action: 'Check: current is null (empty list)',
      variables: { current: 'null', count: 0 },
      highlightLines: LINES.LOOP_CHECK,
      dsType: 'linkedList',
    });

    steps.push({
      stepNumber: stepNum++,
      callDepth: 0,
      functionCall: 'CountNodes(head)',
      currentNodeId: null,
      currentNodeValue: null,
      action: 'Loop exits. Return count = 0',
      variables: { count: 0 },
      returnValue: 0,
      highlightLines: LINES.RETURN,
      dsType: 'linkedList',
    });

    return steps;
  }

  // Iterate through all nodes
  let count = 0;
  for (let i = 0; i < nodeIds.length; i++) {
    const nodeId = nodeIds[i];
    const node = state.nodes[nodeId];
    if (!node) continue;

    // Check loop condition
    steps.push({
      stepNumber: stepNum++,
      callDepth: 0,
      functionCall: 'CountNodes(head)',
      currentNodeId: nodeId,
      currentNodeValue: node.value,
      action: `Check: current is not null (current = ${node.value})`,
      variables: { current: node.value, count },
      highlightLines: LINES.LOOP_CHECK,
      dsType: 'linkedList',
    });

    // Visit node
    steps.push({
      stepNumber: stepNum++,
      callDepth: 0,
      functionCall: 'CountNodes(head)',
      currentNodeId: nodeId,
      currentNodeValue: node.value,
      action: `Visit node [${node.value}]`,
      variables: { current: node.value, count },
      highlightLines: LINES.VISIT_BODY,
      dsType: 'linkedList',
    });

    // Increment count
    count += 1;
    steps.push({
      stepNumber: stepNum++,
      callDepth: 0,
      functionCall: 'CountNodes(head)',
      currentNodeId: nodeId,
      currentNodeValue: node.value,
      action: 'Increment count',
      variables: { current: node.value, count },
      highlightLines: LINES.INCREMENT,
      dsType: 'linkedList',
    });

    // Move to next
    const nextNodeId = node.nextId;
    steps.push({
      stepNumber: stepNum++,
      callDepth: 0,
      functionCall: 'CountNodes(head)',
      currentNodeId: nodeId,
      currentNodeValue: node.value,
      action: `Move current to next pointer: ${getNodeLabel(nextNodeId)}`,
      variables: { current: getNodeLabel(nextNodeId), count },
      highlightLines: LINES.MOVE_POINTER,
      dsType: 'linkedList',
    });
  }

  // Final check (current is null)
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: 'CountNodes(head)',
    currentNodeId: null,
    currentNodeValue: null,
    action: 'Check: current is null (reached end)',
    variables: { current: 'null', count },
    highlightLines: LINES.LOOP_CHECK,
    dsType: 'linkedList',
  });

  // Return
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: 'CountNodes(head)',
    currentNodeId: null,
    currentNodeValue: null,
    action: `Loop exits. Return count = ${count}`,
    variables: { count },
    returnValue: count,
    highlightLines: LINES.RETURN,
    dsType: 'linkedList',
  });

  return steps;
}

/**
 * Generate trace steps for a Search operation.
 *
 * Traverses the list looking for a target value, returning steps showing
 * each node visited and whether it matches.
 */
export function generateSearchTrace(state: LinkedListState, target: string): TraceStep[] {
  const steps: TraceStep[] = [];
  let stepNum = 0;

  const LINES = {
    ENTER: [1],
    INIT: [2],
    LOOP_CHECK: [3],
    VALUE_CHECK: [5],
    FOUND: [6],
    MOVE_POINTER: [7],
    NOT_FOUND: [9],
  };

  function getNodeLabel(nodeId: string | null): string {
    if (nodeId === null) return 'null';
    return state.nodes[nodeId]?.value ?? '?';
  }

  // Step 1: Enter
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: `Search(head, "${target}")`,
    currentNodeId: null,
    currentNodeValue: null,
    action: `Enter Search(head, "${target}")`,
    variables: { current: 'head', target },
    highlightLines: LINES.ENTER,
    dsType: 'linkedList',
  });

  // Step 2: Initialize
  steps.push({
    stepNumber: stepNum++,
    callDepth: 0,
    functionCall: `Search(head, "${target}")`,
    currentNodeId: null,
    currentNodeValue: null,
    action: 'Initialize: current = head',
    variables: { current: getNodeLabel(state.headId), target },
    highlightLines: LINES.INIT,
    dsType: 'linkedList',
  });

  const nodeIds = traverseList(state);

  if (nodeIds.length === 0) {
    // Empty list
    steps.push({
      stepNumber: stepNum++,
      callDepth: 0,
      functionCall: `Search(head, "${target}")`,
      currentNodeId: null,
      currentNodeValue: null,
      action: 'Check: current is null (empty list)',
      variables: { current: 'null', target },
      highlightLines: LINES.LOOP_CHECK,
      dsType: 'linkedList',
    });

    steps.push({
      stepNumber: stepNum++,
      callDepth: 0,
      functionCall: `Search(head, "${target}")`,
      currentNodeId: null,
      currentNodeValue: null,
      action: `Value not found. Return null`,
      variables: { target },
      returnValue: null,
      highlightLines: LINES.NOT_FOUND,
      dsType: 'linkedList',
    });

    return steps;
  }

  // Search through nodes
  let found = false;
  let foundNodeId: string | null = null;

  for (const nodeId of nodeIds) {
    const node = state.nodes[nodeId];
    if (!node) continue;

    // Check loop condition
    steps.push({
      stepNumber: stepNum++,
      callDepth: 0,
      functionCall: `Search(head, "${target}")`,
      currentNodeId: nodeId,
      currentNodeValue: node.value,
      action: `Check: current is not null (current = ${node.value})`,
      variables: { current: node.value, target },
      highlightLines: LINES.LOOP_CHECK,
      dsType: 'linkedList',
    });

    // Check if value matches
    const matches = node.value === target;
    steps.push({
      stepNumber: stepNum++,
      callDepth: 0,
      functionCall: `Search(head, "${target}")`,
      currentNodeId: nodeId,
      currentNodeValue: node.value,
      action: matches
        ? `Check value: ${node.value} === ${target} ✓ (found!)`
        : `Check value: ${node.value} !== ${target}`,
      variables: { current: node.value, target, match: matches ? 'yes' : 'no' },
      highlightLines: LINES.VALUE_CHECK,
      dsType: 'linkedList',
    });

    if (matches) {
      // Found
      steps.push({
        stepNumber: stepNum++,
        callDepth: 0,
        functionCall: `Search(head, "${target}")`,
        currentNodeId: nodeId,
        currentNodeValue: node.value,
        action: `Found! Return node [${node.value}]`,
        variables: { target, result: node.value },
        returnValue: null,
        highlightLines: LINES.FOUND,
        dsType: 'linkedList',
      });

      found = true;
      foundNodeId = nodeId;
      break;
    }

    // Move to next
    const nextNodeId = node.nextId;
    steps.push({
      stepNumber: stepNum++,
      callDepth: 0,
      functionCall: `Search(head, "${target}")`,
      currentNodeId: nodeId,
      currentNodeValue: node.value,
      action: `Value doesn't match. Move current to next: ${getNodeLabel(nextNodeId)}`,
      variables: { current: getNodeLabel(nextNodeId), target },
      highlightLines: LINES.MOVE_POINTER,
      dsType: 'linkedList',
    });
  }

  // If not found, show the final null check and return null
  if (!found) {
    steps.push({
      stepNumber: stepNum++,
      callDepth: 0,
      functionCall: `Search(head, "${target}")`,
      currentNodeId: null,
      currentNodeValue: null,
      action: 'Check: current is null (reached end without finding)',
      variables: { current: 'null', target },
      highlightLines: LINES.LOOP_CHECK,
      dsType: 'linkedList',
    });

    steps.push({
      stepNumber: stepNum++,
      callDepth: 0,
      functionCall: `Search(head, "${target}")`,
      currentNodeId: null,
      currentNodeValue: null,
      action: `Value not found. Return null`,
      variables: { target },
      returnValue: null,
      highlightLines: LINES.NOT_FOUND,
      dsType: 'linkedList',
    });
  }

  return steps;
}
