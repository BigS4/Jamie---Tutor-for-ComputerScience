/**
 * questions.route.ts — POST /api/questions/sample
 */

import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { generateSampleQuestion } from '../services/question.service.js';
import { createLogger } from '../middleware/logger.js';

const router = Router();
const log = createLogger('QuestionsRoute');

const SampleQuestionSchema = z.object({
  codeMode: z.enum(['csharp', 'java', 'pseudocode']).default('csharp'),
  treeDescription: z
    .string()
    .max(500, 'treeDescription must be ≤ 500 characters')
    .optional()
    .transform((s) => s?.trim()),
});

async function handleSampleQuestion(req: Request, res: Response, next: NextFunction): Promise<void> {
  const requestId = (req as Request & { requestId?: string }).requestId ?? '-';
  try {
    const { codeMode, treeDescription } = req.body as z.infer<typeof SampleQuestionSchema>;
    const question = await generateSampleQuestion({ codeMode, treeDescription });
    log.debug(`[${requestId}] Sample question generated for codeMode=${codeMode}`);
    res.status(200).json({ success: true, data: { question }, requestId });
  } catch (err) {
    next(err);
  }
}

router.post('/sample', validate(SampleQuestionSchema), handleSampleQuestion);

export default router;
