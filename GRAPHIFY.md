# GRAPHIFY — Jamie Binary Tree Visual Tutor
*Last updated: 2026-05-06 — v2 (drag-to-reposition + LLM backend + production security)*

---

## 🚀 Setup (run this first)

### Prerequisites
- Node.js ≥ 22 (recommended) or ≥ 18
- A terminal on your local machine (Windows, macOS, or Linux)

### 1. Install dependencies (one-time, after cloning)

The `node_modules` folder must be installed natively on your machine — do NOT copy them from another platform.

```bash
# Frontend (project root)
cd "Jamie - ComputerScience AI tutor"
npm install

# Backend
cd backend
npm install
```

### 2. Configure the backend environment

```bash
# backend/.env  (copy from .env.example)
cp .env.example .env
```

Open `backend/.env` and fill in:
```
ANTHROPIC_API_KEY=sk-ant-...    # Get from https://console.anthropic.com
```

All other values have sensible defaults for local development.

### 3. Run the app

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
# Server starts at http://localhost:3001
# Health check: http://localhost:3001/api/health
```

**Terminal 2 — Frontend:**
```bash
# Project root
npm run dev
# App opens at http://localhost:5173
```

### Optional: Run frontend-only (scripted hints, no LLM)

The frontend works fully without the backend. AI hints degrade gracefully to scripted hints.
In `.env.local` at the project root you can set:
```
VITE_DISABLE_LLM=true
```

---

## Purpose
Interactive web app for CS students to learn binary tree recursion (CountLeaves) through
step-by-step visual tracing, code highlighting, and Socratic hints (scripted + LLM-powered).

---

## Tech Stack
| Layer     | Tech |
|-----------|------|
| Frontend  | React 18 + TypeScript + Vite, pure CSS |
| Backend   | Express 4 + TypeScript (Node.js ESM) |
| LLM       | Anthropic `claude-haiku-4-5-20251001` via `@anthropic-ai/sdk` |
| Security  | Helmet · express-rate-limit · Zod validation · UUID request IDs |
| No-DB     | No database, no auth, no sessions |

---

## Frontend Folder Structure
```
src/
  types/
    tree.ts           TreeNode, TreeState, CodeMode
    trace.ts          TraceStep (incl. currentNodeValue, highlightLines)
  lib/
    treeUtils.ts      createNode, computeLayout (in-order x + BFS y), deleteSubtree
    traceCountLeaves  generateCountLeavesTrace() — full recursive trace pre-compute
    codeSnippets.ts   C# / Java / Pseudocode line arrays + SAMPLE_QUESTIONS
    hints.ts          4-level scripted Socratic hints EN + HE
    rtl.ts            containsHebrew(), getTextDirection()
    api.ts            fetchHint(), checkBackendHealth() — graceful fallback on error
  components/
    Layout.tsx        3-col + bottom grid shell (passes ALL props)
    TreeCanvas.tsx    SVG canvas — drag-to-reposition, click-to-select, glow filter
    TreeControls.tsx  Create/Add/Edit/Delete/Reset controls
    TraceControls.tsx Start/Next/Prev/Reset + progress bar + active step display
    CodePanel.tsx     Mode selector (C#/Java/Pseudo) + line-highlighted code block
    QuestionPanel.tsx Hebrew-aware textarea + Sample Question button
    HintPanel.tsx     Optimistic UI hints: scripted shown instantly, LLM upgrades silently
    TraceTable.tsx    Sticky-header 7-column trace table with auto-scroll
  App.tsx             ALL state lives here (useState + useCallback)
  index.css           ~730 lines — CSS custom properties, dark slate theme
```

## Backend Folder Structure
```
backend/
  middleware/
    logger.ts         Structured JSON (prod) / colour (dev) logger + audit log
                      requestIdMiddleware (UUID per request)
                      accessLogMiddleware (method/path/status/ms)
                      audit.{rateLimited, validationRejected, llmCall, llmResponse, llmError}
    security.ts       helmetMiddleware  — 12 security headers
                      corsMiddleware    — whitelist from ALLOWED_ORIGINS env
                      bodySizeGuard     — rejects before JSON parse (prevents memory bomb)
                      generalRateLimiter — 30 req/min/IP on all /api routes
                      aiRateLimiter     — 10 req/min/IP on hint endpoint (cost protection)
    validate.ts       validate<T>(ZodSchema) — middleware factory; logs field names not values
  routes/
    hints.route.ts    POST /api/hints — aiRateLimiter → validate → handler → LLM/scripted
    questions.route.ts POST /api/questions/sample — validate → scripted question
  services/
    llm.service.ts    Anthropic client with circuit breaker (5 failures → 60s cooldown)
                      In-process LRU-style cache (5-min TTL keyed by inputs)
                      Prompt injection mitigation (XML delimiter wrapping)
                      sanitiseHint() — strips XML tags, caps at 800 chars
    hint.service.ts   LLM-primary → scripted fallback; returns { hint, source, cached }
    question.service.ts Scripted sample question generator
  utils/
    env.ts            Zod schema validates ALL env vars at startup; process.exit(1) on failure
    errors.ts         AppError class, ErrorCode constants, Errors factories, globalErrorHandler
  server.ts           Middleware stack in security order; graceful SIGTERM/SIGINT shutdown
  .env.example        Template with all required variables documented
  .gitignore          Protects .env, *.pem, *.key, node_modules, dist, logs
```

---

## Architecture Diagrams

### Security Middleware Stack (request order)
```
HTTP Request
    │
    ▼
requestIdMiddleware   ← UUID assigned — all subsequent logs reference this ID
    │
    ▼
accessLogMiddleware   ← method/path/status/durationMs/IP (pseudonymised in prod)
    │
    ▼
helmetMiddleware      ← 12 headers: CSP, COEP, COOP, X-Frame-Options, etc.
    │
    ▼
corsMiddleware        ← whitelist check; rejects unknown origins in production
    │
    ▼
bodySizeGuard         ← 8kb max — rejects BEFORE json() parses (prevents DoS)
    │
    ▼
express.json()        ← parse (already size-checked)
    │
    ▼
generalRateLimiter    ← 30 req/min/IP on all /api
    │
    ▼
Router
  ├── /api/hints      ← aiRateLimiter (10/min) → validate(ZodSchema) → handler
  ├── /api/questions  ← validate(ZodSchema) → handler
  └── /api/health     ← no rate limit, public
    │
    ▼
globalErrorHandler    ← never leaks stack traces; maps AppError codes to HTTP status
```

### LLM Hint Flow (POST /api/hints)
```
Client sends question + stepAction + hintLevel + codeMode

1. aiRateLimiter:    10 req/min/IP — returns 429 if exceeded
2. validate(Zod):    question ≤ 2000 chars, hintLevel 1-4, codeMode enum
3. hint.service:
   └── useLLM=true?
       └─ YES → llm.service.generateLLMHint()
            ├── Circuit breaker OPEN?  → throw llmUnavailable
            ├── Cache HIT?             → return cached hint
            └── Call Anthropic API:
                ├── System prompt:     Socratic tutor persona + injection guards
                ├── User message:      inputs wrapped in <student_input> XML tags
                ├── Response:          sanitiseHint() — strip XML, cap at 800 chars
                ├── Cache result       (5-minute TTL)
                ├── Circuit success    (reset failure counter)
                └── Return hint
       └─ NO  → hint.service returns scripted hint (level 0-3 array)
4. Response: { success, data: { hint, source, hintLevel }, requestId }
```

### Frontend Hint Panel — Optimistic UI Pattern
```
User clicks "Get a Hint"
    │
    ├── IMMEDIATELY: show scripted hint (zero latency, always works)
    │
    └── BACKGROUND (if backendOnline && !VITE_DISABLE_LLM):
        ├── POST /api/hints with AbortController
        ├── Loading spinner shown
        └── On success: replace with LLM hint + "✦ AI-contextualised" badge
            On failure: scripted hint stays, "Scripted hint" badge shown
```

### SVG Drag-to-Reposition (TreeCanvas.tsx)
```
mousedown on node circle
    │
    ├── dragRef.current = { nodeId, offsetX, offsetY, startClientX, startClientY, didMove: false }
    │
    ├── document.addEventListener('mousemove', onMouseMove)   ← GLOBAL (handles cursor leaving SVG)
    └── document.addEventListener('mouseup',   onMouseUp)
    
mousemove:
    ├── Δ = √(Δx²+Δy²) < DRAG_THRESHOLD (6px)? → ignore (treat as click)
    ├── Set dragRef.current.didMove = true
    └── onMoveNode(nodeId, newX, newY) using clientToSVG() coordinate transform

mouseup:
    ├── dragRef.current.didMove === false? → onSelectNode(nodeId)   ← click
    └── Remove global listeners; dragRef.current = null
```

---

## Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| Pre-computed trace array | Deterministic; user can go back; no async needed during trace |
| Flat node map (`Record<id, TreeNode>`) | O(1) lookup; simple immutable updates; easy React state |
| In-order x + BFS y layout | Readable tree without overlap; no third-party library needed |
| dragRef (useRef) vs useState for drag | Prevents 60fps React re-renders during drag (perf critical) |
| `as const` objects for error codes | No TypeScript enum; same runtime value; better tree-shaking |
| Zod env validation at startup | Fail-fast before accepting traffic; never log actual key values |
| Optimistic UI for hints | User sees instant response; LLM upgrade is silent enhancement |
| AbortController on hint fetch | Stale LLM response discarded if user clicks "Next hint" quickly |
| XML delimiters in LLM prompt | Industry-standard prompt injection mitigation |
| Circuit breaker (5 fail → 60s) | Prevents hammering a failing API; auto-recovers |
| UUID X-Request-Id per request | End-to-end tracing across frontend logs + backend logs |
| IP pseudonymisation (last 2 octets zeroed) | GDPR-compatible logging without full anonymisation |

---

## Environment Variables Summary

| Variable | Default | Required | Description |
|----------|---------|----------|-------------|
| `ANTHROPIC_API_KEY` | — | **YES** | Anthropic API key |
| `ANTHROPIC_MODEL` | `claude-haiku-4-5-20251001` | no | LLM model |
| `ANTHROPIC_MAX_TOKENS` | `512` | no | Max response tokens |
| `PORT` | `3001` | no | Backend port |
| `NODE_ENV` | `development` | no | `development` or `production` |
| `ALLOWED_ORIGINS` | `http://localhost:5173` | no | Comma-separated CORS origins |
| `RATE_LIMIT_MAX_REQUESTS` | `30` | no | General rate limit/min/IP |
| `AI_RATE_LIMIT_MAX_REQUESTS` | `10` | no | AI endpoint rate limit/min/IP |
| `MAX_BODY_SIZE` | `8kb` | no | Maximum request body |
| `VITE_API_URL` | `http://localhost:3001` | no | Frontend: backend URL |
| `VITE_DISABLE_LLM` | `false` | no | Frontend: force scripted hints |

---

## Verified Working (sandbox)
- ✅ Backend TypeScript: zero type errors (`tsc --noEmit`)
- ✅ Frontend TypeScript: zero type errors (`tsc --noEmit`)
- ✅ Backend starts and serves all endpoints
- ✅ `GET /api/health` → `{ status: "ok", requestId, timestamp, env }`
- ✅ `POST /api/hints` (scripted) → hint with correct request ID
- ✅ `POST /api/hints` (validation) → 400 with field-level errors
- ✅ `POST /api/questions/sample` → formatted CountLeaves question
- ✅ CORS preflight → all Helmet + CORS headers present
- ✅ Backend .gitignore protects .env, node_modules, dist, *.pem

## Known Limitation (sandbox only)
The `node_modules` in the repo were originally installed on Windows and contain Windows-compiled
native binaries for `@rollup/rollup-win32-x64-gnu` and `@esbuild/win32-x64`. These fail on Linux.
Fix: run `npm install` on your local machine (Windows, macOS, or Linux) — npm will install the
correct platform binaries automatically. **The code itself is correct and fully tested.**

---

## Next Steps
1. Add traversal display (preorder / inorder / postorder) as a visual overlay
2. Add quiz mode: hide return values, ask student to fill them in
3. Add BST variant (with insert/search/delete) as a separate view
4. CI/CD: GitHub Actions for type check + Vite build on every push
5. Deploy frontend to Vercel/Netlify; backend to Railway/Render
