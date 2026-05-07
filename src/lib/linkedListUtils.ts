/**
 * linkedListUtils.ts — Utility functions for Linked List state management and layout.
 *
 * Provides node creation, layout computation, and insertion/deletion/traversal operations.
 */

import { ListNode, LinkedListState } from '../types/linkedList';

/**
 * Generate a unique node ID using a timestamp + random suffix.
 */
export function createListNodeId(): string {
  return `node_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Compute horizontal layout for linked list nodes.
 * Nodes are positioned left-to-right at y=80, with 130px spacing starting at x=60.
 *
 * @param state Current linked list state (may have nodes without x/y set)
 * @returns New state with updated x/y coordinates for all nodes
 */
export function computeListLayout(state: LinkedListState): LinkedListState {
  if (!state.headId) {
    return state;
  }

  const updatedNodes: Record<string, ListNode> = {};
  let currentId: string | null = state.headId;
  let xPos = 60;
  const yPos = 80;

  while (currentId !== null) {
    const node = state.nodes[currentId];
    if (!node) break;

    updatedNodes[currentId] = {
      ...node,
      x: xPos,
      y: yPos,
    };

    xPos += 130;
    currentId = node.nextId;
  }

  return {
    ...state,
    nodes: updatedNodes,
  };
}

/**
 * Insert a new node at the head of the list.
 *
 * @param state Current linked list state
 * @param value Value for the new node
 * @returns New state with node inserted at head
 */
export function insertHead(state: LinkedListState, value: string): LinkedListState {
  const newNodeId = createListNodeId();
  const newNode: ListNode = {
    id: newNodeId,
    value,
    nextId: state.headId,
    x: 0,
    y: 0,
  };

  const newState: LinkedListState = {
    ...state,
    nodes: {
      ...state.nodes,
      [newNodeId]: newNode,
    },
    headId: newNodeId,
  };

  return computeListLayout(newState);
}

/**
 * Insert a new node at the tail of the list.
 *
 * @param state Current linked list state
 * @param value Value for the new node
 * @returns New state with node inserted at tail
 */
export function insertTail(state: LinkedListState, value: string): LinkedListState {
  const newNodeId = createListNodeId();
  const newNode: ListNode = {
    id: newNodeId,
    value,
    nextId: null,
    x: 0,
    y: 0,
  };

  // If list is empty, insert as head
  if (!state.headId) {
    const newState: LinkedListState = {
      ...state,
      nodes: {
        [newNodeId]: newNode,
      },
      headId: newNodeId,
    };
    return computeListLayout(newState);
  }

  // Find the tail node
  let currentId: string | null = state.headId;
  let tailId: string | null = null;

  while (currentId !== null) {
    tailId = currentId;
    const node = state.nodes[currentId];
    if (!node) break;
    currentId = node.nextId;
  }

  // Link the tail node to the new node
  const newNodes: Record<string, ListNode> = { ...state.nodes };
  if (tailId && newNodes[tailId]) {
    newNodes[tailId] = {
      ...newNodes[tailId],
      nextId: newNodeId,
    };
  }

  newNodes[newNodeId] = newNode;

  const newState: LinkedListState = {
    ...state,
    nodes: newNodes,
  };

  return computeListLayout(newState);
}

/**
 * Delete a node by its ID, re-linking predecessors.
 * If deleting the head, the next node becomes the new head.
 *
 * @param state Current linked list state
 * @param nodeId ID of the node to delete
 * @returns New state with node deleted and re-linked
 */
export function deleteNode(state: LinkedListState, nodeId: string): LinkedListState {
  const nodeToDelete = state.nodes[nodeId];
  if (!nodeToDelete) {
    return state;
  }

  const newNodes: Record<string, ListNode> = {};
  let newHeadId = state.headId;

  // If deleting head, move head to next
  if (state.headId === nodeId) {
    newHeadId = nodeToDelete.nextId;
  }

  // Copy all nodes except the one being deleted
  Object.entries(state.nodes).forEach(([id, node]) => {
    if (id === nodeId) {
      // Skip the deleted node
      return;
    }

    // If this node points to the deleted node, update it to point to the deleted node's next
    if (node.nextId === nodeId) {
      newNodes[id] = {
        ...node,
        nextId: nodeToDelete.nextId,
      };
    } else {
      newNodes[id] = node;
    }
  });

  const newState: LinkedListState = {
    ...state,
    nodes: newNodes,
    headId: newHeadId,
    selectedNodeId: state.selectedNodeId === nodeId ? null : state.selectedNodeId,
  };

  return computeListLayout(newState);
}

/**
 * Traverse the list and return an ordered array of node IDs from head to null.
 *
 * @param state Current linked list state
 * @returns Array of node IDs in order from head to tail
 */
export function traverseList(state: LinkedListState): string[] {
  const nodeIds: string[] = [];
  let currentId: string | null = state.headId;

  while (currentId !== null) {
    nodeIds.push(currentId);
    const node = state.nodes[currentId];
    if (!node) break;
    currentId = node.nextId;
  }

  return nodeIds;
}

/**
 * Return the total number of nodes in the list.
 *
 * @param state Current linked list state
 * @returns Node count
 */
export function listLength(state: LinkedListState): number {
  return traverseList(state).length;
}
