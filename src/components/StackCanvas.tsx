/**
 * StackCanvas.tsx — Visual renderer for the Stack data structure.
 *
 * Renders a vertical stack of cells with the bottom item at the bottom
 * and the top item at the top. The active item (from the current trace step)
 * is highlighted with an amber background. Shows a "TOP" label and handles
 * the empty state gracefully.
 */

import { StackCanvasProps } from '../types/modules';

const CELL_WIDTH = 200;
const CELL_HEIGHT = 50;
const CELL_GAP = 5;
const HEADER_HEIGHT = 60;
const FOOTER_HEIGHT = 20;

export default function StackCanvas({ state, activeIndex }: StackCanvasProps) {
  const isEmpty = state.items.length === 0;
  const isFull = state.items.length === state.maxSize;

  // Calculate SVG height: header + (slots * cell height) + gaps + footer
  const svgHeight = HEADER_HEIGHT + state.maxSize * (CELL_HEIGHT + CELL_GAP) + FOOTER_HEIGHT;

  // If stack is empty, show placeholder
  if (isEmpty) {
    return (
      <svg
        viewBox={`0 0 840 ${svgHeight}`}
        className="stack-canvas"
        style={{ minWidth: '100%', height: 'auto' }}
      >
        {/* Header */}
        <text
          x="420"
          y="30"
          textAnchor="middle"
          className="stack-canvas__header"
          style={{ fontSize: '16px', fill: '#e8edf5', fontWeight: 600 }}
        >
          Stack (empty)
        </text>

        {/* Empty state placeholder */}
        <g transform={`translate(420, ${HEADER_HEIGHT + state.maxSize * (CELL_HEIGHT + CELL_GAP) / 2})`}>
          <text
            x="0"
            y="0"
            textAnchor="middle"
            style={{ fontSize: '14px', fill: '#64748b' }}
          >
            Push items to begin
          </text>
        </g>
      </svg>
    );
  }

  // Render filled stack: items stacked from bottom to top
  // Item at index 0 (bottom) appears at bottom of SVG, item at length-1 (top) at top of SVG
  const topIndex = state.items.length - 1;

  return (
    <svg
      viewBox={`0 0 840 ${svgHeight}`}
      className="stack-canvas"
      style={{ minWidth: '100%', height: 'auto' }}
    >
      {/* Header */}
      <text
        x="420"
        y="30"
        textAnchor="middle"
        className="stack-canvas__header"
        style={{ fontSize: '16px', fill: '#e8edf5', fontWeight: 600 }}
      >
        Stack ({state.items.length} / {state.maxSize} items{isFull ? ' — FULL' : ''})
      </text>

      {/* Draw all cell slots (even empty ones, for visual reference) */}
      {Array.from({ length: state.maxSize }).map((_, slotIndex) => {
        // Calculate Y position: bottom slot is at the bottom of the SVG
        // Slot 0 (bottom) → Y = HEADER_HEIGHT + (maxSize - 1) * (CELL_HEIGHT + CELL_GAP)
        // Slot maxSize-1 (top) → Y = HEADER_HEIGHT
        const yPos = HEADER_HEIGHT + (state.maxSize - 1 - slotIndex) * (CELL_HEIGHT + CELL_GAP);
        const item = state.items[slotIndex];
        const isActive = slotIndex === activeIndex;
        const isEmpty = !item;

        return (
          <g key={`slot_${slotIndex}`}>
            {/* Cell background rect */}
            <rect
              x="320"
              y={yPos}
              width={CELL_WIDTH}
              height={CELL_HEIGHT}
              rx="4"
              className="stack-cell"
              style={{
                fill: isEmpty ? 'transparent' : isActive ? '#fbbf24' : '#1c2132',
                stroke: isEmpty ? '#2a3a5c' : isActive ? '#fbbf24' : '#2a3a5c',
                strokeWidth: 2,
                transition: 'all 0.2s ease',
                filter: isActive ? 'drop-shadow(0 0 8px rgba(251, 191, 36, 0.4))' : 'none',
              }}
            />

            {/* Cell value text (if item exists) */}
            {item && (
              <text
                x="420"
                y={yPos + CELL_HEIGHT / 2}
                textAnchor="middle"
                dominantBaseline="middle"
                className="stack-cell__value"
                style={{
                  fontSize: '14px',
                  fontWeight: 600,
                  fill: isActive ? '#000' : '#e8edf5',
                  fontFamily: 'monospace',
                  transition: 'fill 0.2s ease',
                }}
              >
                {item.value}
              </text>
            )}

            {/* TOP label for the topmost item */}
            {slotIndex === topIndex && item && (
              <g>
                {/* Arrow pointing to top cell */}
                <path
                  d={`M 600 ${yPos + CELL_HEIGHT / 2} L 620 ${yPos + CELL_HEIGHT / 2}`}
                  stroke="#fbbf24"
                  strokeWidth="2"
                  markerEnd="url(#arrowhead)"
                />
                {/* TOP label */}
                <text
                  x="635"
                  y={yPos + CELL_HEIGHT / 2}
                  dominantBaseline="middle"
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    fill: '#fbbf24',
                    fontFamily: 'sans-serif',
                  }}
                >
                  ▶ TOP
                </text>
              </g>
            )}

            {/* Slot index label (left side, small) */}
            <text
              x="310"
              y={yPos + CELL_HEIGHT / 2}
              textAnchor="end"
              dominantBaseline="middle"
              style={{
                fontSize: '10px',
                fill: '#64748b',
                fontFamily: 'monospace',
              }}
            >
              [{slotIndex}]
            </text>
          </g>
        );
      })}

      {/* Arrow marker definition */}
      <defs>
        <marker
          id="arrowhead"
          markerWidth="10"
          markerHeight="10"
          refX="9"
          refY="3"
          orient="auto"
        >
          <polygon points="0 0, 10 3, 0 6" fill="#fbbf24" />
        </marker>
      </defs>

      {/* Max capacity dashed line at top */}
      <line
        x1="320"
        y1={HEADER_HEIGHT}
        x2={320 + CELL_WIDTH}
        y2={HEADER_HEIGHT}
        stroke="#2a3a5c"
        strokeWidth="1"
        strokeDasharray="4,4"
        opacity="0.6"
      />
      <text
        x="420"
        y={HEADER_HEIGHT - 8}
        textAnchor="middle"
        style={{
          fontSize: '9px',
          fill: '#64748b',
          fontStyle: 'italic',
        }}
      >
        Max Capacity
      </text>
    </svg>
  );
}
