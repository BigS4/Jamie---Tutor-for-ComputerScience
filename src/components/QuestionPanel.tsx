import { CodeMode } from '../types/tree';
import { SAMPLE_QUESTIONS } from '../lib/codeSnippets';
import { getTextDirection } from '../lib/rtl';

interface QuestionPanelProps {
  question: string;
  onQuestionChange: (q: string) => void;
  codeMode: CodeMode;
}

export default function QuestionPanel({ question, onQuestionChange, codeMode }: QuestionPanelProps) {
  const dir = getTextDirection(question);

  return (
    <div className="question-panel">
      <div className="question-panel__header">
        <h3 className="panel__title">Question</h3>
        <button
          className="btn btn--ghost btn--sm"
          onClick={() => onQuestionChange(SAMPLE_QUESTIONS[codeMode])}
        >
          Sample Question
        </button>
      </div>
      <textarea
        className="question-textarea"
        value={question}
        onChange={(e) => onQuestionChange(e.target.value)}
        placeholder="כתוב כאן את השאלה שלך... / Write your question here..."
        dir={dir}
        rows={5}
      />
      {question && (
        <div className="question-direction-hint">
          {dir === 'rtl' ? '← Hebrew (RTL detected)' : '→ English (LTR)'}
        </div>
      )}
    </div>
  );
}
