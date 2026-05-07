/**
 * queueCodeSnippets.ts — Code snippets for Enqueue and Dequeue operations.
 *
 * Provides implementations in C#, Java, and Pseudocode for queue operations.
 */

import { CodeMode } from '../types/tree';
import { CodeLine } from './codeSnippets';

export const QUEUE_CODE_SNIPPETS: Record<'enqueue' | 'dequeue', Record<CodeMode, CodeLine[]>> = {
  enqueue: {
    csharp: [
      { lineNumber: 1, text: 'public void Enqueue(T value)', indent: 0 },
      { lineNumber: 2, text: '{', indent: 0 },
      { lineNumber: 3, text: '    if (size == maxSize)', indent: 1 },
      { lineNumber: 4, text: '        throw new InvalidOperationException("Queue is full");', indent: 2 },
      { lineNumber: 5, text: '', indent: 0 },
      { lineNumber: 6, text: '    data[rear] = value;', indent: 1 },
      { lineNumber: 7, text: '    rear = (rear + 1) % maxSize;', indent: 1 },
      { lineNumber: 8, text: '    size++;', indent: 1 },
      { lineNumber: 9, text: '}', indent: 0 },
    ],
    java: [
      { lineNumber: 1, text: 'public void enqueue(T value) {', indent: 0 },
      { lineNumber: 2, text: '    if (size == maxSize) {', indent: 1 },
      { lineNumber: 3, text: '        throw new IllegalStateException("Queue is full");', indent: 2 },
      { lineNumber: 4, text: '    }', indent: 1 },
      { lineNumber: 5, text: '', indent: 0 },
      { lineNumber: 6, text: '    data[rear] = value;', indent: 1 },
      { lineNumber: 7, text: '    rear = (rear + 1) % maxSize;', indent: 1 },
      { lineNumber: 8, text: '    size++;', indent: 1 },
      { lineNumber: 9, text: '}', indent: 0 },
    ],
    pseudocode: [
      { lineNumber: 1, text: 'Enqueue(value):', indent: 0 },
      { lineNumber: 2, text: '', indent: 0 },
      { lineNumber: 3, text: 'if size equals maxSize:', indent: 1 },
      { lineNumber: 4, text: '    throw "Queue is full"', indent: 2 },
      { lineNumber: 5, text: '', indent: 0 },
      { lineNumber: 6, text: 'data[rear] = value', indent: 1 },
      { lineNumber: 7, text: 'rear = (rear + 1) mod maxSize', indent: 1 },
      { lineNumber: 8, text: 'size = size + 1', indent: 1 },
    ],
  },
  dequeue: {
    csharp: [
      { lineNumber: 1, text: 'public T Dequeue()', indent: 0 },
      { lineNumber: 2, text: '{', indent: 0 },
      { lineNumber: 3, text: '    if (size == 0)', indent: 1 },
      { lineNumber: 4, text: '        throw new InvalidOperationException("Queue is empty");', indent: 2 },
      { lineNumber: 5, text: '', indent: 0 },
      { lineNumber: 6, text: '    T value = data[front];', indent: 1 },
      { lineNumber: 7, text: '    front = (front + 1) % maxSize;', indent: 1 },
      { lineNumber: 8, text: '    size--;', indent: 1 },
      { lineNumber: 9, text: '    return value;', indent: 1 },
      { lineNumber: 10, text: '}', indent: 0 },
    ],
    java: [
      { lineNumber: 1, text: 'public T dequeue() {', indent: 0 },
      { lineNumber: 2, text: '    if (size == 0) {', indent: 1 },
      { lineNumber: 3, text: '        throw new IllegalStateException("Queue is empty");', indent: 2 },
      { lineNumber: 4, text: '    }', indent: 1 },
      { lineNumber: 5, text: '', indent: 0 },
      { lineNumber: 6, text: '    T value = data[front];', indent: 1 },
      { lineNumber: 7, text: '    front = (front + 1) % maxSize;', indent: 1 },
      { lineNumber: 8, text: '    size--;', indent: 1 },
      { lineNumber: 9, text: '    return value;', indent: 1 },
      { lineNumber: 10, text: '}', indent: 0 },
    ],
    pseudocode: [
      { lineNumber: 1, text: 'Dequeue():', indent: 0 },
      { lineNumber: 2, text: '', indent: 0 },
      { lineNumber: 3, text: 'if size equals 0:', indent: 1 },
      { lineNumber: 4, text: '    throw "Queue is empty"', indent: 2 },
      { lineNumber: 5, text: '', indent: 0 },
      { lineNumber: 6, text: 'value = data[front]', indent: 1 },
      { lineNumber: 7, text: 'front = (front + 1) mod maxSize', indent: 1 },
      { lineNumber: 8, text: 'size = size - 1', indent: 1 },
      { lineNumber: 9, text: 'return value', indent: 1 },
    ],
  },
};

export const QUEUE_SAMPLE_QUESTIONS: Record<CodeMode, string> = {
  csharp: `Given the queue below, trace the execution of multiple Enqueue and Dequeue operations step by step.

For each operation, identify:
1. Whether the operation succeeds or fails (underflow/overflow)
2. What item is added to the rear or removed from the front
3. The state of the queue after each operation

What are the final values removed by each Dequeue operation?`,
  java: `Given the queue below, trace the execution of multiple enqueue and dequeue operations step by step.

For each operation, identify:
1. Whether the operation succeeds or fails (underflow/overflow)
2. What item is added to the rear or removed from the front
3. The state of the queue after each operation

What are the final values removed by each dequeue operation?`,
  pseudocode: `נתונה התור הבא, עקוב אחר ביצוע מספר פעולות Enqueue ו-Dequeue צעד אחר צעד.

עבור כל פעולה, זהה:
1. האם הפעולה מצליחה או נכשלת (underflow/overflow)
2. איזה פריט מוסף לחלק האחורי או הוסר מחלק הקדמי
3. מצב התור לאחר כל פעולה

מהם הערכים הסופיים שהוסרו על ידי כל פעולת Dequeue?`,
};
