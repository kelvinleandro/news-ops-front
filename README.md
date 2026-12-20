# NewsOps Frontend

Editorial web application for **NewsOps** — an internal newsroom fact-checking, editorial archive (RAG), and legal risk review copilot.

Built with **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS 4**, and **shadcn/ui (Base UI)**, designed as a production-grade newsroom workspace in Portuguese (PT-BR) with a complete **Backend-for-Frontend (BFF)** architecture.

> **Companion Backend Repository:** This frontend consumes the NestJS 12 + LangGraph multi-agent API located at **[news-ops-back](https://github.com/kelvinleandro/news-ops-back)**

---

## Key Features

- **Full Next.js 16 BFF Architecture:** All browser requests go through Next.js Route Handlers (`src/app/api/**`). Backend JWTs are stored exclusively in `HttpOnly` cookies (`newsops_session`) and are never exposed to client-side JavaScript. Route protection and zero-flash redirects are handled by Next.js 16 `src/proxy.ts`.
- **Editorial Verifications Dashboard (`/`):** Compact summary indicators (`Aguardando revisão`, `Risco alto`, `Ajustes solicitados`, `Total`), URL-synced status & legal risk filters, paginated editorial table, and clear empty/error states.
- **New Verification Flow (`/verifications/new`):** Supports both raw text submission (with live character limits and Zod validation) and PDF uploads (`multipart/form-data` proxy with `.pdf` and 10 MB validation).
- **Live Multi-Agent Pipeline over SSE (`/verifications/[id]`):** Real-time progress stepper consuming server-sent events via `fetch()` + `ReadableStream` + incremental SSE parser (`src/lib/sse/parse-sse.ts`) with `AbortController` cleanup, automatic hydration upon terminal state, and explicit HTTP error handling (`401`, `404`, `503`).
- **Editorial Reading & Legal Risk Review:**
  - **Claims & Evidences:** Prioritizes `CONTRADICTED` claims with high-contrast visual emphasis, confidence indicators, and differentiated evidence sources (`EDITORIAL_ARCHIVE`, `OFFICIAL_API`, `MCP_TOOL`).
  - **Legal Risk:** Displays consolidated legal assessment, severity-ordered flags, and critical *"Obrigatório ouvir o outro lado"* (right of reply) alerts.
  - **Human-in-the-Loop with RBAC:** Sticky review panel reflecting role permissions (`REPORTER` vs `EDITOR`) — visually disabling and explaining `HIGH` legal risk approval and `REJECTED` actions for reporters while enabling full editorial control for editors.
  - **Immutable Audit Trail & AI Telemetry:** Chronological comparison of AI snapshots vs. human decisions, plus token/cost/latency metrics and expandable agent `toolCalls`.
- **Semantic Editorial Archive (`/archive`):** Vector-search interface over previously published articles with similarity scores and serif excerpts, plus an `EDITOR`-only article ingestion modal.

---

## Tech Stack

- **Framework:** Next.js `16.5.3` (App Router, Turbopack, Cache Components / PPR, `src/proxy.ts`)
- **UI & Styling:** React `19.3.1`, TypeScript `5` (strict), Tailwind CSS `4.3.3`, `shadcn/ui` (Base UI `base-vega`), `lucide-react`, `sonner`
- **Typography:** `Source Serif 4` (editorial headings & citations), `Inter` (UI), `Geist Mono` (metrics, timestamps & audit data)
- **Validation:** `zod`
- **Testing:** `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`

---

## Architecture & Project Structure

```text
src/
  proxy.ts                # Next.js 16 route protection & /login redirect
  app/
    (auth)/login/         # Clean editorial login screen
    (app)/                # Authenticated workspace (Topbar + AuthProvider)
      page.tsx            # Verifications dashboard
      verifications/new/  # New verification (Text & PDF)
      verifications/[id]/ # Detail workspace (SSE, Claims, Legal, Review, Audit, Telemetry)
      archive/            # Editorial archive search & EDITOR ingestion
    api/                  # BFF Route Handlers (auth, health, verifications, SSE proxy, archive)
  components/
    ui/                   # shadcn/ui (Base UI) primitives
    layout/               # Topbar, UserMenu, PageHeader, EmptyState, ErrorState
    editorial/            # Semantic badges (Risk, Verdict, Status, Source, Role)
  features/               # Feature modules (auth, verifications, archive)
  lib/
    bff/                  # HttpOnly session cookie & server-only backend proxy client
    domain/               # Pure RBAC, status classification & PT-BR formatters
    sse/                  # Incremental SSE stream parser
    types/                # Strict TypeScript API contracts

tests/                    # 40 unit & component tests covering RBAC, status, SSE, BFF & critical UI rules
```

---

## Getting Started

### Prerequisites

- **Node.js** `22+` (developed on `v24`)
- Running instance of the **[NewsOps Backend](https://github.com/kelvinleandro/news-ops-back)** (default: `http://localhost:3000`)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

```env
# Server-only URL used by Next.js BFF Route Handlers and Server Components
BACKEND_API_URL=http://localhost:3000
```

### 3. Run in development

The dev server runs on port `3001` by default so it coexists cleanly with the backend on port `3000`:

```bash
npm run dev
```

Open [http://localhost:3001](http://localhost:3001).

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js dev server on port `3001` |
| `npm run build` | Build production bundle with Turbopack & TypeScript check |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npx tsc --noEmit` | Run strict TypeScript type-checking |
| `npm test` | Run Vitest unit & component test suite (40 tests) |
| `npm run test:watch` | Run Vitest in watch mode |

---

## Testing Strategy

Automated tests with **Vitest** and **Testing Library** focus on critical business and architectural rules:

- **RBAC Matrix (`tests/domain/rbac.test.ts`):** Exhaustive validation of `REPORTER` vs `EDITOR` permissions across risk levels and verification statuses.
- **Status & Pipeline (`tests/domain/status.test.ts`):** Terminal vs. in-progress partitioning, LangGraph stage ordering, and PT-BR label coverage.
- **Incremental SSE Parser (`tests/sse/parse-sse.test.ts`):** Chunk fragmentation, multi-event payloads, CRLF handling, and malformed JSON resilience.
- **BFF Session & Error Normalization (`tests/bff/session-and-errors.test.ts`):** Bearer injection, `HttpExceptionFilter` propagation, cookie clearing on `401`, and `503` fallback when upstream is unreachable.
- **Critical UI Flows (`tests/features/*.test.tsx`):** Visual RBAC enforcement in `ReviewPanel`, Text/PDF form validation in `NewVerificationForm`, and `EDITOR`-only archive ingestion permissions.
