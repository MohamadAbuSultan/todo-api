# Tasks: React To-Do Frontend (Arabic, RTL)

**Input**: Design documents from `ToDo2/specs/002-react-todo-frontend/`

**Prerequisites**: [plan.md](./plan.md) (required), [spec.md](./spec.md) (required for user
stories), constitution v2.0.0.

**Tests**: Vitest + React Testing Library (jsdom). Coverage: `src/api/http.test.ts`,
`src/hooks/useTodos.test.ts`, and a filter test. Responsive checks (320/768/1280 px) are manual.

**Organization**: Tasks are grouped by phase and ordered by dependency. All runtime code lives in
`ToDo2/`; `ToDo1/` and the root `README.md` are out of scope.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5)

## Path Conventions

- Frontend root: `ToDo2/`. Backend (untouched): `ToDo1/`.
- Spec artifacts: `ToDo2/specs/002-react-todo-frontend/`.

---

## Phase 1: Setup (Shared Infrastructure)

- [X] T001 [P] Delete legacy `ToDo2/app.js` and `ToDo2/style.css` (Git keeps history).
- [X] T002 [P] Create `ToDo2/package.json` with scripts (dev/build/preview/test) and the exact
  dependency list from the plan.
- [X] T003 [P] Create `ToDo2/vite.config.ts` (react + tailwindcss plugins, `/todos` proxy to
  http://localhost:3000, Vitest jsdom config).
- [X] T004 [P] Create `ToDo2/tsconfig.json` (+ node/types config as needed) with strict mode.
- [X] T005 [P] Create `ToDo2/index.html` with `lang="ar"`, `dir="rtl"`, `class="dark"`, and
  `<meta name="color-scheme" content="dark">`.
- [X] T006 [P] Create `ToDo2/.env.example` with `VITE_API_BASE_URL=http://localhost:3000`.
- [X] T007 [P] Create `ToDo2/src/index.css` with `@import "tailwindcss";` and `@theme` tokens
  (Arabic system font stack, zinc/violet/emerald/rose palette).
- [X] T008 Run `npm install` and confirm the toolchain installs cleanly.

## Phase 2: API Layer

- [X] T009 [P] Create `ToDo2/src/types/todo.ts` (Todo, Filter, TodoPatch).
- [X] T010 [P] Create `ToDo2/src/lib/messages.ts` (all Arabic copy: errors, buttons, empty states).
- [X] T011 Create `ToDo2/src/api/http.ts` (`apiFetch<T>` with JSON handling, `ApiError`, network
  failure translation).
- [X] T012 Create `ToDo2/src/api/todos.ts` (listTodos, createTodo, updateTodo, deleteTodo).
- [X] T013 Create `ToDo2/src/api/http.test.ts` (JSON success, `{error}` failure, network failure).

## Phase 3: State & Interaction

- [X] T014 [P] Create `ToDo2/src/hooks/useToast.ts` (queue, dismiss, auto-dismiss).
- [X] T015 [P] Create `ToDo2/src/components/ui/ToastProvider.tsx` (aria-live, reduced-motion).
- [X] T016 Create `ToDo2/src/hooks/useTodos.ts` (load, create, toggle/edit/remove with optimistic
  updates + snapshot rollback, pendingIds, filter state, 404 refetch).
- [X] T017 Create `ToDo2/src/hooks/useTodos.test.ts` (load, optimistic toggle, rollback on
  failure, delete/restore at original position).

## Phase 4: UI

- [X] T018 [P] Create `ToDo2/src/components/todos/TodoSkeleton.tsx`.
- [X] T019 [P] Create `ToDo2/src/components/todos/EmptyState.tsx`.
- [X] T020 [P] Create `ToDo2/src/components/layout/AppHeader.tsx`.
- [X] T021 [P] Create `ToDo2/src/components/todos/AddTodoForm.tsx` (Enter submit, trim, disable).
- [X] T022 [P] Create `ToDo2/src/components/todos/TodoFilters.tsx` (segmented + counts).
- [X] T023 Create `ToDo2/src/components/todos/TodoItem.tsx` (checkbox, inline edit, delete,
  pending disable).
- [X] T024 Create `ToDo2/src/components/todos/TodoList.tsx` (AnimatePresence, skeleton, empty).
- [X] T025 Create `ToDo2/src/App.tsx` composing header, form, filters, list.
- [X] T026 Create `ToDo2/src/main.tsx` (StrictMode + ToastProvider).
- [X] T027 Create `ToDo2/src/components/TodoFilters.test.tsx` (filter + counts).

## Phase 5: Polish & Verification

- [X] T028 Apply Framer Motion polish (AnimatePresence, layout, useReducedMotion) across list,
  item, and toasts.
- [X] T029 Run `npm test` and ensure all tests pass.
- [X] T030 Run `npm run build` and ensure a clean TypeScript build.
- [X] T031 Manual verification checklist (add/edit/toggle/delete/filter/reload/rollback/320px/
  keyboard) against the running backend.
