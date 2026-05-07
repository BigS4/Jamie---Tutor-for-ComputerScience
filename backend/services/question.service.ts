/**
 * question.service.ts — Sample question generator
 * Phase 2: Will use LLM to generate tree-specific questions dynamically.
 */

export interface QuestionContext {
  codeMode: 'csharp' | 'java' | 'pseudocode';
  treeDescription?: string;
}

const QUESTIONS: Record<string, string> = {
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

export async function generateSampleQuestion(context: QuestionContext): Promise<string> {
  return QUESTIONS[context.codeMode] ?? QUESTIONS.csharp;
}
