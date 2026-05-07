/**
 * stack.ts — State types for the Stack data structure module.
 *
 * Models an array-based stack of fixed max capacity.
 * Items are stored bottom-to-top; index 0 = bottom.
 */

export type StackItem = {
  id:    string;
  value: string;
  index: number; // 0 = bottom of stack
};

export type StackState = {
  items:      StackItem[];
  maxSize:    number;
  /** Index of the currently highlighted item during a trace step (-1 = none). */
  activeIndex: number;
};

export type StackOperation = 'push' | 'pop' | 'peek';

export const DEFAULT_STACK_MAX_SIZE = 8;

/** Returns a fresh empty stack state. */
export function emptyStackState(maxSize = DEFAULT_STACK_MAX_SIZE): StackState {
  return { items: [], maxSize, activeIndex: -1 };
}
