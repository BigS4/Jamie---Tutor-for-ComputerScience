/**
 * JamieChat.tsx — The Jamie AI tutor chat interface.
 *
 * Full chat UI with:
 *  - Scrollable message history (user right, Jamie left)
 *  - Real-time streaming support via SSE
 *  - Typing indicator with animated dots
 *  - Smart textarea with auto-resize and RTL detection
 *  - Sample question buttons for DS-appropriate starter prompts
 *  - Backend/LLM health status indicator
 *  - Hebrew/RTL auto-detection
 */

import { useState, useEffect, useRef } from 'react';
import { JamieChatProps } from '../types/modules';
import { getTextDirection } from '../lib/rtl';
import { DATA_STRUCTURE_LABELS } from '../types/dataStructure';
import { ChatMessage } from '../types/chat';

// Sample starter questions by data structure — rotated randomly on each click
const SAMPLE_QUESTIONS: Record<string, string[]> = {
  binaryTree: [
    'Can you explain what CountLeaves does when it reaches a null node?',
    'What makes a node a "leaf" in a binary tree?',
    'Why does recursion work so naturally for tree algorithms?',
    'What is the difference between a leaf node and an internal node?',
    'Can you explain what the base case of CountLeaves is?',
  ],
  stack: [
    'Can you explain push and pop with a simple real-world example?',
    'Why is a stack called LIFO and what does that mean?',
    'What happens to the call stack when we use recursion?',
    'How would you implement a stack using an array in C#?',
    'When would I use a stack in real code?',
  ],
  queue: [
    'What is the difference between a queue and a stack?',
    'How does a circular queue avoid wasting memory?',
    'Can you explain enqueue and dequeue with a real-world analogy?',
    'What is the difference between the FRONT and REAR of a queue?',
    'When would I use a queue instead of a stack?',
  ],
  linkedList: [
    'What makes a linked list different from an array?',
    'How do I delete a node in the middle of a linked list?',
    'What does the HEAD pointer actually point to?',
    'Why do we need a NEXT pointer inside each node?',
    'Can you walk me through inserting a node at the beginning of a linked list?',
  ],
};

/** Pick a random sample question for the active data structure. */
function pickSampleQuestion(ds: string, previousQuestion: string): string {
  const pool = SAMPLE_QUESTIONS[ds] ?? SAMPLE_QUESTIONS.binaryTree;
  // Avoid repeating the same question twice in a row
  const candidates = pool.filter(q => q !== previousQuestion);
  const list = candidates.length > 0 ? candidates : pool;
  return list[Math.floor(Math.random() * list.length)];
}

const MAX_INPUT_LENGTH = 1000;
const CHAR_COUNTER_THRESHOLD = 800;

export default function JamieChat({
  messages,
  context,
  onSendMessage,
  codeMode,
  currentStep,
  backendOnline,
  llmOnline,
  llmProvider,
  llmModel,
}: JamieChatProps) {
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const newHeight = Math.min(textareaRef.current.scrollHeight, 120); // max 5 rows
      textareaRef.current.style.height = `${newHeight}px`;
    }
  }, [inputValue]);

  const handleSend = async () => {
    const trimmed = inputValue.trim();
    if (!trimmed || isSending) return;

    setIsSending(true);
    try {
      await onSendMessage(trimmed);
      setInputValue('');
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const insertSampleQuestion = () => {
    const question = pickSampleQuestion(context.dataStructure, inputValue);
    setInputValue(question);
  };

  const textDirection = getTextDirection(inputValue);

  // Status indicators
  const isOffline = !backendOnline;
  const isLlmNotReady = backendOnline && !llmOnline;

  const dsLabel = DATA_STRUCTURE_LABELS[context.dataStructure];

  return (
    <div className="jamie-chat">
      {/* Header */}
      <div className="jamie-chat__header">
        <div className="jamie-chat__header-title">
          <span className="jamie-chat__avatar">🤖</span>
          <span className="jamie-chat__name">Jamie</span>
        </div>
        <div className="jamie-chat__header-actions">
          {backendOnline && (
            <span
              className={`jamie-chat__status-dot ${
                llmOnline
                  ? 'jamie-chat__status-dot--online'
                  : 'jamie-chat__status-dot--warn'
              }`}
              title={
                llmOnline
                  ? `AI ready (${llmProvider ?? 'unknown'}: ${llmModel ?? '…'})`
                  : `Backend online but LLM not ready`
              }
            />
          )}
          <button
            className="btn btn--ghost btn--sm"
            onClick={() => window.location.reload()}
            title="Clear chat history"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Messages area */}
      <div className="jamie-chat__messages">
        {messages.length === 0 ? (
          <div className="jamie-chat__welcome">
            <h3 className="jamie-chat__welcome-title">Hi! I'm Jamie, your CS tutor. 🎓</h3>
            <p className="jamie-chat__welcome-text">
              I'm here to help you understand <strong>{dsLabel}</strong> — and any
              other data structure or coding concept you're working on.
            </p>
            <p className="jamie-chat__welcome-text">
              Ask me to <em>explain</em> something and I'll break it down simply.
              Ask me for help while tracing and I'll guide you with questions.
            </p>
            <p className="jamie-chat__welcome-hint">
              Try: <em>"Explain what a leaf node is"</em> or <em>"What is happening at this step?"</em>
            </p>
            <button
              className="btn btn--accent"
              onClick={insertSampleQuestion}
              style={{ marginTop: '12px' }}
            >
              📌 Try a Sample Question
            </button>
          </div>
        ) : (
          <>
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`jamie-chat__message jamie-chat__message--${msg.role} ${
                  msg.error ? 'jamie-chat__message--error' : ''
                } ${msg.isStreaming ? 'jamie-chat__message--streaming' : ''}`}
              >
                {msg.role === 'jamie' && <span className="jamie-chat__msg-avatar">🤖</span>}
                <div className="jamie-chat__msg-bubble">
                  {msg.isStreaming && !msg.content ? (
                    <span className="jamie-chat__typing-indicator">
                      <span className="jamie-chat__typing-dot" style={{ animationDelay: '0ms' }} />
                      <span className="jamie-chat__typing-dot" style={{ animationDelay: '150ms' }} />
                      <span className="jamie-chat__typing-dot" style={{ animationDelay: '300ms' }} />
                    </span>
                  ) : msg.error ? (
                    <>
                      <span style={{ marginRight: '6px' }}>⚠️</span>
                      {msg.content}
                    </>
                  ) : (
                    msg.content
                  )}
                </div>
                <div className="jamie-chat__msg-timestamp">
                  {new Date(msg.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </>
        )}

        {/* Offline/LLM not ready banner */}
        {isOffline && (
          <div className="jamie-chat__status-banner jamie-chat__status-banner--offline">
            <span>⚠️</span> Jamie is offline — start the backend to chat
          </div>
        )}
        {isLlmNotReady && (
          <div className="jamie-chat__status-banner jamie-chat__status-banner--warn">
            <span>⚠️</span> Jamie's brain isn't ready — check Ollama is running
          </div>
        )}
      </div>

      {/* Input area */}
      <div className="jamie-chat__input-area">
        <div className="jamie-chat__input-wrapper">
          <textarea
            ref={textareaRef}
            className="jamie-chat__textarea"
            value={inputValue}
            onChange={(e) => setInputValue(e.currentTarget.value.slice(0, MAX_INPUT_LENGTH))}
            onKeyDown={handleKeyDown}
            placeholder={
              textDirection === 'rtl'
                ? 'כתוב את שאלתך כאן...'
                : 'Ask me anything about the data structure…'
            }
            dir={textDirection}
            disabled={isOffline || isSending}
            rows={1}
          />
          <button
            className="jamie-chat__send-btn"
            onClick={handleSend}
            disabled={!inputValue.trim() || isOffline || isSending}
            title="Send (or press Enter)"
          >
            {isSending ? '⏳' : '➤'}
          </button>
        </div>
        <div className="jamie-chat__input-footer">
          {inputValue.length > CHAR_COUNTER_THRESHOLD && (
            <span className="jamie-chat__char-counter">
              {inputValue.length}/{MAX_INPUT_LENGTH}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
