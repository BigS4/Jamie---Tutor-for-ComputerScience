/**
 * StackControls.tsx — User controls for the Stack data structure module.
 *
 * Manages internal stack state and provides UI for push, pop, peek, reset,
 * and trace-generation operations. Calls props.onStateChange to notify
 * the parent when stack state changes (for canvas updates).
 *
 * Note: This component manages the stack items internally. The parent
 * Layout.tsx should NOT manage the items in state — they live here.
 */

import { useState, useCallback, useEffect } from 'react';
import { StackControlsProps } from '../types/modules';
import { StackState, emptyStackState, DEFAULT_STACK_MAX_SIZE } from '../types/stack';
import { stackPush, stackPop, isStackFull, isStackEmpty, stackPeek } from '../lib/stackUtils';
import { generatePushTrace, generatePopTrace } from '../lib/traceStack';

interface InternalStackState extends StackState {
  lastOperation: 'push' | 'pop' | null;
  lastOperationValue: string;
  statusMessage: string;
  statusType: 'info' | 'success' | 'error' | null;
}

export default function StackControls(props: StackControlsProps) {
  const [stackState, setStackState] = useState<InternalStackState>(() => ({
    ...emptyStackState(DEFAULT_STACK_MAX_SIZE),
    lastOperation: null,
    lastOperationValue: '',
    statusMessage: '',
    statusType: null,
  }));

  const [inputValue, setInputValue] = useState('');
  const [peekHighlightTimer, setPeekHighlightTimer] = useState<NodeJS.Timeout | null>(null);

  // Notify parent of state changes
  useEffect(() => {
    const { lastOperation, lastOperationValue, statusMessage, statusType, ...stackStateOnly } = stackState;
    props.onStateChange?.(stackStateOnly, stackStateOnly.activeIndex);
  }, [stackState, props]);

  // Helper to show status message
  const showStatus = useCallback((message: string, type: 'info' | 'success' | 'error') => {
    setStackState((prev) => ({
      ...prev,
      statusMessage: message,
      statusType: type,
    }));
    // Auto-clear after 3 seconds
    setTimeout(() => {
      setStackState((prev) => ({ ...prev, statusMessage: '', statusType: null }));
    }, 3000);
  }, []);

  // Push operation
  const handlePush = useCallback(() => {
    if (!inputValue.trim()) {
      showStatus('Enter a value to push', 'error');
      return;
    }

    if (isStackFull(stackState)) {
      showStatus('Stack is full — cannot push', 'error');
      return;
    }

    try {
      const newState = stackPush(stackState, inputValue.trim());
      setStackState((prev) => ({
        ...prev,
        items: newState.items,
        lastOperation: 'push',
        lastOperationValue: inputValue.trim(),
      }));
      setInputValue('');
      showStatus(`Pushed "${inputValue.trim()}"`, 'success');
    } catch (error) {
      showStatus('Error pushing item', 'error');
    }
  }, [inputValue, stackState, showStatus]);

  // Pop operation
  const handlePop = useCallback(() => {
    if (isStackEmpty(stackState)) {
      showStatus('Stack is empty — cannot pop', 'error');
      return;
    }

    try {
      const { newState, poppedItem } = stackPop(stackState);
      setStackState((prev) => ({
        ...prev,
        items: newState.items,
        lastOperation: 'pop',
        lastOperationValue: poppedItem.value,
      }));
      showStatus(`Popped "${poppedItem.value}"`, 'success');
    } catch (error) {
      showStatus('Error popping item', 'error');
    }
  }, [stackState, showStatus]);

  // Peek operation
  const handlePeek = useCallback(() => {
    const topItem = stackPeek(stackState);
    if (!topItem) {
      showStatus('Stack is empty — nothing to peek', 'error');
      return;
    }

    // Highlight the top item for 2 seconds
    setStackState((prev) => ({
      ...prev,
      activeIndex: prev.items.length - 1,
    }));

    // Clear highlight timer if already set
    if (peekHighlightTimer) {
      clearTimeout(peekHighlightTimer);
    }

    const timer = setTimeout(() => {
      setStackState((prev) => ({ ...prev, activeIndex: -1 }));
    }, 2000);

    setPeekHighlightTimer(timer);
    showStatus(`Peeked: "${topItem.value}"`, 'info');
  }, [stackState, peekHighlightTimer, showStatus]);

  // Reset operation
  const handleReset = useCallback(() => {
    setStackState((prev) => ({
      ...emptyStackState(DEFAULT_STACK_MAX_SIZE),
      lastOperation: null,
      lastOperationValue: '',
      statusMessage: '',
      statusType: null,
    }));
    showStatus('Stack reset', 'info');
  }, [showStatus]);

  // Start trace operation
  const handleStartTrace = useCallback(() => {
    if (!stackState.lastOperation) {
      showStatus('No operation to trace — try push or pop first', 'error');
      return;
    }

    let traceSteps;
    if (stackState.lastOperation === 'push') {
      traceSteps = generatePushTrace(stackState, stackState.lastOperationValue);
    } else {
      traceSteps = generatePopTrace(stackState);
    }

    props.onTraceGenerated?.(traceSteps);
  }, [stackState, showStatus, props]);

  // Handle Enter key in input
  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handlePush();
    }
  };

  const isFull = isStackFull(stackState);
  const isEmpty = isStackEmpty(stackState);

  return (
    <div className="stack-controls">
      {/* Item count */}
      <div className="ctrl-label" style={{ marginBottom: '8px' }}>
        Items: {stackState.items.length} / {stackState.maxSize}
        {isFull && ' (FULL)'}
      </div>

      {/* Input + Push button */}
      <div className="ctrl-inline" style={{ marginBottom: '8px' }}>
        <input
          type="text"
          className="ctrl-input"
          placeholder="Enter value"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleInputKeyDown}
          disabled={props.isTracing}
          style={{ flex: 1 }}
        />
        <button
          className="btn btn--primary btn--sm"
          onClick={handlePush}
          disabled={props.isTracing || isFull}
          title={isFull ? 'Stack is full' : 'Push item onto stack'}
        >
          Push
        </button>
      </div>

      {/* Operation buttons */}
      <div className="ctrl-inline" style={{ marginBottom: '8px', gap: '4px' }}>
        <button
          className="btn btn--secondary btn--sm"
          onClick={handlePop}
          disabled={props.isTracing || isEmpty}
          title={isEmpty ? 'Stack is empty' : 'Pop item from stack'}
          style={{ flex: 1 }}
        >
          Pop
        </button>
        <button
          className="btn btn--secondary btn--sm"
          onClick={handlePeek}
          disabled={props.isTracing || isEmpty}
          title={isEmpty ? 'Stack is empty' : 'View top item'}
          style={{ flex: 1 }}
        >
          Peek
        </button>
      </div>

      {/* Reset button */}
      <button
        className="btn btn--danger btn--sm btn--full"
        onClick={handleReset}
        disabled={props.isTracing}
        style={{ marginBottom: '8px' }}
      >
        Reset
      </button>

      {/* Status message */}
      {stackState.statusMessage && (
        <div
          className="ctrl-hint"
          style={{
            padding: '6px 8px',
            borderRadius: '4px',
            marginBottom: '8px',
            backgroundColor:
              stackState.statusType === 'error'
                ? 'rgba(239, 68, 68, 0.1)'
                : stackState.statusType === 'success'
                  ? 'rgba(5, 150, 105, 0.1)'
                  : 'rgba(59, 130, 246, 0.1)',
            color:
              stackState.statusType === 'error'
                ? '#ef4444'
                : stackState.statusType === 'success'
                  ? '#059669'
                  : '#3b82f6',
            borderLeft: `3px solid ${
              stackState.statusType === 'error'
                ? '#ef4444'
                : stackState.statusType === 'success'
                  ? '#059669'
                  : '#3b82f6'
            }`,
          }}
        >
          {stackState.statusMessage}
        </div>
      )}

      {/* Start trace button */}
      <button
        className="btn btn--accent btn--sm btn--full"
        onClick={handleStartTrace}
        disabled={props.isTracing || !stackState.lastOperation}
        title={!stackState.lastOperation ? 'No operation to trace' : 'Trace the last operation'}
      >
        {props.isTracing ? 'Tracing...' : 'Start Trace'}
      </button>
    </div>
  );
}
