/**
 * LinkedListCanvas.tsx — SVG renderer for the Linked List data structure.
 *
 * Renders nodes as horizontal boxes with values, connected by arrow lines.
 * - HEAD label above first node with downward arrow
 * - Nodes positioned horizontally with → between them
 * - "→ null" terminator after last node
 * - activeNodeId highlighted in amber (#fbbf24) with glow border
 * - selectedNodeId highlighted in blue (#4f8ef7) with blue border
 * - Click on node calls onSelectNode(id)
 */

import { useState } from 'react';
import { LinkedListState } from '../types/linkedList';
import { traverseList } from '../lib/linkedListUtils';

interface LinkedListCanvasProps {
  state: LinkedListState;
  activeNodeId: string | null;
  selectedNodeId?: string | null;
  onSelectNode?: (id: string | null) => void;
}

export default function LinkedListCanvas({
  state,
  activeNodeId,
  selectedNodeId,
  onSelectNode,
}: LinkedListCanvasProps) {
  const nodeIds = traverseList(state);
  const nodeCount = nodeIds.length;

  if (nodeCount === 0) {
    return (
      <div className="canvas-empty">
        <div className="canvas-empty__icon">🔗</div>
        <p className="canvas-empty__text">List is empty</p>
        <p className="canvas-empty__hint">
          Use the controls to <strong>Insert Head</strong> or <strong>Insert Tail</strong>.
        </p>
      </div>
    );
  }

  // Layout: nodes at x = 60, 190, 320, ... (130px apart)
  // Each node box: 100px wide × 50px tall
  // y = 80 (center of a 180px high canvas)
  const NODE_WIDTH = 100;
  const NODE_HEIGHT = 50;
  const START_X = 60;
  const START_Y = 80;
  const SPACING = 130;

  // SVG dimensions
  const canvasHeight = 180;
  const canvasWidth = Math.max(600, nodeCount * SPACING + 100);

  const handleNodeClick = (nodeId: string) => {
    if (onSelectNode) {
      onSelectNode(nodeId);
    }
  };

  return (
    <svg
      className="ll-svg"
      width={canvasWidth}
      height={canvasHeight}
      viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
      onClick={() => {
        if (onSelectNode) {
          onSelectNode(null);
        }
      }}
      onDragStart={(e) => e.preventDefault()}
    >
      {/* Define arrow marker */}
      <defs>
        <marker
          id="arrowhead-gray"
          markerWidth="10"
          markerHeight="10"
          refX="8"
          refY="3"
          orient="auto"
        >
          <polygon points="0 0, 10 3, 0 6" fill="#475569" />
        </marker>
        <marker
          id="arrowhead-amber"
          markerWidth="10"
          markerHeight="10"
          refX="8"
          refY="3"
          orient="auto"
        >
          <polygon points="0 0, 10 3, 0 6" fill="#fbbf24" />
        </marker>
        <marker
          id="arrowhead-blue"
          markerWidth="10"
          markerHeight="10"
          refX="8"
          refY="3"
          orient="auto"
        >
          <polygon points="0 0, 10 3, 0 6" fill="#4f8ef7" />
        </marker>
        <filter id="ll-glow">
          <feGaussianBlur stdDeviation="2" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Render HEAD label and arrow */}
      <g>
        <text
          x={START_X + NODE_WIDTH / 2}
          y={20}
          textAnchor="middle"
          fontSize="12"
          fontWeight="700"
          fill="#a78bfa"
          fontFamily="monospace"
        >
          HEAD
        </text>
        <line
          x1={START_X + NODE_WIDTH / 2}
          y1={30}
          x2={START_X + NODE_WIDTH / 2}
          y2={50}
          stroke="#a78bfa"
          strokeWidth="1.5"
        />
        <polygon
          points={`${START_X + NODE_WIDTH / 2},50 ${START_X + NODE_WIDTH / 2 - 3},42 ${
            START_X + NODE_WIDTH / 2 + 3
          },42`}
          fill="#a78bfa"
        />
      </g>

      {/* Render nodes and arrows */}
      {nodeIds.map((nodeId, index) => {
        const node = state.nodes[nodeId];
        if (!node) return null;

        const isActive = activeNodeId === nodeId;
        const isSelected = selectedNodeId === nodeId;
        const x = START_X + index * SPACING;
        const y = START_Y;

        const fillColor = isActive ? '#f59e0b' : isSelected ? '#3b82f6' : '#1e293b';
        const strokeColor = isActive ? '#fbbf24' : isSelected ? '#4f8ef7' : '#475569';
        const strokeWidth = isActive || isSelected ? 2.5 : 1.5;

        const nextX = index < nodeIds.length - 1 ? x + SPACING : x + NODE_WIDTH + 60;

        return (
          <g key={nodeId}>
            {/* Arrow from previous node to this node (except first) */}
            {index > 0 && (
              <line
                x1={x - SPACING / 2 + NODE_WIDTH}
                y1={y}
                x2={x}
                y2={y}
                stroke={
                  isActive || nodeIds[index - 1] === activeNodeId ? '#f59e0b' : '#475569'
                }
                strokeWidth="2"
                markerEnd={
                  isActive || nodeIds[index - 1] === activeNodeId
                    ? 'url(#arrowhead-amber)'
                    : 'url(#arrowhead-gray)'
                }
              />
            )}

            {/* Node box */}
            <g
              onClick={(e) => {
                e.stopPropagation();
                handleNodeClick(nodeId);
              }}
              style={{ cursor: 'pointer', transition: 'all 0.15s' }}
            >
              <rect
                x={x}
                y={y - NODE_HEIGHT / 2}
                width={NODE_WIDTH}
                height={NODE_HEIGHT}
                rx={6}
                fill={fillColor}
                stroke={strokeColor}
                strokeWidth={strokeWidth}
                filter={isActive ? 'url(#ll-glow)' : undefined}
              />
              <text
                x={x + NODE_WIDTH / 2}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#f8fafc"
                fontSize="13"
                fontWeight="600"
                fontFamily="monospace"
                style={{ pointerEvents: 'none', userSelect: 'none' }}
              >
                {node.value.length > 6 ? node.value.slice(0, 6) : node.value}
              </text>

              {/* Node index label below */}
              <text
                x={x + NODE_WIDTH / 2}
                y={y + NODE_HEIGHT / 2 + 12}
                textAnchor="middle"
                fontSize="10"
                fill="#94a3b8"
                fontFamily="monospace"
                style={{ pointerEvents: 'none', userSelect: 'none' }}
              >
                [{index}]
              </text>
            </g>
          </g>
        );
      })}

      {/* Arrow from last node to null box */}
      {nodeCount > 0 && (
        <g>
          <line
            x1={START_X + (nodeCount - 1) * SPACING + NODE_WIDTH}
            y1={START_Y}
            x2={START_X + (nodeCount - 1) * SPACING + NODE_WIDTH + 40}
            y2={START_Y}
            stroke="#475569"
            strokeWidth="2"
            markerEnd="url(#arrowhead-gray)"
          />

          {/* "null" box */}
          <rect
            x={START_X + (nodeCount - 1) * SPACING + NODE_WIDTH + 40}
            y={START_Y - NODE_HEIGHT / 2}
            width={60}
            height={NODE_HEIGHT}
            rx={6}
            fill="#1e293b"
            stroke="#64748b"
            strokeWidth="1.5"
            opacity="0.7"
          />
          <text
            x={START_X + (nodeCount - 1) * SPACING + NODE_WIDTH + 70}
            y={START_Y}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#94a3b8"
            fontSize="12"
            fontWeight="600"
            fontFamily="monospace"
            style={{ pointerEvents: 'none', userSelect: 'none' }}
          >
            null
          </text>
        </g>
      )}

      {/* Legend */}
      <g transform={`translate(10, ${canvasHeight - 50})`}>
        <rect x={0} y={0} width={200} height={45} fill="#0f172a" opacity="0.9" rx={6} />
        <circle cx={16} cy={10} r={5} fill="#4f8ef7" />
        <text x={28} y={14} fill="#94a3b8" fontSize={10}>
          Selected
        </text>
        <circle cx={16} cy={30} r={5} fill="#f59e0b" />
        <text x={28} y={34} fill="#94a3b8" fontSize={10}>
          Active Trace
        </text>
      </g>
    </svg>
  );
}
