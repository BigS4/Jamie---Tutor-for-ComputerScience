/**
 * queue.ts — State types for the Queue data structure module.
 *
 * Models an array-based FIFO queue of fixed max capacity.
 * Items are stored in logical order: index 0 = front (next to dequeue).
 */

export type QueueItem = {
  id:    string;
  value: string;
  index: number; // 0 = front (FIFO)
};

export type QueueState = {
  items:      QueueItem[];
  maxSize:    number;
  /** Index of the currently highlighted item during a trace step (-1 = none). */
  activeIndex: number;
};

export type QueueOperation = 'enqueue' | 'dequeue' | 'peek';

export const DEFAULT_QUEUE_MAX_SIZE = 8;

/** Returns a fresh empty queue state. */
export function emptyQueueState(maxSize = DEFAULT_QUEUE_MAX_SIZE): QueueState {
  return { items: [], maxSize, activeIndex: -1 };
}
