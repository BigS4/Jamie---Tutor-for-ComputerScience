/**
 * App.tsx — Root state container for Jamie CS Tutor.
 *
 * Owns all application state and passes it down to Layout via props.
 * No business logic lives here — only state + handler definitions.
 *
 * State organisation:
 *  ─ Global UI:     activeStructure, codeMode, statusMessage
 *  ─ Backend:       healthStatus (backend + LLM health probe)
 *  ─ Shared trace:  traceSteps, currentStepIndex, isTracing (reset on DS switch)
 *  ─ Binary Tree:   nodes, rootId, selectedNodeId
 *  ─ Stack:         stackState (owned internally by StackControls; passed up via onTraceGenerated)
 *  ─ Queue:         queueState (owned internally by QueueControls)
 *  ─ Linked List:   llState (owned internally by LinkedListControls)
 *  ─ Chat:          chatMessages (owned here; onSendMessage wired to chatApi)
 *
 * DS-specific structural state (items, nodes) lives INSIDE each DS Controls component.
 * App only stores the trace steps produced by those modules + the chat history.
 * This keeps App.tsx lean and lets each module own its own data.
 */

import { useState, useCallback, useEffect } from 'react';
import { TreeNode, CodeMode } from './types/tree';
import { TraceStep } from './types/trace';
import { DataStructureType, DATA_STRUCTURE_LABELS } from './types/dataStructure';
import { ChatMessage, JamieContext } from './types/chat';
import { createNode, computeLayout, deleteSubtree } from './lib/treeUtils';
import { generateCountLeavesTrace } from './lib/traceCountLeaves';
import { checkBackendHealth, HealthStatus } from './lib/api';
import { streamChatMessage } from './lib/chatApi';
import Layout from './components/Layout';

function App() {

  // ── Active data structure ─────────────────────────────────────────
  const [activeStructure, setActiveStructure] = useState<DataStructureType>('binaryTree');

  // ── Binary tree state ─────────────────────────────────────────────
  const [nodes,          setNodes]          = useState<Record<string, TreeNode>>({});
  const [rootId,         setRootId]         = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // ── Shared trace state (reset on DS switch + on explicit reset) ────
  const [traceSteps,        setTraceSteps]        = useState<TraceStep[]>([]);
  const [currentStepIndex,  setCurrentStepIndex]  = useState<number>(-1);
  const [isTracing,         setIsTracing]          = useState<boolean>(false);

  // ── Chat state ────────────────────────────────────────────────────
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  // ── UI state ──────────────────────────────────────────────────────
  const [codeMode,       setCodeMode]       = useState<CodeMode>('csharp');
  const [hintLevel,      setHintLevel]      = useState<number>(0);
  const [hintsVisible,   setHintsVisible]   = useState<boolean>(false);
  const [statusMessage,  setStatusMessage]  = useState<string>('');

  // ── Backend + LLM health (probed every 30 s) ─────────────────────
  const [healthStatus, setHealthStatus] = useState<HealthStatus>({
    backendOnline: false,
    llmOnline:     false,
  });

  useEffect(() => {
    let cancelled = false;
    const probe = async () => {
      const status = await checkBackendHealth();
      if (!cancelled) setHealthStatus(status);
    };
    probe();
    const interval = setInterval(probe, 30_000);
    return () => { cancelled = true; clearInterval(interval); };
  }, []);

  // ── Status toast ──────────────────────────────────────────────────
  const showStatus = useCallback((msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(''), 3000);
  }, []);

  // ═══════════════════════════════════════════════════════════════════
  // Shared trace handlers (work for all DS modules)
  // ═══════════════════════════════════════════════════════════════════

  const handleResetTrace = useCallback(() => {
    setTraceSteps([]);
    setCurrentStepIndex(-1);
    setIsTracing(false);
    setHintLevel(0);
    setHintsVisible(false);
  }, []);

  /**
   * Called by DS Controls components when the student starts a trace.
   * The module generates the steps; App stores and drives navigation.
   */
  const handleTraceGenerated = useCallback((steps: TraceStep[]) => {
    if (steps.length === 0) { showStatus('No trace steps generated.'); return; }
    setTraceSteps(steps);
    setCurrentStepIndex(0);
    setIsTracing(true);
    setHintLevel(0);
    setHintsVisible(false);
    showStatus(`Trace started — ${steps.length} steps total.`);
  }, [showStatus]);

  const handleNextStep = useCallback(() => {
    setCurrentStepIndex(prev => Math.min(prev + 1, traceSteps.length - 1));
  }, [traceSteps.length]);

  const handlePrevStep = useCallback(() => {
    setCurrentStepIndex(prev => Math.max(prev - 1, 0));
  }, []);

  // ═══════════════════════════════════════════════════════════════════
  // Data structure switching
  // ═══════════════════════════════════════════════════════════════════

  const handleActiveStructureChange = useCallback((ds: DataStructureType) => {
    handleResetTrace();
    setActiveStructure(ds);
    setSelectedNodeId(null);
    showStatus(`Switched to ${DATA_STRUCTURE_LABELS[ds]}.`);
  }, [handleResetTrace, showStatus]);

  // ═══════════════════════════════════════════════════════════════════
  // Binary tree operations
  // ═══════════════════════════════════════════════════════════════════

  const refreshLayout = useCallback(
    (updatedNodes: Record<string, TreeNode>, newRootId: string | null) => {
      setNodes(computeLayout(updatedNodes, newRootId));
    },
    []
  );

  const handleCreateRoot = useCallback(() => {
    if (rootId) { showStatus('Root already exists. Delete the tree first to start fresh.'); return; }
    const node = createNode('A');
    const newNodes = { [node.id]: node };
    setNodes(computeLayout(newNodes, node.id));
    setRootId(node.id);
    setSelectedNodeId(node.id);
    showStatus('Root created. Click a node to select it.');
  }, [rootId, showStatus]);

  const handleAddLeft = useCallback(() => {
    if (!selectedNodeId) { showStatus('Select a node first.'); return; }
    if (nodes[selectedNodeId]?.leftId) { showStatus('Left child already exists.'); return; }
    const child = createNode('?');
    refreshLayout(
      { ...nodes, [child.id]: child, [selectedNodeId]: { ...nodes[selectedNodeId], leftId: child.id } },
      rootId
    );
    showStatus(`Left child added to "${nodes[selectedNodeId].value}".`);
  }, [selectedNodeId, nodes, rootId, refreshLayout, showStatus]);

  const handleAddRight = useCallback(() => {
    if (!selectedNodeId) { showStatus('Select a node first.'); return; }
    if (nodes[selectedNodeId]?.rightId) { showStatus('Right child already exists.'); return; }
    const child = createNode('?');
    refreshLayout(
      { ...nodes, [child.id]: child, [selectedNodeId]: { ...nodes[selectedNodeId], rightId: child.id } },
      rootId
    );
    showStatus(`Right child added to "${nodes[selectedNodeId].value}".`);
  }, [selectedNodeId, nodes, rootId, refreshLayout, showStatus]);

  const handleEditNodeValue = useCallback((value: string) => {
    if (!selectedNodeId) return;
    setNodes(prev => ({ ...prev, [selectedNodeId]: { ...prev[selectedNodeId], value } }));
  }, [selectedNodeId]);

  const handleDeleteSelected = useCallback(() => {
    if (!selectedNodeId) { showStatus('Select a node to delete.'); return; }
    if (isTracing) { showStatus('Reset trace before deleting nodes.'); return; }
    const isRoot = selectedNodeId === rootId;
    const updated = deleteSubtree(nodes, selectedNodeId);
    const newRootId = isRoot ? null : rootId;
    refreshLayout(updated, newRootId);
    if (isRoot) setRootId(null);
    setSelectedNodeId(null);
    showStatus(isRoot ? 'Tree cleared.' : 'Node and subtree deleted.');
  }, [selectedNodeId, rootId, nodes, isTracing, refreshLayout, showStatus]);

  const handleResetTree = useCallback(() => {
    handleResetTrace();
    setNodes({});
    setRootId(null);
    setSelectedNodeId(null);
    showStatus('Tree reset.');
  }, [handleResetTrace, showStatus]);

  const handleSelectNode = useCallback((nodeId: string | null) => {
    setSelectedNodeId(nodeId);
  }, []);

  const handleMoveNode = useCallback((nodeId: string, x: number, y: number) => {
    setNodes(prev => ({ ...prev, [nodeId]: { ...prev[nodeId], x, y } }));
  }, []);

  // Binary tree trace (keeps existing generateCountLeavesTrace path)
  const handleStartTreeTrace = useCallback(() => {
    if (!rootId) { showStatus('Build a tree first.'); return; }
    const steps = generateCountLeavesTrace(nodes, rootId);
    handleTraceGenerated(steps);
  }, [nodes, rootId, handleTraceGenerated, showStatus]);

  // ═══════════════════════════════════════════════════════════════════
  // Hints
  // ═══════════════════════════════════════════════════════════════════

  const handleGetHint = useCallback(() => {
    setHintsVisible(true);
    setHintLevel(prev => Math.min(prev + 1, 4));
  }, []);

  const handleHideHints = useCallback(() => {
    setHintsVisible(false);
    setHintLevel(0);
  }, []);

  // ═══════════════════════════════════════════════════════════════════
  // Chat — real streaming via POST /api/chat → SSE chunks
  // ═══════════════════════════════════════════════════════════════════

  const handleSendMessage = useCallback(async (content: string) => {
    const trimmed = content.trim();
    if (!trimmed) return;

    const nowMs = Date.now();
    const userMsg: ChatMessage = {
      id:        `msg_${nowMs}_u`,
      role:      'user',
      content:   trimmed,
      timestamp: nowMs,
    };

    // Unique ID for the in-flight Jamie message so we can update it by chunk.
    const jamieId = `msg_${nowMs + 1}_j`;
    const streamingMsg: ChatMessage = {
      id:          jamieId,
      role:        'jamie',
      content:     '',
      timestamp:   nowMs,
      isStreaming: true,
    };

    // Add user message + empty streaming Jamie message in one atomic update.
    setChatMessages(prev => [...prev, userMsg, streamingMsg]);

    // Build context snapshot at the moment the user sends the message.
    // traceSteps[currentStepIndex] gives the currently active trace step.
    const activeStep =
      isTracing && currentStepIndex >= 0 ? traceSteps[currentStepIndex] : null;

    const context: JamieContext = {
      dataStructure:     activeStructure,
      codeMode,
      currentStepAction: activeStep?.action       ?? null,
      currentNodeValue:  activeStep?.currentNodeValue ?? null,
      traceStepNumber:   isTracing ? currentStepIndex + 1 : null,
      totalSteps:        isTracing ? traceSteps.length    : null,
      isTracing,
    };

    // chatMessages from closure = conversation BEFORE this user message.
    // Manually append userMsg so the backend sees the full history.
    const historyForApi = [...chatMessages, userMsg];

    await streamChatMessage(
      historyForApi,
      context,

      // onChunk — append each SSE token to the streaming bubble
      (chunk: string) => {
        setChatMessages(prev =>
          prev.map(m =>
            m.id === jamieId ? { ...m, content: m.content + chunk } : m
          )
        );
      },

      // onDone — mark bubble as complete
      (_fullText: string) => {
        setChatMessages(prev =>
          prev.map(m =>
            m.id === jamieId ? { ...m, isStreaming: false } : m
          )
        );
      },

      // onError — surface the error inside the bubble
      (error: Error) => {
        setChatMessages(prev =>
          prev.map(m =>
            m.id === jamieId
              ? {
                  ...m,
                  content:     `I encountered an error: ${error.message}`,
                  isStreaming: false,
                  error:       true,
                }
              : m
          )
        );
      }
    );
  }, [
    activeStructure,
    codeMode,
    currentStepIndex,
    isTracing,
    traceSteps,
    chatMessages,
    healthStatus,
  ]);

  const handleClearChat = useCallback(() => {
    setChatMessages([]);
  }, []);

  // ═══════════════════════════════════════════════════════════════════
  // Derived values
  // ═══════════════════════════════════════════════════════════════════

  const currentStep         = isTracing && currentStepIndex >= 0 ? traceSteps[currentStepIndex] : null;
  const activeTraceNodeId   = currentStep?.currentNodeId ?? null;

  const jamieContext: JamieContext = {
    dataStructure:     activeStructure,
    codeMode,
    currentStepAction: currentStep?.action ?? null,
    currentNodeValue:  currentStep?.currentNodeValue ?? null,
    traceStepNumber:   isTracing ? currentStepIndex + 1 : null,
    totalSteps:        isTracing ? traceSteps.length : null,
    isTracing,
  };

  return (
    <Layout
      // Active DS
      activeStructure={activeStructure}
      onActiveStructureChange={handleActiveStructureChange}
      // Tree props
      nodes={nodes}
      rootId={rootId}
      selectedNodeId={selectedNodeId}
      activeTraceNodeId={activeTraceNodeId}
      onSelectNode={handleSelectNode}
      onMoveNode={handleMoveNode}
      onCreateRoot={handleCreateRoot}
      onAddLeft={handleAddLeft}
      onAddRight={handleAddRight}
      onEditNodeValue={handleEditNodeValue}
      onDeleteSelected={handleDeleteSelected}
      onResetTree={handleResetTree}
      // Shared trace
      traceSteps={traceSteps}
      currentStepIndex={currentStepIndex}
      isTracing={isTracing}
      onStartTrace={handleStartTreeTrace}
      onTraceGenerated={handleTraceGenerated}
      onNextStep={handleNextStep}
      onPrevStep={handlePrevStep}
      onResetTrace={handleResetTrace}
      // Code
      codeMode={codeMode}
      onCodeModeChange={setCodeMode}
      // Hints
      hintLevel={hintLevel}
      hintsVisible={hintsVisible}
      onGetHint={handleGetHint}
      onHideHints={handleHideHints}
      // Jamie chat
      chatMessages={chatMessages}
      jamieContext={jamieContext}
      onSendMessage={handleSendMessage}
      onClearChat={handleClearChat}
      // Backend + LLM health
      backendOnline={healthStatus.backendOnline}
      llmOnline={healthStatus.llmOnline}
      llmProvider={healthStatus.provider}
      llmModel={healthStatus.model}
      // Status toast
      statusMessage={statusMessage}
    />
  );
}

export default App;
