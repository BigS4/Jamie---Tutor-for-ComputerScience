/**
 * stackCodeSnippets.ts — Code snippets for push and pop operations.
 *
 * Provides pseudocode, C#, and Java implementations of stack push/pop
 * with parallel line numbering for trace highlighting.
 */

import { CodeMode } from '../types/tree';

export type CodeLine = {
  lineNumber: number;
  text: string;
  indent: number;
};

/**
 * Push and pop operations in C#, Java, and pseudocode.
 * Line numbers match the trace step highlighting.
 */
export const STACK_CODE_SNIPPETS: Record<'push' | 'pop', Record<CodeMode, CodeLine[]>> = {
  push: {
    csharp: [
      { lineNumber: 1, text: 'public void Push(T value)', indent: 0 },
      { lineNumber: 2, text: '{', indent: 0 },
      { lineNumber: 3, text: 'if (top == maxSize - 1)', indent: 1 },
      { lineNumber: 4, text: 'throw new StackOverflowException("Stack is full");', indent: 2 },
      { lineNumber: 5, text: '', indent: 0 },
      { lineNumber: 6, text: 'top++;', indent: 1 },
      { lineNumber: 7, text: 'data[top] = value;', indent: 1 },
      { lineNumber: 8, text: '}', indent: 0 },
    ],
    java: [
      { lineNumber: 1, text: 'public void push(T value) {', indent: 0 },
      { lineNumber: 2, text: 'if (top == maxSize - 1) {', indent: 1 },
      { lineNumber: 3, text: 'throw new StackOverflowException("Stack is full");', indent: 2 },
      { lineNumber: 4, text: '}', indent: 1 },
      { lineNumber: 5, text: '', indent: 0 },
      { lineNumber: 6, text: 'top++;', indent: 1 },
      { lineNumber: 7, text: 'data[top] = value;', indent: 1 },
      { lineNumber: 8, text: '}', indent: 0 },
    ],
    pseudocode: [
      { lineNumber: 1, text: 'Push(value):', indent: 0 },
      { lineNumber: 2, text: '', indent: 0 },
      { lineNumber: 3, text: 'if top equals maxSize - 1:', indent: 1 },
      { lineNumber: 4, text: '    throw StackOverflow', indent: 2 },
      { lineNumber: 5, text: '', indent: 0 },
      { lineNumber: 6, text: 'top = top + 1', indent: 1 },
      { lineNumber: 7, text: 'data[top] = value', indent: 1 },
      { lineNumber: 8, text: 'return', indent: 1 },
    ],
  },
  pop: {
    csharp: [
      { lineNumber: 1, text: 'public T Pop()', indent: 0 },
      { lineNumber: 2, text: '{', indent: 0 },
      { lineNumber: 3, text: 'if (top == -1)', indent: 1 },
      { lineNumber: 4, text: 'throw new InvalidOperationException("Stack is empty");', indent: 2 },
      { lineNumber: 5, text: '', indent: 0 },
      { lineNumber: 6, text: 'T value = data[top];', indent: 1 },
      { lineNumber: 7, text: 'top--;', indent: 1 },
      { lineNumber: 8, text: 'return value;', indent: 1 },
      { lineNumber: 9, text: '}', indent: 0 },
    ],
    java: [
      { lineNumber: 1, text: 'public T pop() {', indent: 0 },
      { lineNumber: 2, text: 'if (top == -1) {', indent: 1 },
      { lineNumber: 3, text: 'throw new EmptyStackException("Stack is empty");', indent: 2 },
      { lineNumber: 4, text: '}', indent: 1 },
      { lineNumber: 5, text: '', indent: 0 },
      { lineNumber: 6, text: 'T value = data[top];', indent: 1 },
      { lineNumber: 7, text: 'top--;', indent: 1 },
      { lineNumber: 8, text: 'return value;', indent: 1 },
      { lineNumber: 9, text: '}', indent: 0 },
    ],
    pseudocode: [
      { lineNumber: 1, text: 'Pop():', indent: 0 },
      { lineNumber: 2, text: '', indent: 0 },
      { lineNumber: 3, text: 'if top equals -1:', indent: 1 },
      { lineNumber: 4, text: '    throw StackUnderflow', indent: 2 },
      { lineNumber: 5, text: '', indent: 0 },
      { lineNumber: 6, text: 'value = data[top]', indent: 1 },
      { lineNumber: 7, text: 'top = top - 1', indent: 1 },
      { lineNumber: 8, text: 'return value', indent: 1 },
    ],
  },
};

/**
 * Sample questions for stack trace operations, by code mode.
 */
export const STACK_SAMPLE_QUESTIONS: Record<CodeMode, string> = {
  csharp: `Trace the execution of the push and pop operations on your stack.

For each operation, step through:
1. Check if the operation is valid (not full for push, not empty for pop)
2. Modify the top pointer
3. Store or retrieve the value
4. Return or raise an exception

What happens when you push to a full stack or pop from an empty stack?`,
  java: `Trace the execution of the push and pop operations on your stack.

For each operation, step through:
1. Check if the operation is valid (not full for push, not empty for pop)
2. Modify the top pointer
3. Store or retrieve the value
4. Return or throw an exception

What happens when you push to a full stack or pop from an empty stack?`,
  pseudocode: `עקוב אחר ביצוע פעולות ה-push וה-pop בערימה שלך.

עבור כל פעולה, צעד דרך:
1. בדוק אם הפעולה תקפה (לא מלא עבור push, לא ריק עבור pop)
2. שנה את מצביע הקודקוד
3. אחסן או אחזר את הערך
4. החזר או זרוק חריגה

מה קורה כשאתה דוחף לערימה מלאה או שולף מערימה ריקה?`,
};
