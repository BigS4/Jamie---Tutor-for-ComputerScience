/**
 * QueueCanvas.tsx — Visual renderer for the Queue data structure.
 *
 * Renders queue items as a horizontal row of cells (left = FRONT, right = REAR).
 * Displays "FRONT" and "REAR" labels with arrows, highlights the active cell,
 * and shows empty slots up to maxSize. The activeIndex parameter is used to
 * highlight the currently traced item (from the trace step).
 */

import { QueueCanvasProps } from '../types/modules';

export default function QueueCanvas({ state, activeIndex }: QueueCanvasProps) {
  const CELL_WIDTH = 80;
  const CELL_HEIGHT = 60;
  const LABEL_HEIGHT = 30;
  const PADDING = 20;
  const ARROW_SIZE = 20;

  const totalWidth = PADDING * 2 + ARROW_SIZE * 2 + state.maxSize * CELL_WIDTH;
  const svgHeight = LABEL_HEIGHT + CELL_HEIGHT + PADDING * 2;

  // If queue is empty, show placeholder
  if (state.items.length === 0) {
    return (
      <div className="canvas-container">
        <div className="canvas-empty">
          <div className="canvas-empty__icon">🔄</div>
          <div className="canvas-empty__text">Queue Empty</div>
          <div className="canvas-empty__hint">
            Use the <strong>Enqueue</strong> button to add items.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="canvas-container">
      <svg
        viewBox={`0 0 ${totalWidth} ${svgHeight}`}
        xmlns="http://www.w3.org/2000/svg"
        style={{ minWidth: '100%', height: 'auto' }}
      >
        {/* "FRONT" label and arrow on the left */}
        <text
          x={PADDING}
          y={LABEL_HEIGHT - 4}
          fontSize="13"
          fontWeight="600"
          fill="#94a3b8"
          fontFamily="var(--font-ui)"
        >
          FRONT →
        </text>

        {/* Render all cells (filled or empty slots) */}
        {Array.from({ length: state.maxSize }).map((_, idx) => {
          const x = PADDING + ARROW_SIZE + idx * CELL_WIDTH;
          const y = LABEL_HEIGHT;

          const item = state.items[idx];
          const isActive = idx === activeIndex;
          const isFilled = item !== undefined;

          return (
            <g key={idx}>
              {/* Cell border */}
              <rect
                x={x}
                y={y}
                width={CELL_WIDTH}
                height={CELL_HEIGHT}
                fill={isActive ? '#fbbf24' : isFilled ? '#1e293b' : 'transparent'}
                stroke={isFilled || isActive ? '#334155' : '#475569'}
                strokeWidth={isActive ? 2 : isFilled ? 1 : 1}
                strokeDasharray={!isFilled ? '4,4' : 'none'}
                rx="4"
                style={{ transition: 'all 0.2s ease' }}
              />

              {/* Item value text (if filled) */}
              {isFilled && item && (
                <>
                  <text
                    x={x + CELL_WIDTH / 2}
                    y={y + CELL_HEIGHT / 2 - 6}
                    fontSize="14"
                    fontWeight="600"
                    fill={isActive ? '#000' : '#e2e8f0'}
                    textAnchor="middle"
                    fontFamily="var(--font-mono)"
                  >
                    {item.value}
                  </text>

                  {/* Index number below value */}
                  <text
                    x={x + CELL_WIDTH / 2}
                    y={y + CELL_HEIGHT / 2 + 12}
                    fontSize="11"
                    fill={isActive ? '#000' : '#94a3b8'}
                    textAnchor="middle"
                    fontFamily="var(--font-mono)"
                  >
                    [{idx}]
                  </text>
                </>
              )}
            </g>
          );
        })}

        {/* "REAR" label and arrow on the right */}
        <text
          x={totalWidth - PADDING - ARROW_SIZE + 4}
          y={LABEL_HEIGHT - 4}
          fontSize="13"
          fontWeight="600"
          fill="#94a3b8"
          fontFamily="var(--font-ui)"
          textAnchor="end"
        >
          ← REAR
        </text>

        {/* "Queue full" badge if applicable */}
        {state.items.length === state.maxSize && (
          <g>
            <rect
              x={totalWidth / 2 - 50}
              y={svgHeight - 20}
              width="100"
              height="18"
              fill="#ef4444"
              rx="3"
            />
            <text
              x={totalWidth / 2}
              y={svgHeight - 6}
              fontSize="12"
              fontWeight="700"
              fill="#fff"
              textAnchor="middle"
              fontFamily="var(--font-ui)"
            >
              QUEUE FULL
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
