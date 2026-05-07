import { CodeMode } from '../types/tree';

export type CodeLine = {
  lineNumber: number;
  text: string;
  indent: number;
};

export const CODE_SNIPPETS: Record<CodeMode, CodeLine[]> = {
  csharp: [
    { lineNumber: 1, text: 'public static int CountLeaves(BinNode<int> t)', indent: 0 },
    { lineNumber: 2, text: '{', indent: 0 },
    { lineNumber: 3, text: 'if (t == null)', indent: 1 },
    { lineNumber: 4, text: '    return 0;', indent: 2 },
    { lineNumber: 5, text: '', indent: 0 },
    { lineNumber: 6, text: 'if (t.GetLeft() == null && t.GetRight() == null)', indent: 1 },
    { lineNumber: 7, text: '    return 1;', indent: 2 },
    { lineNumber: 8, text: '', indent: 0 },
    { lineNumber: 9, text: 'return CountLeaves(t.GetLeft()) + CountLeaves(t.GetRight());', indent: 1 },
    { lineNumber: 10, text: '}', indent: 0 },
  ],
  java: [
    { lineNumber: 1, text: 'public static int countLeaves(BinNode<Integer> t) {', indent: 0 },
    { lineNumber: 2, text: 'if (t == null) {', indent: 1 },
    { lineNumber: 3, text: '    return 0;', indent: 2 },
    { lineNumber: 4, text: '}', indent: 1 },
    { lineNumber: 5, text: '', indent: 0 },
    { lineNumber: 6, text: 'if (t.getLeft() == null && t.getRight() == null) {', indent: 1 },
    { lineNumber: 7, text: '    return 1;', indent: 2 },
    { lineNumber: 8, text: '}', indent: 1 },
    { lineNumber: 9, text: '', indent: 0 },
    { lineNumber: 10, text: 'return countLeaves(t.getLeft()) + countLeaves(t.getRight());', indent: 1 },
    { lineNumber: 11, text: '}', indent: 0 },
  ],
  pseudocode: [
    { lineNumber: 1, text: 'CountLeaves(t):', indent: 0 },
    { lineNumber: 2, text: '', indent: 0 },
    { lineNumber: 3, text: 'if t is null:', indent: 1 },
    { lineNumber: 4, text: '    return 0', indent: 2 },
    { lineNumber: 5, text: '', indent: 0 },
    { lineNumber: 6, text: 'if t has no left child and no right child:', indent: 1 },
    { lineNumber: 7, text: '    return 1', indent: 2 },
    { lineNumber: 8, text: '', indent: 0 },
    { lineNumber: 9, text: 'return CountLeaves(t.left) + CountLeaves(t.right)', indent: 1 },
  ],
};

export const SAMPLE_QUESTIONS: Record<CodeMode, string> = {
  csharp: `Given the binary tree below, trace the execution of CountLeaves(root) step by step.

For each recursive call, identify:
1. Which node is currently being examined
2. Whether it is a base case (null or leaf)
3. What value is returned

What is the total number of leaves returned by CountLeaves(root)?`,
  java: `Given the binary tree below, trace the execution of countLeaves(root) step by step.

For each recursive call, identify:
1. Which node is currently being examined
2. Whether it is a base case (null or leaf)
3. What value is returned

What is the total number of leaves returned by countLeaves(root)?`,
  pseudocode: `נתון העץ הבינארי הבא, עקוב אחר ביצוע CountLeaves(root) צעד אחר צעד.

עבור כל קריאה רקורסיבית, זהה:
1. איזה צומת נבדק כעת
2. האם זהו מקרה בסיס (null או עלה)
3. איזה ערך מוחזר

כמה עלים מחזירה CountLeaves(root) עבור העץ הזה?`,
};
