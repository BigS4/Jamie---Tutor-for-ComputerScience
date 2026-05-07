/**
 * hints.ts — Scripted Socratic hint sets for all supported data structures.
 *
 * Each DS has 4 escalating hint levels:
 *  Level 0 — gentle nudge / guiding question
 *  Level 1 — stronger hint pointing to the specific concept
 *  Level 2 — shows the missing reasoning step (still asks them to confirm)
 *  Level 3 — clear, complete explanation
 *
 * These are the zero-latency fallback shown before the LLM responds.
 * If the LLM hint arrives, it replaces the scripted one.
 *
 * Supported data structures:
 *  - binaryTree  (CountLeaves algorithm)
 *  - stack       (push / pop / peek)
 *  - queue       (enqueue / dequeue / front)
 *  - linkedList  (insert / delete / traverse)
 */

export type HintLevel = 0 | 1 | 2 | 3;
export type DataStructureKey = 'binaryTree' | 'stack' | 'queue' | 'linkedList';

export type Hint = {
  level: HintLevel;
  text: string;
  isHebrew?: boolean;
};

// ── Binary Tree (CountLeaves) ─────────────────────────────────────────────────

const BINARY_TREE_HINTS_EN: Hint[] = [
  {
    level: 0,
    text: 'Look at the current node. What does CountLeaves need to check first about any node it receives?',
  },
  {
    level: 1,
    text: 'There are two base cases in CountLeaves. One handles null — what should the function return if t is null? The other handles a leaf — how can you tell if a node is a leaf?',
  },
  {
    level: 2,
    text: 'If the node is not null and not a leaf, CountLeaves calls itself on the left child AND the right child. Focus on just one side at a time. What will CountLeaves return for the left subtree?',
  },
  {
    level: 3,
    text: 'The function works like this: null → return 0; leaf (no children) → return 1; otherwise → return CountLeaves(left) + CountLeaves(right). The total is the sum of leaves found in both subtrees.',
  },
];

const BINARY_TREE_HINTS_HE: Hint[] = [
  {
    level: 0,
    text: 'הסתכל על הצומת הנוכחי. מה CountLeaves צריכה לבדוק ראשית עבור כל צומת שהיא מקבלת?',
    isHebrew: true,
  },
  {
    level: 1,
    text: 'יש שני מקרי בסיס ב-CountLeaves. אחד מטפל ב-null — מה הפונקציה מחזירה אם t הוא null? השני מטפל בעלה — כיצד אפשר לדעת אם צומת הוא עלה?',
    isHebrew: true,
  },
  {
    level: 2,
    text: 'אם הצומת אינו null ואינו עלה, CountLeaves קוראת לעצמה על הבן השמאלי וגם על הבן הימני. התמקד בצד אחד בכל פעם. מה תחזיר CountLeaves עבור תת-העץ השמאלי?',
    isHebrew: true,
  },
  {
    level: 3,
    text: 'הפונקציה עובדת כך: null → החזר 0; עלה (אין ילדים) → החזר 1; אחרת → החזר CountLeaves(שמאל) + CountLeaves(ימין). הסכום הוא מספר העלים בשני תתי-העצים יחד.',
    isHebrew: true,
  },
];

// ── Stack ─────────────────────────────────────────────────────────────────────

const STACK_HINTS_EN: Hint[] = [
  {
    level: 0,
    text: 'Think about where elements are added and removed in a stack. Which end of the stack does every operation touch?',
  },
  {
    level: 1,
    text: 'A stack follows LIFO — Last In, First Out. Push adds to the top. Pop removes from the top. What does the "top" pointer point to right now, before and after this operation?',
  },
  {
    level: 2,
    text: 'When you push a value, the top index increases by 1 and the new value is stored at that position. When you pop, the top index decreases by 1 — the value is not actually deleted, just unreachable. Does that match what you see in the trace?',
  },
  {
    level: 3,
    text: 'Push: top++, then store the value at stack[top]. Pop: save stack[top], then top--. Peek: just read stack[top] without changing top. All three operations are O(1) — constant time — because they only touch one position.',
  },
];

const STACK_HINTS_HE: Hint[] = [
  {
    level: 0,
    text: 'חשוב היכן מתווספים ומוסרים איברים במחסנית. איזה קצה של המחסנית כל פעולה נוגעת?',
    isHebrew: true,
  },
  {
    level: 1,
    text: 'מחסנית עובדת לפי LIFO — האחרון שנכנס הוא הראשון שיוצא. Push מוסיף לראש. Pop מסיר מהראש. לאן מצביע המצביע top כעת, לפני ואחרי הפעולה?',
    isHebrew: true,
  },
  {
    level: 2,
    text: 'כאשר מבצעים push, המשתנה top גדל ב-1 והערך החדש נשמר במיקום הזה. כאשר מבצעים pop, top קטן ב-1 — הערך לא נמחק, הוא פשוט אינו נגיש יותר. האם זה תואם את מה שאתה רואה בעקבות?',
    isHebrew: true,
  },
  {
    level: 3,
    text: 'Push: top++ ואז שמור ערך ב-stack[top]. Pop: שמור את stack[top] ואז top--. Peek: קרא את stack[top] בלי לשנות את top. כל שלוש הפעולות הן O(1) — זמן קבוע — כי הן נוגעות רק בעמדה אחת.',
    isHebrew: true,
  },
];

// ── Queue ─────────────────────────────────────────────────────────────────────

const QUEUE_HINTS_EN: Hint[] = [
  {
    level: 0,
    text: 'Think of a queue like a line of people waiting. Who gets served first — the person who joined first, or the person who joined last?',
  },
  {
    level: 1,
    text: 'A queue follows FIFO — First In, First Out. Enqueue adds at the REAR. Dequeue removes from the FRONT. Right now, which pointer (front or rear) is being updated by this operation?',
  },
  {
    level: 2,
    text: 'In a circular queue, when the rear pointer reaches the end of the array it wraps back to index 0 using modulo arithmetic: rear = (rear + 1) % capacity. This avoids wasting space. Does that explain what you see happening to the rear index?',
  },
  {
    level: 3,
    text: 'Enqueue: store value at queue[rear], then rear = (rear + 1) % capacity. Dequeue: save queue[front], then front = (front + 1) % capacity. The queue is empty when front == rear, and full when (rear + 1) % capacity == front. Both operations are O(1).',
  },
];

const QUEUE_HINTS_HE: Hint[] = [
  {
    level: 0,
    text: 'חשוב על תור כמו שורה של אנשים שמחכים. מי מקבל שירות ראשון — מי שהצטרף ראשון, או מי שהצטרף אחרון?',
    isHebrew: true,
  },
  {
    level: 1,
    text: 'תור עובד לפי FIFO — הראשון שנכנס הוא הראשון שיוצא. Enqueue מוסיף ב-REAR (סוף). Dequeue מסיר מה-FRONT (תחילה). איזה מצביע (front או rear) משתנה בפעולה הזאת?',
    isHebrew: true,
  },
  {
    level: 2,
    text: 'בתור מעגלי, כאשר המצביע rear מגיע לסוף המערך הוא חוזר לאינדקס 0 באמצעות חישוב מודולו: rear = (rear + 1) % capacity. זה מונע בזבוז מקום. האם זה מסביר מה שאתה רואה קורה לאינדקס rear?',
    isHebrew: true,
  },
  {
    level: 3,
    text: 'Enqueue: שמור ערך ב-queue[rear], ואז rear = (rear + 1) % capacity. Dequeue: שמור את queue[front], ואז front = (front + 1) % capacity. התור ריק כאשר front == rear, ומלא כאשר (rear + 1) % capacity == front. שתי הפעולות הן O(1).',
    isHebrew: true,
  },
];

// ── Linked List ───────────────────────────────────────────────────────────────

const LINKED_LIST_HINTS_EN: Hint[] = [
  {
    level: 0,
    text: 'Think about how nodes are connected in a linked list. What does each node store besides its own value?',
  },
  {
    level: 1,
    text: 'Each node holds a value and a "next" pointer to the following node. The last node\'s next pointer is null, marking the end of the list. What does HEAD point to right now, and how does that help you traverse the list?',
  },
  {
    level: 2,
    text: 'To delete or insert a node in the middle, you need to reach the node just BEFORE your target — then update its next pointer to skip over or include the target. What is the current value of the "previous" node\'s next pointer in this step?',
  },
  {
    level: 3,
    text: 'Insert at head: create newNode, set newNode.next = head, then head = newNode. Delete a middle node: walk to prevNode, then set prevNode.next = prevNode.next.next. Traversal is O(n) because you must follow next pointers one by one. Access by index is O(n) — unlike arrays which are O(1).',
  },
];

const LINKED_LIST_HINTS_HE: Hint[] = [
  {
    level: 0,
    text: 'חשוב כיצד צמתים מחוברים ברשימה מקושרת. מה כל צומת שומר מלבד הערך שלו?',
    isHebrew: true,
  },
  {
    level: 1,
    text: 'כל צומת מחזיק ערך ומצביע "next" לצומת הבא. מצביע ה-next של הצומת האחרון הוא null, המסמן את סוף הרשימה. לאן מצביע HEAD כעת, וכיצד זה עוזר לך לעבור על הרשימה?',
    isHebrew: true,
  },
  {
    level: 2,
    text: 'כדי למחוק או להכניס צומת באמצע, עליך להגיע לצומת שנמצא ממש לפני היעד שלך — ואז לעדכן את מצביע ה-next שלו כדי לדלג מעל או לכלול את הצומת. מה הערך הנוכחי של מצביע ה-next של הצומת ה"קודם" בשלב זה?',
    isHebrew: true,
  },
  {
    level: 3,
    text: 'הכנסה לתחילת הרשימה: צור newNode, הגדר newNode.next = head, ואז head = newNode. מחיקת צומת באמצע: הגע ל-prevNode, ואז הגדר prevNode.next = prevNode.next.next. מעבר על הרשימה הוא O(n) כי יש לעקוב אחר מצביעי next אחד אחד. גישה לפי אינדקס היא O(n) — בניגוד למערכים שהם O(1).',
    isHebrew: true,
  },
];

// ── Hint maps ─────────────────────────────────────────────────────────────────

const HINTS_EN: Record<DataStructureKey, Hint[]> = {
  binaryTree: BINARY_TREE_HINTS_EN,
  stack:      STACK_HINTS_EN,
  queue:      QUEUE_HINTS_EN,
  linkedList: LINKED_LIST_HINTS_EN,
};

const HINTS_HE: Record<DataStructureKey, Hint[]> = {
  binaryTree: BINARY_TREE_HINTS_HE,
  stack:      STACK_HINTS_HE,
  queue:      QUEUE_HINTS_HE,
  linkedList: LINKED_LIST_HINTS_HE,
};

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Returns the scripted hint for a given DS, level, and language.
 *
 * @param dataStructure  - active DS key ('binaryTree' | 'stack' | 'queue' | 'linkedList')
 * @param level          - 0-based hint level (0 = gentlest, 3 = full explanation)
 * @param useHebrew      - true to return Hebrew hint
 */
export function getHint(
  dataStructure: DataStructureKey | string,
  level: number,
  useHebrew: boolean
): Hint {
  const key = (dataStructure as DataStructureKey) in HINTS_EN
    ? (dataStructure as DataStructureKey)
    : 'binaryTree';

  const hints = useHebrew ? HINTS_HE[key] : HINTS_EN[key];
  const idx   = Math.min(Math.max(level, 0), hints.length - 1);
  return hints[idx];
}

// ── Legacy compat export (binaryTree, no DS param) ───────────────────────────
// Remove once all call sites are updated to pass dataStructure.

/** @deprecated Use getHint(dataStructure, level, useHebrew) instead. */
export const HINTS_EN_LEGACY = BINARY_TREE_HINTS_EN;
export const HINTS_HE_LEGACY = BINARY_TREE_HINTS_HE;
