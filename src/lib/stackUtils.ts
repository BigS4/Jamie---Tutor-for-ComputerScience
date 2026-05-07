/**
 * stackUtils.ts — Core utility functions for Stack operations.
 *
 * Provides push, pop, peek operations on a fixed-capacity array-based stack.
 * Items are stored with indices 0 = bottom, length-1 = top of stack.
 */

import { StackItem, StackState } from '../types/stack';

let itemIdCounter = 0;

/**
 * Generate a unique item ID.
 */
export function createStackItemId(): string {
  return `stack_item_${++itemIdCounter}_${Date.now()}`;
}

/**
 * Push a value onto the stack.
 * Throws if the stack is full.
 * Returns a new StackState with the item added.
 */
export function stackPush(state: StackState, value: string): StackState {
  if (isStackFull(state)) {
    throw new Error('Stack is full — cannot push');
  }

  const newItem: StackItem = {
    id: createStackItemId(),
    value,
    index: state.items.length,
  };

  return {
    ...state,
    items: [...state.items, newItem],
  };
}

/**
 * Pop from the stack.
 * Throws if the stack is empty.
 * Returns { newState, poppedItem } where newState has the top item removed
 * and all remaining item indices are preserved.
 */
export function stackPop(state: StackState): { newState: StackState; poppedItem: StackItem } {
  if (isStackEmpty(state)) {
    throw new Error('Stack is empty — cannot pop');
  }

  const poppedItem = state.items[state.items.length - 1];
  const newItems = state.items.slice(0, -1);

  return {
    newState: {
      ...state,
      items: newItems,
    },
    poppedItem,
  };
}

/**
 * Peek at the top item without modifying state.
 * Returns null if the stack is empty.
 */
export function stackPeek(state: StackState): StackItem | null {
  if (isStackEmpty(state)) {
    return null;
  }
  return state.items[state.items.length - 1];
}

/**
 * Returns whether the stack is at full capacity.
 */
export function isStackFull(state: StackState): boolean {
  return state.items.length >= state.maxSize;
}

/**
 * Returns whether the stack has no items.
 */
export function isStackEmpty(state: StackState): boolean {
  return state.items.length === 0;
}
