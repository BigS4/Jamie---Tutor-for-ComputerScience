import { useRef, useEffect } from 'react';
import { TreeNode } from '../types/tree';
import { getLeafIds, getCanvasHeight } from '../lib/treeUtils';

interface TreeCanvasProps {
  nodes: Record<string, TreeNode>;
  rootId: string | null;
  selectedNodeId: string | null;
  activeTraceNodeId: string | null;
  onSelectNode: (id: string | null) => void;
  onMoveNode: (nodeId: string, x: number, y: number) => void;
}

const NODE_RADIUS = 22;
// Minimum pixel movement before a mousedown is treated as a drag (not a click)
const DRAG_THRESHOLD = 6;

export default function TreeCanvas({
  nodes,
  rootId,
  selectedNodeId,
  activeTraceNodeId,
  onSelectNode,
  onMoveNode,
}: TreeCanvasProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  // Store drag state in a ref so mouse-move handler is never stale
  // and we avoid triggering React re-renders for every mouse-move pixel
  const dragRef = useRef<{
    nodeId: string;
    offsetX: number;  // cursor offset from node centre (SVG coords)
    offsetY: number;
    startClientX: number;
    startClientY: number;
    didMove: boolean; // distinguishes click from drag
  } | null>(null);

  // ── Coordinate conversion ──────────────────────────────────────
  const clientToSVG = (clientX: number, clientY: number, height: number) => {
    const el = svgRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    const scaleX = 840 / rect.width;
    const scaleY = height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  // ── Global mouse-up/move listeners while dragging ──────────────
  // We attach to document so drag continues even if cursor leaves the SVG.
  useEffect(() => {
    const canvasHeight = getCanvasHeight(nodes, rootId);

    const onMouseMove = (e: MouseEvent) => {
      const drag = dragRef.current;
      if (!drag) return;

      // Detect first significant movement
      const dx = e.clientX - drag.startClientX;
      const dy = e.clientY - drag.startClientY;
      if (!drag.didMove && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      drag.didMove = true;

      const { x, y } = clientToSVG(e.clientX, e.clientY, canvasHeight);
      // Clamp to SVG bounds with a margin equal to node radius
      const margin = NODE_RADIUS + 4;
      const clampedX = Math.max(margin, Math.min(840 - margin, x - drag.offsetX));
      const clampedY = Math.max(margin, Math.min(canvasHeight - margin, y - drag.offsetY));

      onMoveNode(drag.nodeId, clampedX, clampedY);
    };

    const onMouseUp = (e: MouseEvent) => {
      const drag = dragRef.current;
      if (!drag) return;

      if (!drag.didMove) {
        // It was a clean click — trigger selection
        onSelectNode(drag.nodeId);
      }
      dragRef.current = null;
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes, rootId, onMoveNode, onSelectNode]);

  // ── Render ─────────────────────────────────────────────────────
  const nodeList = Object.values(nodes);
  const leafIds = getLeafIds(nodes);
  const canvasHeight = getCanvasHeight(nodes, rootId);
  const canvasWidth = 840;

  if (!rootId || nodeList.length === 0) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        gap: '10px',
        color: '#7b90b5',
        textAlign: 'center',
        padding: '32px',
      }}>
        <div style={{ fontSize: '52px', opacity: 0.4 }}>🌳</div>
        <p style={{ fontWeight: 700, fontSize: '15px', color: '#3d5278' }}>
          Your tree is empty
        </p>
        <p style={{ fontSize: '13px', lineHeight: '1.6', maxWidth: '220px' }}>
          Click <strong style={{ color: '#2563eb' }}>+ Create Root</strong> in the left panel to plant your first node.
        </p>
      </div>
    );
  }

  // Build edges
  const edges: { from: TreeNode; to: TreeNode; label: string }[] = [];
  nodeList.forEach((node) => {
    if (node.leftId && nodes[node.leftId]) {
      edges.push({ from: node, to: nodes[node.leftId], label: 'L' });
    }
    if (node.rightId && nodes[node.rightId]) {
      edges.push({ from: node, to: nodes[node.rightId], label: 'R' });
    }
  });

  return (
    <svg
      ref={svgRef}
      className="tree-svg"
      width={canvasWidth}
      height={canvasHeight}
      viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
      // Clicking the SVG background deselects
      onClick={() => {
        if (!dragRef.current) onSelectNode(null);
      }}
      // Prevent default browser text-selection drag
      onDragStart={(e) => e.preventDefault()}
    >
      {/* ── Background ── */}
      <rect x={0} y={0} width={canvasWidth} height={canvasHeight} fill="#f8fafc" />

      {/* ── Edges ── */}
      {edges.map(({ from, to, label }) => (
        <g key={`edge-${from.id}-${to.id}`}>
          <line
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            stroke="#94a3b8"
            strokeWidth={2}
            strokeLinecap="round"
          />
          <text
            x={(from.x + to.x) / 2 + (label === 'L' ? -12 : 12)}
            y={(from.y + to.y) / 2}
            className="tree-edge-label"
          >
            {label}
          </text>
        </g>
      ))}

      {/* ── Nodes ── */}
      {nodeList.map((node) => {
        const isActive   = activeTraceNodeId === node.id;
        const isSelected = selectedNodeId === node.id;
        const isRoot     = rootId === node.id;
        const isLeaf     = leafIds.has(node.id);
        const isDragging = dragRef.current?.nodeId === node.id;

        // Light-mode node colors
        let fillColor   = '#ffffff';      // default: white
        let textColor   = '#1a2540';      // default: dark text
        let strokeColor = '#94a3b8';      // default: medium gray
        let strokeWidth = 2;

        if (isActive) {
          fillColor   = '#7c3aed';        // purple — active trace
          textColor   = '#ffffff';
          strokeColor = '#5b21b6';
          strokeWidth = 3;
        } else if (isSelected && !isRoot) {
          fillColor   = '#fffbeb';        // amber tint — selected
          strokeColor = '#d97706';
          strokeWidth = 3;
          textColor   = '#92400e';
        } else if (isRoot && isLeaf) {
          fillColor   = '#eff6ff';        // blue — root that is also leaf
          strokeColor = '#2563eb';
          strokeWidth = 3;
          textColor   = '#1d4ed8';
        } else if (isRoot) {
          fillColor   = '#2563eb';        // solid blue — root
          strokeColor = '#1d4ed8';
          strokeWidth = 3;
          textColor   = '#ffffff';
        } else if (isLeaf) {
          fillColor   = '#059669';        // solid green — leaf
          strokeColor = '#047857';
          strokeWidth = 2;
          textColor   = '#ffffff';
        }

        const nodeOpacity = isDragging ? 0.72 : 1;

        return (
          <g
            key={node.id}
            style={{
              cursor: isDragging ? 'grabbing' : 'grab',
              opacity: nodeOpacity,
              transition: isDragging ? 'none' : 'opacity 0.15s',
            }}
            onMouseDown={(e) => {
              // Only left-button drags
              if (e.button !== 0) return;
              e.stopPropagation();
              e.preventDefault();

              const { x, y } = clientToSVG(e.clientX, e.clientY, canvasHeight);
              dragRef.current = {
                nodeId: node.id,
                offsetX: x - node.x,
                offsetY: y - node.y,
                startClientX: e.clientX,
                startClientY: e.clientY,
                didMove: false,
              };
              // Prevent text selection while dragging
              document.body.style.userSelect = 'none';
              document.body.style.cursor = 'grabbing';
            }}
          >
            {/* Drop-shadow ring to indicate draggability */}
            {!isActive && (
              <circle
                cx={node.x}
                cy={node.y}
                r={NODE_RADIUS + 4}
                fill="none"
                stroke="transparent"
                strokeWidth={8}
                style={{ pointerEvents: 'none' }}
              />
            )}
            <circle
              cx={node.x}
              cy={node.y}
              r={NODE_RADIUS}
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              filter={isActive ? 'url(#glow)' : 'url(#shadow)'}
            />
            <text
              x={node.x}
              y={node.y}
              textAnchor="middle"
              dominantBaseline="central"
              fill={textColor}
              fontSize={13}
              fontWeight="700"
              fontFamily="monospace"
              style={{ pointerEvents: 'none', userSelect: 'none' }}
            >
              {node.value.length > 4 ? node.value.slice(0, 4) : node.value}
            </text>
            {/* Root label badge */}
            {isRoot && !isActive && (
              <text
                x={node.x + NODE_RADIUS - 1}
                y={node.y - NODE_RADIUS + 3}
                fontSize={9}
                fill={isLeaf ? '#2563eb' : '#bfdbfe'}
                textAnchor="middle"
                fontWeight="700"
                style={{ pointerEvents: 'none', userSelect: 'none' }}
              >
                R
              </text>
            )}
          </g>
        );
      })}

      {/* ── Legend ── */}
      <g transform={`translate(10, ${canvasHeight - 85})`}>
        <rect x={0} y={0} width={230} height={80} fill="white" opacity={0.92} rx={8} stroke="#dde3ec" strokeWidth={1} />
        {/* Row 1 */}
        <circle cx={16} cy={16} r={7} fill="#2563eb" />
        <text x={29} y={20} fill="#3d5278" fontSize={11} fontWeight="600">Root</text>
        <circle cx={90} cy={16} r={7} fill="#059669" />
        <text x={103} y={20} fill="#3d5278" fontSize={11} fontWeight="600">Leaf</text>
        {/* Row 2 */}
        <circle cx={16} cy={40} r={7} fill="#fffbeb" stroke="#d97706" strokeWidth={2.5} />
        <text x={29} y={44} fill="#3d5278" fontSize={11} fontWeight="600">Selected</text>
        <circle cx={90} cy={40} r={7} fill="#7c3aed" />
        <text x={103} y={44} fill="#3d5278" fontSize={11} fontWeight="600">Active Step</text>
        {/* Footer */}
        <text x={8} y={68} fill="#7b90b5" fontSize={10}>Drag nodes to reposition</text>
      </g>

      {/* ── Filters ── */}
      <defs>
        <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="4" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.12" />
        </filter>
      </defs>
    </svg>
  );
}
