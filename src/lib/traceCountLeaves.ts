import { TreeNode } from '../types/tree';
import { TraceStep } from '../types/trace';

export function generateCountLeavesTrace(
  nodes: Record<string, TreeNode>,
  rootId: string | null
): TraceStep[] {
  const steps: TraceStep[] = [];
  let stepNum = 0;

  // Highlight line mappings (1-indexed, for C#/Java/pseudo respectively)
  // We'll use a unified set that works semantically
  const LINES = {
    ENTER: [1],
    NULL_CHECK: [3],
    NULL_RETURN: [4],
    LEAF_CHECK: [6],
    LEAF_RETURN: [7],
    RECURSE: [9],
    RETURN_COMBINED: [9],
  };

  function getNodeLabel(nodeId: string | null): string {
    if (nodeId === null) return 'null';
    return nodes[nodeId]?.value ?? '?';
  }

  function getFuncCall(nodeId: string | null): string {
    return `CountLeaves(${getNodeLabel(nodeId)})`;
  }

  function trace(nodeId: string | null, callDepth: number): number {
    const funcCall = getFuncCall(nodeId);

    // Step: Check if null
    if (nodeId === null) {
      steps.push({
        stepNumber: stepNum++,
        callDepth,
        functionCall: 'CountLeaves(null)',
        currentNodeId: null,
        currentNodeValue: null,
        action: 'Check: t is null',
        variables: { t: 'null' },
        highlightLines: LINES.NULL_CHECK,
      });
      steps.push({
        stepNumber: stepNum++,
        callDepth,
        functionCall: 'CountLeaves(null)',
        currentNodeId: null,
        currentNodeValue: null,
        action: 'Base case: t is null → return 0',
        variables: { t: 'null' },
        returnValue: 0,
        highlightLines: LINES.NULL_RETURN,
      });
      return 0;
    }

    const node = nodes[nodeId];

    // Step: Enter node
    steps.push({
      stepNumber: stepNum++,
      callDepth,
      functionCall: funcCall,
      currentNodeId: nodeId,
      currentNodeValue: node.value,
      action: `Enter: t = ${node.value} (not null)`,
      variables: { t: node.value },
      highlightLines: LINES.ENTER,
    });

    // Step: Check if leaf
    const isLeaf = node.leftId === null && node.rightId === null;
    steps.push({
      stepNumber: stepNum++,
      callDepth,
      functionCall: funcCall,
      currentNodeId: nodeId,
      currentNodeValue: node.value,
      action: isLeaf
        ? `Check leaf: no left, no right → is a leaf`
        : `Check leaf: has children → not a leaf`,
      variables: {
        t: node.value,
        left: getNodeLabel(node.leftId),
        right: getNodeLabel(node.rightId),
      },
      highlightLines: LINES.LEAF_CHECK,
    });

    if (isLeaf) {
      steps.push({
        stepNumber: stepNum++,
        callDepth,
        functionCall: funcCall,
        currentNodeId: nodeId,
        currentNodeValue: node.value,
        action: `Base case: leaf node → return 1`,
        variables: { t: node.value },
        returnValue: 1,
        highlightLines: LINES.LEAF_RETURN,
      });
      return 1;
    }

    // Step: Go left
    steps.push({
      stepNumber: stepNum++,
      callDepth,
      functionCall: funcCall,
      currentNodeId: nodeId,
      currentNodeValue: node.value,
      action: `Recurse left: call CountLeaves(${getNodeLabel(node.leftId)})`,
      variables: { t: node.value },
      highlightLines: LINES.RECURSE,
    });
    const leftResult = trace(node.leftId, callDepth + 1);

    // Step: Back from left, go right
    steps.push({
      stepNumber: stepNum++,
      callDepth,
      functionCall: funcCall,
      currentNodeId: nodeId,
      currentNodeValue: node.value,
      action: `Back from left (got ${leftResult}). Recurse right: call CountLeaves(${getNodeLabel(node.rightId)})`,
      variables: { t: node.value, leftResult },
      highlightLines: LINES.RECURSE,
    });
    const rightResult = trace(node.rightId, callDepth + 1);

    // Step: Combine and return
    const total = leftResult + rightResult;
    steps.push({
      stepNumber: stepNum++,
      callDepth,
      functionCall: funcCall,
      currentNodeId: nodeId,
      currentNodeValue: node.value,
      action: `Combine: left(${leftResult}) + right(${rightResult}) = ${total} → return ${total}`,
      variables: { t: node.value, leftResult, rightResult },
      returnValue: total,
      highlightLines: LINES.RETURN_COMBINED,
    });

    return total;
  }

  trace(rootId, 0);
  return steps;
}
