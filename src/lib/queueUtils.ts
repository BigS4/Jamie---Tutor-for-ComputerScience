/**
 * queueUtils.ts — Core utility functions for Queue operations.
 *
 * Provides enqueue, dequeue, and peek operations on a fixed-capacity array-based queue.
 * Items are stored in logical order: index 0 = front (next to dequeue), index n-1 = rear.
 * After dequeue, items are re-indexed so index 0 remains the front.
 */

import { QueueItem, QueueState } from '../types/queue';

let itemIdCounter = 0;

/**
 * Generate a unique item ID for queue items.
 */
export function createQueueItemId(): string {
  return `queue_item_${++itemIdCounter}_${Date.now()}`;
}

/**
 * Enqueue a value to the rear of the queue.
 * Throws if the queue is full.
 * Returns a new QueueState with the item added.
 */
export function queueEnqueue(state: QueueState, value: string): QueueState {
  if (isQueueFull(state)) {
    throw new Error('Queue is full — cannot enqueue');
  }

  const newItem: QueueItem = {
    id: createQueueItemId(),
    value,
    index: state.items.length,
  };

  return {
    ...state,
    items: [...state.items, newItem],
  };
}

/**
 * Dequeue from the front of the queue.
 * Throws if the queue is empty.
 * Returns { newState, dequeuedItem } where newState has the front item removed
 * and all remaining items are re-indexed so index 0 is always the front.
 */
export function queueDequeue(state: QueueState): { newState: QueueState; dequeuedItem: QueueItem } {
  if (isQueueEmpty(state)) {
    throw new Error('Queue is empty — cannot dequeue');
  }

  const dequeuedItem = state.items[0];
  const remainingItems = state.items.slice(1);

  // Re-index remaining items so front is always at index 0
  const reindexedItems: QueueItem[] = remainingItems.map((item, idx) => ({
    ...item,
    index: idx,
  }));

  return {
    newState: {
      ...state,
      items: reindexedItems,
    },
    dequeuedItem,
  };
}

/**
 * Peek at the front item without modifying state.
 * Returns null if the queue is empty.
 */
export function queueFront(state: QueueState): QueueItem | null {
  if (isQueueEmpty(state)) {
    return null;
  }
  return state.items[0];
}

/**
 * Returns whether the queue is at full capacity.
 */
export function isQueueFull(state: QueueState): boolean {
  return state.items.length >= state.maxSize;
}

/**
 * Returns whether the queue has no items.
 */
export function isQueueEmpty(state: QueueState): boolean {
  return state.items.length === 0;
}
