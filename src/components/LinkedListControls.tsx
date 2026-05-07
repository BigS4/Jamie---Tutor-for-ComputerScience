/**
 * LinkedListControls.tsx — User controls for the Linked List module.
 *
 * Manages internal state for inputValue and searchValue.
 * Implements the LinkedListControlsProps interface: receives state from parent,
 * calls callback handlers for operations.
 *
 * The parent (Layout/App) is responsible for:
 *  - Managing llState and selectedNodeId
 *  - Implementing onInsertHead, onInsertTail, onDeleteSelected, onSelectNode, onReset, onStartTrace
 */

import { useState } from 'react';
import { LinkedListControlsProps } from '../types/modules';

export default function LinkedListControls({
  state,
  isTracing,
  onInsertHead,
  onInsertTail,
  onDeleteSelected,
  onSelectNode,
  onReset,
  onStartTrace,
  onResetTrace,
}: LinkedListControlsProps) {
  const [inputValue, setInputValue] = useState('');
  const [searchValue, setSearchValue] = useState('');
  const nodeCount = Object.keys(state.nodes).length;
  const hasSelection = state.selectedNodeId !== null;

  // Handle keyboard: Enter = Insert Head
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && inputValue.trim()) {
      onInsertHead(inputValue.trim());
      setInputValue('');
    }
  };

  const handleInsertHead = () => {
    if (inputValue.trim()) {
      onInsertHead(inputValue.trim());
      setInputValue('');
    }
  };

  const handleInsertTail = () => {
    if (inputValue.trim()) {
      onInsertTail(inputValue.trim());
      setInputValue('');
    }
  };

  const handleDeleteSelected = () => {
    if (hasSelection) {
      onDeleteSelected();
    }
  };

  const handleStartTrace = () => {
    onStartTrace('traverse');
  };

  const handleSearch = () => {
    if (searchValue.trim()) {
      onStartTrace('search', searchValue.trim());
    }
  };

  const handleReset = () => {
    onReset();
    setInputValue('');
    setSearchValue('');
  };

  return (
    <div className="tree-controls">
      {/* Node count display */}
      <div className="ctrl-label">
        {nodeCount} {nodeCount === 1 ? 'node' : 'nodes'}
      </div>

      {/* Insert section */}
      <div className="ctrl-group">
        <label className="ctrl-label">Insert Node</label>
        <div className="ctrl-inline">
          <input
            type="text"
            className="ctrl-input"
            placeholder="Value (e.g. 42)"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isTracing}
          />
        </div>
        <div className="ctrl-inline">
          <button
            className="btn btn--primary btn--full"
            onClick={handleInsertHead}
            disabled={isTracing || !inputValue.trim()}
          >
            Insert Head
          </button>
        </div>
        <div className="ctrl-inline">
          <button
            className="btn btn--primary btn--full"
            onClick={handleInsertTail}
            disabled={isTracing || !inputValue.trim()}
          >
            Insert Tail
          </button>
        </div>
      </div>

      <div className="ctrl-divider" />

      {/* Delete section */}
      <div className="ctrl-group">
        <label className="ctrl-label">Delete</label>
        {hasSelection ? (
          <div className="ctrl-selected-info">
            <span className="ctrl-selected-label">Selected:</span>
            <span className="ctrl-selected-value">{state.nodes[state.selectedNodeId!].value}</span>
          </div>
        ) : (
          <div className="ctrl-hint">Click a node to select it, then delete.</div>
        )}
        <div className="ctrl-inline">
          <button
            className="btn btn--danger btn--full"
            onClick={handleDeleteSelected}
            disabled={isTracing || !hasSelection}
          >
            Delete Selected
          </button>
        </div>
      </div>

      <div className="ctrl-divider" />

      {/* Trace section */}
      <div className="ctrl-group">
        <label className="ctrl-label">Traversal Trace</label>
        <div className="ctrl-inline">
          <button
            className="btn btn--accent btn--full"
            onClick={handleStartTrace}
            disabled={isTracing || nodeCount === 0}
          >
            Start Trace
          </button>
        </div>
      </div>

      {/* Search section */}
      <div className="ctrl-group">
        <label className="ctrl-label">Search</label>
        <div className="ctrl-inline">
          <input
            type="text"
            className="ctrl-input"
            placeholder="Search for..."
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            disabled={isTracing}
          />
        </div>
        <div className="ctrl-inline">
          <button
            className="btn btn--accent btn--full"
            onClick={handleSearch}
            disabled={isTracing || !searchValue.trim() || nodeCount === 0}
          >
            Search
          </button>
        </div>
      </div>

      <div className="ctrl-divider" />

      {/* Reset section */}
      <div className="ctrl-inline">
        <button className="btn btn--secondary btn--full" onClick={handleReset} disabled={isTracing}>
          Reset List
        </button>
      </div>
    </div>
  );
}
