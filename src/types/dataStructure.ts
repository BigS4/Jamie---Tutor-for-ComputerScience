/**
 * dataStructure.ts — Master type for all supported data structure modules.
 *
 * DataStructureType is the single source of truth for which module is active.
 * All layout-level conditional rendering keys off this type.
 */

export type DataStructureType = 'binaryTree' | 'stack' | 'queue' | 'linkedList';

export const DATA_STRUCTURE_LABELS: Record<DataStructureType, string> = {
  binaryTree:  'Binary Tree',
  stack:       'Stack',
  queue:       'Queue',
  linkedList:  'Linked List',
};

export const DATA_STRUCTURE_ICONS: Record<DataStructureType, string> = {
  binaryTree:  '🌳',
  stack:       '📚',
  queue:       '🔄',
  linkedList:  '🔗',
};

export const DATA_STRUCTURE_DESCRIPTIONS: Record<DataStructureType, string> = {
  binaryTree:  'Trace CountLeaves recursively through a binary tree',
  stack:       'Visualise Push and Pop operations step by step',
  queue:       'Visualise Enqueue and Dequeue operations step by step',
  linkedList:  'Trace node traversal and insertion in a linked list',
};

/** All DS types in display order for the selector. */
export const DS_ORDER: DataStructureType[] = ['binaryTree', 'stack', 'queue', 'linkedList'];
