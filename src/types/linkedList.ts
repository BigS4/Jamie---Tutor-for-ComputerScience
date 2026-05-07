/**
 * linkedList.ts — State types for the Linked List data structure module.
 *
 * Models a singly linked list where each node holds a value and a
 * pointer to the next node. x/y are computed layout coordinates for
 * the canvas renderer (horizontal chain layout).
 */

export type ListNode = {
  id:     string;
  value:  string;
  nextId: string | null; // null = end of list
  x:      number;
  y:      number;
};

export type LinkedListState = {
  nodes:      Record<string, ListNode>;
  headId:     string | null;
  /** Node ID currently highlighted during a trace step (null = none). */
  activeNodeId: string | null;
  selectedNodeId: string | null;
};

export type LinkedListOperation = 'traverse' | 'search' | 'insertHead' | 'insertTail';

/** Returns a fresh empty linked list state. */
export function emptyLinkedListState(): LinkedListState {
  return { nodes: {}, headId: null, activeNodeId: null, selectedNodeId: null };
}
