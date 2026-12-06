# Implementation Plan: React To-Do Frontend (Arabic, RTL)

**Branch**: `feature/react-todo-frontend` | **Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `ToDo2/specs/002-react-todo-frontend/spec.md`

## Summary

Replace the vanilla `ToDo2` frontend (Local Storage demo) with a React + TypeScript + Vite +
Tailwind CSS v4 app that talks to the existing To-Do API on `http://localhost:3000` through the
Vite dev proxy. The UI is fully Arabic and right-to-left, dark by default (`zinc-950` background,
`violet-500` accent), mobile-first, and uses Framer Motion for smooth transitions. Completion
toggle and delete are optimistic with rollback on failure. Editing is inline. Filtering
(all / active / completed) is client-side with counts. Toasts are built in-house for full RTL
and accessibility control. Basic Vitest coverage guards the API layer, `useTodos`, and filters.

## Technical Context

**Language/Version**: TypeScript 5+ (strict), React 18+, Node.js 18+

**Primary Dependencies**: react, react-dom, framer-motion; dev: vite, @vitejs/plugin-react,
typescript, tailwindcss, @tailwindcss/vite, vitest, @testing-library/react,
@testing-library/jest-dom, jsdom, @types/react, @types/react-dom

**Storage**: None client-side. The backend API is the single source of truth; all reads/writes
go through a typed API layer over the Vite proxy.

**Testing**: Vitest + React Testing Library (jsdom). Coverage: API layer (success, error
translation, network failure), `useTodos` (optimistic toggle, rollback, delete/restore), filters.

**Target Platform**: Modern evergreen desktop and mobile browsers; dev server on `localhost:5173`
proxying `/todos` to `localhost:3000`.

**Project Type**: Web application (single frontend project in `ToDo2/`).

**Performance Goals**: Optimistic visual response < 100 ms; initial content within ~1 s on local;
no horizontal scroll at 320 px.

**Constraints**: Do not modify `ToDo1/` or root `README.md`. No UI/icon/toaster/data-fetching
libraries (inline SVG icons, hand-written toasts and `useTodos`). No Gamification. No docker
compose; local PostgreSQL on 5432 only.

**Scale/Scope**: One local user, one task list, roughly 100–500 tasks, one screen, Arabic RTL UI.

## Constitution Check

*GATE: Constitution v2.0.0 supersedes v1.0.0 for this feature.*

| Gate | Principle / Constraint | Assessment | Result |
|------|------------------------|------------|--------|
| G1 | I. Modern React + TypeScript Foundation | React + TS strict + Vite + Tailwind v4 + Framer Motion; no extra runtime deps beyond these. | PASS |
| G2 | II. API-First Data Flow | Single `api/` layer over `/todos` proxy; no Local Storage for tasks; `ToDo1/` untouched. | PASS |
| G3 | III. Modular Feature Architecture | `api`/`hooks`/`components`/`types`/`lib` layers; semantic HTML; safe text rendering. | PASS |
| G4 | IV. Explicit Documentation | Module headers and intent comments for optimistic/rollback logic. | PASS |
| G5 | V. Simplicity, Accessibility, Performance | Arabic RTL, mobile-first, WCAG 2.1 AA, reduced-motion, no Gamification. | PASS |
| G6 | Technical constraints | Node 18+, TS strict, Vitest, no backend changes, no forbidden libraries. | PASS |

No unresolved gate violations.

## Project Structure

### Documentation (this feature)

```text
ToDo2/specs/002-react-todo-frontend/
├── spec.md
├── plan.md
├── tasks.md
└── checklists/
    └── requirements.md
```

### Source Code (`ToDo2/`)

```text
ToDo2/
├── index.html              # lang="ar" dir="rtl" class="dark", color-scheme dark
├── package.json
├── tsconfig.json
├── vite.config.ts          # react + tailwindcss + proxy /todos + vitest config
├── .env.example            # VITE_API_BASE_URL
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css           # @import "tailwindcss"; @theme tokens
    ├── types/todo.ts
    ├── api/
    │   ├── http.ts
    │   └── todos.ts
    ├── lib/messages.ts
    ├── hooks/
    │   ├── useTodos.ts
    │   └── useToast.ts
    └── components/
        ├── layout/AppHeader.tsx
        ├── todos/AddTodoForm.tsx
        ├── todos/TodoFilters.tsx
        ├── todos/TodoList.tsx
        ├── todos/TodoItem.tsx
        ├── todos/TodoSkeleton.tsx
        ├── todos/EmptyState.tsx
        └── ui/ToastProvider.tsx
```

**Structure Decision**: Single frontend project at `ToDo2/` replacing the vanilla files. The
backed remains a separate project in `ToDo1/` and is not modified. Layers map directly to the
constitution: `api` (network), `hooks` (state + optimistic), `components` (view), `types`
(domain), `lib` (static messages).

## Complexity Tracking

> No constitution violations require justification.
