import { TreeNode } from '../types/tree';

let nodeCounter = 0;

export function createNodeId(): string {
  return `node_${++nodeCounter}_${Date.now()}`;
}

export function createNode(value: string): TreeNode {
  return {
    id: createNodeId(),
    value,
    leftId: null,
    rightId: null,
    x: 0,
    y: 0,
  };
}

export function computeLayout(nodes: Record<string, TreeNode>, rootId: string | null): Record<string, TreeNode> {
  if (!rootId || Object.keys(nodes).length === 0) return nodes;

  const updated = { ...nodes };
  const NODE_SPACING = 70;
  const LEVEL_HEIGHT = 90;
  const CANVAS_CENTER_X = 420;
  const TOP_PADDING = 60;

  // In-order traversal to assign x positions
  const inorder: string[] = [];
  function inorderTraverse(nodeId: string | null) {
    if (!nodeId || !updated[nodeId]) return;
    inorderTraverse(updated[nodeId].leftId);
    inorder.push(nodeId);
    inorderTraverse(updated[nodeId].rightId);
  }
  inorderTraverse(rootId);

  const totalWidth = (inorder.length - 1) * NODE_SPACING;
  const startX = CANVAS_CENTER_X - totalWidth / 2;

  inorder.forEach((nodeId, index) => {
    updated[nodeId] = { ...updated[nodeId], x: startX + index * NODE_SPACING };
  });

  // BFS to assign y positions by depth
  const queue: [string, number][] = [[rootId, 0]];
  while (queue.length > 0) {
    const [nodeId, depth] = queue.shift()!;
    if (!updated[nodeId]) continue;
    updated[nodeId] = { ...updated[nodeId], y: TOP_PADDING + depth * LEVEL_HEIGHT };
    if (updated[nodeId].leftId) queue.push([updated[nodeId].leftId!, depth + 1]);
    if (updated[nodeId].rightId) queue.push([updated[nodeId].rightId!, depth + 1]);
  }

  return updated;
}

export function deleteSubtree(
  nodes: Record<string, TreeNode>,
  nodeId: string
): Record<string, TreeNode> {
  const toDelete = new Set<string>();

  function collectDescendants(id: string) {
    if (!nodes[id]) return;
    toDelete.add(id);
    if (nodes[id].leftId) collectDescendants(nodes[id].leftId!);
    if (nodes[id].rightId) collectDescendants(nodes[id].rightId!);
  }

  collectDescendants(nodeId);

  const updated: Record<string, TreeNode> = {};
  Object.keys(nodes).forEach((id) => {
    if (!toDelete.has(id)) {
      updated[id] = {
        ...nodes[id],
        leftId: toDelete.has(nodes[id].leftId ?? '') ? null : nodes[id].leftId,
        rightId: toDelete.has(nodes[id].rightId ?? '') ? null : nodes[id].rightId,
      };
    }
  });

  return updated;
}

export function getLeafIds(nodes: Record<string, TreeNode>): Set<string> {
  const leaves = new Set<string>();
  Object.values(nodes).forEach((node) => {
    if (node.leftId === null && node.rightId === null) {
      leaves.add(node.id);
    }
  });
  return leaves;
}

export function getDepth(nodes: Record<string, TreeNode>, rootId: string | null): number {
  if (!rootId || !nodes[rootId]) return 0;
  const left = getDepth(nodes, nodes[rootId].leftId);
  const right = getDepth(nodes, nodes[rootId].rightId);
  return 1 + Math.max(left, right);
}

export function getCanvasHeight(nodes: Record<string, TreeNode>, rootId: string | null): number {
  const depth = getDepth(nodes, rootId);
  return Math.max(300, depth * 90 + 120);
}
