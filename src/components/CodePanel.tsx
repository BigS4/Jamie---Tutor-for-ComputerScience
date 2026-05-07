import { CodeMode } from '../types/tree';
import { TraceStep } from '../types/trace';
import { CODE_SNIPPETS } from '../lib/codeSnippets';

interface CodePanelProps {
  codeMode: CodeMode;
  onCodeModeChange: (mode: CodeMode) => void;
  currentStep: TraceStep | null;
}

const MODE_LABELS: Record<CodeMode, string> = {
  csharp: 'C#',
  java: 'Java',
  pseudocode: 'Pseudocode',
};

export default function CodePanel({ codeMode, onCodeModeChange, currentStep }: CodePanelProps) {
  const lines = CODE_SNIPPETS[codeMode];
  const highlightLines = currentStep?.highlightLines ?? [];

  return (
    <div className="code-panel">
      <div className="code-panel__header">
        <h3 className="panel__title">Code</h3>
        <div className="mode-selector">
          {(['csharp', 'java', 'pseudocode'] as CodeMode[]).map((mode) => (
            <button
              key={mode}
              className={`mode-btn ${codeMode === mode ? 'mode-btn--active' : ''}`}
              onClick={() => onCodeModeChange(mode)}
            >
              {MODE_LABELS[mode]}
            </button>
          ))}
        </div>
      </div>

      <pre className="code-block">
        {lines.map((line) => {
          const isHighlighted = highlightLines.includes(line.lineNumber);
          return (
            <div
              key={line.lineNumber}
              className={`code-line ${isHighlighted ? 'code-line--active' : ''}`}
            >
              <span className="code-line__num">{line.lineNumber}</span>
              <span className="code-line__text">{line.text || '\u00A0'}</span>
            </div>
          );
        })}
      </pre>
    </div>
  );
}
