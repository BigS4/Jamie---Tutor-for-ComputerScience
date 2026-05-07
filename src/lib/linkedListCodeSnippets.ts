/**
 * linkedListCodeSnippets.ts — Code snippets for Linked List operations.
 *
 * Provides CodeLine arrays for CountNodes and Search in C#, Java, and Pseudocode modes.
 */

import { CodeLine, CodeMode } from '../types/tree';

export const LL_CODE_SNIPPETS: Record<
  'countNodes' | 'search',
  Record<CodeMode, CodeLine[]>
> = {
  countNodes: {
    csharp: [
      { num: 1, code: 'public static int CountNodes(Node<T> head)' },
      { num: 2, code: '{' },
      { num: 3, code: '    int count = 0;' },
      { num: 4, code: '    Node<T> current = head;' },
      { num: 5, code: '    while (current != null)' },
      { num: 6, code: '    {' },
      { num: 7, code: '        count++;' },
      { num: 8, code: '        current = current.Next;' },
      { num: 9, code: '    }' },
      { num: 10, code: '    return count;' },
      { num: 11, code: '}' },
    ],
    java: [
      { num: 1, code: 'public static <T> int countNodes(Node<T> head) {' },
      { num: 2, code: '    int count = 0;' },
      { num: 3, code: '    Node<T> current = head;' },
      { num: 4, code: '    while (current != null) {' },
      { num: 5, code: '        count++;' },
      { num: 6, code: '        current = current.next;' },
      { num: 7, code: '    }' },
      { num: 8, code: '    return count;' },
      { num: 9, code: '}' },
    ],
    pseudocode: [
      { num: 1, code: 'function CountNodes(head)' },
      { num: 2, code: '    count ← 0' },
      { num: 3, code: '    current ← head' },
      { num: 4, code: '    while current ≠ null' },
      { num: 5, code: '        count ← count + 1' },
      { num: 6, code: '        current ← current.next' },
      { num: 7, code: '    end while' },
      { num: 8, code: '    return count' },
      { num: 9, code: 'end function' },
    ],
  },

  search: {
    csharp: [
      { num: 1, code: 'public static Node<T> Search(Node<T> head, T target)' },
      { num: 2, code: '{' },
      { num: 3, code: '    Node<T> current = head;' },
      { num: 4, code: '    while (current != null)' },
      { num: 5, code: '    {' },
      { num: 6, code: '        if (current.Value.Equals(target))' },
      { num: 7, code: '            return current;' },
      { num: 8, code: '        current = current.Next;' },
      { num: 9, code: '    }' },
      { num: 10, code: '    return null;  // Not found' },
      { num: 11, code: '}' },
    ],
    java: [
      { num: 1, code: 'public static <T> Node<T> search(Node<T> head, T target) {' },
      { num: 2, code: '    Node<T> current = head;' },
      { num: 3, code: '    while (current != null) {' },
      { num: 4, code: '        if (current.value.equals(target))' },
      { num: 5, code: '            return current;' },
      { num: 6, code: '        current = current.next;' },
      { num: 7, code: '    }' },
      { num: 8, code: '    return null;  // Not found' },
      { num: 9, code: '}' },
    ],
    pseudocode: [
      { num: 1, code: 'function Search(head, target)' },
      { num: 2, code: '    current ← head' },
      { num: 3, code: '    while current ≠ null' },
      { num: 4, code: '        if current.value = target' },
      { num: 5, code: '            return current' },
      { num: 6, code: '        end if' },
      { num: 7, code: '        current ← current.next' },
      { num: 8, code: '    end while' },
      { num: 9, code: '    return null' },
      { num: 10, code: 'end function' },
    ],
  },
};

export const LL_SAMPLE_QUESTIONS: Record<CodeMode, string> = {
  csharp: 'How many nodes are in the list starting from head?',
  java: 'How many nodes are in the list starting from head?',
  pseudocode: 'How many nodes are in the list starting from head?',
};
