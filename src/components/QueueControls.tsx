/**
 * QueueControls.tsx — User controls for the Queue data structure module.
 *
 * Manages internal queue state (items). Notifies Layout via:
 *  - onStateChange  → passes current queue state so QueueCanvas can update
 *  - onTraceGenerated → passes generated TraceStep[] to App.tsx for navigation
 *
 * Pattern is identical to StackControls: state lives here, canvas reads
 * from parent via onStateChange callback.
 */

import { useState, useEffect, useCallback } from 'react';
import { QueueControlsProps } from '../types/modules';
import { QueueState, emptyQueueState, DEFAULT_QUEUE_MAX_SIZE } from '../types/queue';
import { queueEnqueue, queueDequeue, isQueueFull, isQueueEmpty } from '../lib/queueUtils';
import { generateEnqueueTrace, generateDequeueTrace } from '../lib/traceQueue';

export default function QueueControls({
  isTracing,
  onStateChange,
  onTraceGenerated,
  onResetTrace,
}: QueueControlsProps) {
  const [queueState, setQueueState]         = useState<QueueState>(emptyQueueState(DEFAULT_QUEUE_MAX_SIZE));
  const [inputValue, setInputValue]         = useState('');
  const [lastOp, setLastOp]                 = useState<'enqueue' | 'dequeue' | null>(null);
  const [lastOpValue, setLastOpValue]       = useState('');
  const [statusMessage, setStatusMessage]   = useState('');
  const [statusType, setStatusType]         = useState<'info' | 'success' | 'error' | null>(null);

  // Propagate state to Layout so QueueCanvas stays in sync
  useEffect(() => {
    onStateChange(queueState, queueState.activeIndex);
  }, [queueState, onStateChange]);

  const showStatus = useCallback((msg: string, type: 'info' | 'success' | 'error') => {
    setStatusMessage(msg);
    setStatusType(type);
    setTimeout(() => { setStatusMessage(''); setStatusType(null); }, 3000);
  }, []);

  const handleEnqueue = useCallback(() => {
    if (!inputValue.trim()) { showStatus('Enter a value to enqueue', 'error'); return; }
    if (isQueueFull(queueState)) { showStatus('Queue is full — cannot enqueue', 'error'); return; }
    try {
      const newState = queueEnqueue(queueState, inputValue.trim());
      setQueueState(newState);
      setLastOp('enqueue');
      setLastOpValue(inputValue.trim());
      setInputValue('');
      showStatus(`Enqueued "${inputValue.trim()}"`, 'success');
    } catch { showStatus('Error enqueueing item', 'error'); }
  }, [inputValue, queueState, showStatus]);

  const handleDequeue = useCallback(() => {
    if (isQueueEmpty(queueState)) { showStatus('Queue is empty — cannot dequeue', 'error'); return; }
    try {
      const { newState, dequeuedItem } = queueDequeue(queueState);
      setQueueState(newState);
      setLastOp('dequeue');
      setLastOpValue(dequeuedItem.value);
      showStatus(`Dequeued "${dequeuedItem.value}"`, 'success');
    } catch { showStatus('Error dequeuing item', 'error'); }
  }, [queueState, showStatus]);

  const handleReset = useCallback(() => {
    setQueueState(emptyQueueState(DEFAULT_QUEUE_MAX_SIZE));
    setLastOp(null);
    setLastOpValue('');
    setInputValue('');
    onResetTrace();
    showStatus('Queue reset', 'info');
  }, [onResetTrace, showStatus]);

  const handleStartTrace = useCallback(() => {
    if (!lastOp) { showStatus('Perform an operation first (enqueue or dequeue)', 'error'); return; }
    const steps = lastOp === 'enqueue'
      ? generateEnqueueTrace(queueState, lastOpValue)
      : generateDequeueTrace(queueState);
    if (steps.length === 0) { showStatus('No trace steps generated', 'error'); return; }
    onTraceGenerated(steps);
    showStatus(`Trace started for ${lastOp}(${lastOpValue})`, 'info');
  }, [lastOp, lastOpValue, queueState, onTraceGenerated, showStatus]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleEnqueue();
  };

  const isFull  = isQueueFull(queueState);
  const isEmpty = isQueueEmpty(queueState);
  const count   = queueState.items.length;

  return (
    <div className="tree-controls">
      <div className="ctrl-group">
        <div className="ctrl-label">Queue: {count} / {queueState.maxSize} items{isFull ? ' — FULL' : ''}</div>
      </div>

      {/* Enqueue input */}
      <div className="ctrl-group">
        <label className="ctrl-label">Enqueue Value</label>
        <div className="ctrl-inline">
          <input
            type="text"
            className="ctrl-input"
            placeholder="Value to enqueue…"
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isTracing}
          />
          <button
            className="btn btn--primary btn--sm"
            onClick={handleEnqueue}
            disabled={isTracing || isFull}
            title={isFull ? 'Queue is full' : 'Enqueue item'}
          >
            Enqueue
          </button>
        </div>
      </div>

      {/* Dequeue */}
      <div className="ctrl-group">
        <button
          className="btn btn--secondary btn--full"
          onClick={handleDequeue}
          disabled={isTracing || isEmpty}
          title={isEmpty ? 'Queue is empty' : 'Dequeue front item'}
        >
          Dequeue
        </button>
      </div>

      {/* Status */}
      {statusMessage && (
        <div className="ctrl-hint" style={{
          background: statusType === 'error' ? 'rgba(239,68,68,0.1)' : statusType === 'success' ? 'rgba(52,211,153,0.1)' : 'rgba(59,130,246,0.1)',
          border: `1px solid ${statusType === 'error' ? 'rgba(239,68,68,0.3)' : statusType === 'success' ? 'rgba(52,211,153,0.3)' : 'rgba(59,130,246,0.3)'}`,
          color: statusType === 'error' ? '#ef4444' : statusType === 'success' ? '#34d399' : '#3b82f6',
          padding: '6px 8px', borderRadius: '4px', fontSize: '12px',
        }}>
          {statusMessage}
        </div>
      )}

      <div className="ctrl-divider" />

      {/* Trace */}
      <div className="ctrl-group">
        <label className="ctrl-label">Trace</label>
        {lastOp && (
          <div className="ctrl-hint">Last: <strong>{lastOp}</strong>
            {lastOpValue ? ` ("${lastOpValue}")` : ''}
          </div>
        )}
        <button
          className="btn btn--accent btn--full"
          onClick={handleStartTrace}
          disabled={isTracing || !lastOp}
        >
          {isTracing ? 'Tracing…' : 'Start Trace'}
        </button>
        {isTracing && (
          <button className="btn btn--ghost btn--full" onClick={onResetTrace} style={{ marginTop: '4px' }}>
            Reset Trace
          </button>
        )}
      </div>

      <div className="ctrl-divider" />

      <button
        className="btn btn--danger btn--full"
        onClick={handleReset}
        disabled={isTracing}
      >
        Reset Queue
      </button>
    </div>
  );
}
