import { useState, useEffect } from 'react';
import { TreeNode } from '../types/tree';

interface TreeControlsProps {
  nodes: Record<string, TreeNode>;
  rootId: string | null;
  selectedNodeId: string | null;
  isTracing: boolean;
  onCreateRoot: () => void;
  onAddLeft: () => void;
  onAddRight: () => void;
  onEditNodeValue: (value: string) => void;
  onDeleteSelected: () => void;
  onResetTree: () => void;
}

export default function TreeControls({
  nodes,
  rootId,
  selectedNodeId,
  isTracing,
  onCreateRoot,
  onAddLeft,
  onAddRight,
  onEditNodeValue,
  onDeleteSelected,
  onResetTree,
}: TreeControlsProps) {
  const [editValue, setEditValue] = useState('');

  const selectedNode = selectedNodeId ? nodes[selectedNodeId] : null;

  useEffect(() => {
    if (selectedNode) {
      setEditValue(selectedNode.value);
    } else {
      setEditValue('');
    }
  }, [selectedNode]);

  const hasLeft  = selectedNode?.leftId  != null;
  const hasRight = selectedNode?.rightId != null;

  return (
    <div className="tree-controls">
      {/* ── Section header ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '12px' }}>
        <div style={{
          width: '28px', height: '28px', borderRadius: '8px',
          background: '#eff6ff', display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontSize: '15px', flexShrink: 0,
        }}>🌱</div>
        <span style={{
          fontSize: '11px', fontWeight: 800,
          textTransform: 'uppercase', letterSpacing: '0.08em', color: '#3d5278',
        }}>Tree Builder</span>
      </div>

      {/* ── Create / Reset ── */}
      <div className="ctrl-group">
        <button
          className="btn btn--primary btn--full"
          onClick={onCreateRoot}
          disabled={!!rootId || isTracing}
        >
          🌱 Create Root
        </button>
        <button
          className="btn btn--danger btn--full"
          onClick={onResetTree}
          disabled={isTracing}
        >
          ↺ Reset Tree
        </button>
      </div>

      <div className="ctrl-divider" />

      {selectedNode ? (
        <>
          <div className="ctrl-selected-info">
            <span className="ctrl-selected-label">Selected:</span>
            <span className="ctrl-selected-value">"{selectedNode.value}"</span>
            {selectedNodeId === rootId && (
              <span className="badge badge--root">Root</span>
            )}
          </div>

          <div className="ctrl-group">
            <button
              className="btn btn--secondary btn--full"
              onClick={onAddLeft}
              disabled={hasLeft || isTracing}
              title={hasLeft ? 'Left child already exists' : 'Add a left child node'}
            >
              ← Add Left Child
            </button>
            <button
              className="btn btn--secondary btn--full"
              onClick={onAddRight}
              disabled={hasRight || isTracing}
              title={hasRight ? 'Right child already exists' : 'Add a right child node'}
            >
              Add Right Child →
            </button>
          </div>

          <div className="ctrl-group">
            <label className="ctrl-label">Edit Node Value</label>
            <div className="ctrl-inline">
              <input
                className="ctrl-input"
                type="text"
                value={editValue}
                maxLength={6}
                onChange={(e) => setEditValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onEditNodeValue(editValue);
                }}
                placeholder="e.g. A, 42…"
              />
              <button
                className="btn btn--accent"
                onClick={() => onEditNodeValue(editValue)}
              >
                Set
              </button>
            </div>
          </div>

          <button
            className="btn btn--danger btn--full"
            onClick={onDeleteSelected}
            disabled={isTracing}
            title="Delete this node and its entire subtree"
          >
            🗑 Delete + Subtree
          </button>
        </>
      ) : (
        <div className="ctrl-hint">
          {rootId
            ? '👆 Click any node on the canvas to select it.'
            : '👆 Press "Create Root" to plant the first node.'}
        </div>
      )}
    </div>
  );
}
