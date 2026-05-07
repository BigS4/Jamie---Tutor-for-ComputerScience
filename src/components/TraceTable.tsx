/**
 * TraceTable.tsx — Bottom execution-step tracking table.
 *
 * Renders all trace steps as a scrollable table.
 * The active row auto-scrolls into view. Past rows are dimmed.
 *
 * Column labels adapt to the data structure type of the trace
 * (detected from the first step's dsType field). For recursive
 * binary tree traces, "Depth" and "Current Node" make sense;
 * for stack/queue/linked-list, we use operationally appropriate labels.
 *
 * Action cells are color-coded by type for quick visual scanning.
 */

import { useEffect, useRef } from 'react';
import { TraceStep } from '../types/trace';
import { DataStructureType } from '../types/dataStructure';

interface TraceTableProps {
  steps:            TraceStep[];
  currentStepIndex: number;
  isTracing:        boolean;
}

// ── Column label sets per DS ──────────────────────────────────────────────────

interface ColumnLabels {
  depth:       string;
  funcCall:    string;
  currentItem: string;
  action:      string;
  vars:        string;
  returnVal:   string;
}

function getColumnLabels(dsType: DataStructureType | undefined): ColumnLabels {
  switch (dsType) {
    case 'stack':
      return {
        depth:       'Op Step',
        funcCall:    'Operation',
        currentItem: 'Stack Item',
        action:      'Action',
        vars:        'State (top / size)',
        returnVal:   'Result',
      };
    case 'queue':
      return {
        depth:       'Op Step',
        funcCall:    'Operation',
        currentItem: 'Queue Item',
        action:      'Action',
        vars:        'State (front / size)',
        returnVal:   'Result',
      };
    case 'linkedList':
      return {
        depth:       'Step',
        funcCall:    'Operation',
        currentItem: 'Current Node',
        action:      'Action',
        vars:        'Variables',
        returnVal:   'Return',
      };
    case 'binaryTree':
    default:
      return {
        depth:       'Depth',
        funcCall:    'Function Call',
        currentItem: 'Current Node',
        action:      'Action',
        vars:        'Variable Values',
        returnVal:   'Return Value',
      };
  }
}

// ── Action color coding ───────────────────────────────────────────────────────

function getActionClass(action: string): string {
  const a = action.toLowerCase();
  // Null / empty base cases
  if (
    (a.includes('null') || a.includes('empty')) &&
    (a.includes('return') || a.includes('base') || a.includes('check'))
  )
    return 'action-cell--null';
  // Leaf base cases
  if (a.includes('leaf') || (a.includes('base') && !a.includes('null')))
    return 'action-cell--leaf';
  // Return / combine steps
  if (a.includes('return') || a.includes('combine') || a.includes('result'))
    return 'action-cell--return';
  // Recursive descent / pointer following
  if (a.includes('left') || a.includes('right') || a.includes('recurse') || a.includes('go'))
    return 'action-cell--recurse';
  // Push / enqueue / insert entry steps
  if (
    a.includes('enter') ||
    a.includes('push') ||
    a.includes('enqueue') ||
    a.includes('insert') ||
    a.includes('start')
  )
    return 'action-cell--enter';
  // Pop / dequeue / remove operations
  if (a.includes('pop') || a.includes('dequeue') || a.includes('delete') || a.includes('remove'))
    return 'action-cell--remove';
  // Check / guard steps
  if (a.includes('check') || a.includes('full') || a.includes('overflow') || a.includes('underflow'))
    return 'action-cell--check';
  return '';
}

// ── Variable formatter ────────────────────────────────────────────────────────

function formatVariables(vars: Record<string, string | number | null>): string {
  return Object.entries(vars)
    .map(([k, v]) => `${k}=${v ?? 'null'}`)
    .join('  ');
}

// ── Depth formatter ───────────────────────────────────────────────────────────

function formatDepth(depth: number, dsType: DataStructureType | undefined): string {
  if (dsType === 'binaryTree') {
    return '→'.repeat(depth) + (depth > 0 ? ' ' : '') + String(depth);
  }
  return String(depth);
}

// ── Component ──────────────────────────────────────────────────────────────────

export default function TraceTable({ steps, currentStepIndex, isTracing }: TraceTableProps) {
  const activeRowRef = useRef<HTMLTableRowElement>(null);

  useEffect(() => {
    activeRowRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [currentStepIndex]);

  if (!isTracing || steps.length === 0) {
    return (
      <div className="trace-table-empty">
        <span>Execution step tracker — start a trace to see step-by-step execution.</span>
      </div>
    );
  }

  const dsType  = steps[0]?.dsType;
  const labels  = getColumnLabels(dsType);

  return (
    <div className="trace-table-wrapper">
      <table className="trace-table">
        <thead>
          <tr>
            <th className="trace-th trace-th--step">Step</th>
            <th className="trace-th trace-th--depth">{labels.depth}</th>
            <th className="trace-th trace-th--func">{labels.funcCall}</th>
            <th className="trace-th trace-th--node">{labels.currentItem}</th>
            <th className="trace-th trace-th--action">{labels.action}</th>
            <th className="trace-th trace-th--vars">{labels.vars}</th>
            <th className="trace-th trace-th--return">{labels.returnVal}</th>
          </tr>
        </thead>
        <tbody>
          {steps.map((step, idx) => {
            const isActive = idx === currentStepIndex;
            const isPast   = idx < currentStepIndex;
            const actionClass = getActionClass(step.action);

            return (
              <tr
                key={step.stepNumber}
                ref={isActive ? activeRowRef : undefined}
                className={`trace-row ${isActive ? 'trace-row--active' : ''} ${
                  isPast ? 'trace-row--past' : ''
                }`}
              >
                <td className="trace-cell trace-cell--step">{step.stepNumber + 1}</td>
                <td className="trace-cell trace-cell--depth">
                  {formatDepth(step.callDepth, dsType)}
                </td>
                <td className="trace-cell trace-cell--func">
                  <code>{step.functionCall}</code>
                </td>
                <td className="trace-cell trace-cell--node">
                  {step.currentNodeValue !== null && step.currentNodeValue !== undefined ? (
                    <span className="node-badge">{step.currentNodeValue}</span>
                  ) : (
                    <span className="null-badge">null</span>
                  )}
                </td>
                <td className={`trace-cell trace-cell--action ${actionClass}`}>
                  {step.action}
                </td>
                <td className="trace-cell trace-cell--vars">
                  <code>{formatVariables(step.variables)}</code>
                </td>
                <td className="trace-cell trace-cell--return">
                  {step.returnValue !== undefined && step.returnValue !== null ? (
                    <span className="return-badge">{String(step.returnValue)}</span>
                  ) : (
                    <span className="trace-cell--no-return">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
