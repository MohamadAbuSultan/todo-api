# Tasks: Minimal To-Do API

**Input**: Design documents from `ToDo1/specs/001-todo-api/`

**Prerequisites**: `spec.md`, `plan.md`, `data-model.md`, `contracts/todo-api.json`,
`quickstart.md`, `checklists/requirements.md`, and `.specify/memory/constitution.md` v2.0.0 (all
present; no `research.md` exists or is required).

**Status**: Phases 2–11 are complete. The PostgreSQL migration landed in commit `781b527` and is
verified by `npm test` (120 pass) and `npm run test:postgres` (9 pass) against PostgreSQL 16 on port
5432. The legacy Web Storage work in Phase 7 is recorded for history only; that code was removed by
the migration.

**Path convention**: Paths are relative to the repository root (`/mnt/Back-End/NodeJs/ToDo1`).
Commands run from `ToDo1/`, which is the backend project root. `ToDo2/` is a separate frontend and
is not in scope for these tasks.

## Format: `[ID] [Story] Description`

- **[Story]**: maps a task to a user story (US1–US4) or to infrastructure/docs when no story applies.
- Every task names the exact file path it touches or verifies.

---

## Phase 1: Setup and repository tooling

- [x] **T001**: Create the backend package manifest and scripts in `ToDo1/package.json`, with the
  dependency lock in `ToDo1/package-lock.json`. Verified: `npm test`, `npm run lint`,
  `npm run format:check` all run from `ToDo1/`.
- [x] **T002**: Configure linting and formatting at the repository root in `.eslintrc.json`,
  `.eslintignore`, `.prettierrc`, and `.prettierignore`. Verified: `npm run lint` and
  `npm run format:check` exit 0.
- [x] **T003**: Correct the Spec Kit feature pointer in `.specify/feature.json` (git-ignored local
  state) from `specs/001-todo-api` to `ToDo1/specs/001-todo-api`. Verified:
  `.specify/scripts/bash/check-prerequisites.sh --json --require-spec --require-tasks` resolves the
  backend feature directory.
- [x] **T004**: Replace template placeholders in `.specify/memory/constitution.md` with project
  principles, technical constraints, quality gates, and a version line (now v2.0.0 with six
  principles). Verified: no `[PLACEHOLDER]` tokens remain.

---

## Phase 2: Core application structure

- [x] **T005**: Build the Express app in `ToDo1/src/app.js`: JSON body parsing, security headers,
  static demo, service/router wiring, structured 404 and error handlers. Verified by integration
  tests.
- [x] **T006**: Implement title validation in `ToDo1/src/utils/validation.js` and trimming in
  `ToDo1/src/models/todo-item.js` (`ToDo1/tests/unit/validation.test.js`).
- [x] **T007**: Define the immutable `TodoItem` model in `ToDo1/src/models/todo-item.js`.
- [x] **T008**: Implement the optional Web Storage adapter in `ToDo1/src/storage/local-storage.js`
  with guarded reads and non-fatal write failures (`ToDo1/tests/unit/local-storage.test.js`).
  (Legacy; scheduled for removal by Phase 11.)
- [x] **T009**: Implement create/list/update/delete in `ToDo1/src/services/todo.service.js` with
  repository delegation; load/persist live in the storage-backed repository
  (`ToDo1/tests/unit/todo-service.test.js`, `ToDo1/tests/unit/todo-service-repository.test.js`).
- [x] **T010**: Implement the HTTP routes in `ToDo1/src/api/todo.routes.js` and remove its trailing
  blank line so `format:check` passes; no behavior changed.

---

## Phase 3: US1 — Create a To-Do Item (P1)

- [x] **T011 [US1]**: Contract test for POST /todos in `ToDo1/tests/contract/todo.test.js`.
- [x] **T012 [US1]**: Integration tests for create and validation errors in
  `ToDo1/tests/integration/todo.test.js`.
- [x] **T013 [US1]**: Unit tests for title validation in `ToDo1/tests/unit/validation.test.js`.
- [x] **T014 [US1]**: Provide the ephemeral test server in `ToDo1/tests/helpers/server.js`, used by
  all contract and integration tests.

---

## Phase 4: US2 — List To-Do Items (P1)

- [x] **T015 [US2]**: Integration tests for list, ordering, and empty collection in
  `ToDo1/tests/integration/todo.test.js`.
- [x] **T016 [US2]**: Unit tests for `getAll` in `ToDo1/tests/unit/todo-service.test.js`.

---

## Phase 5: US3 — Update a To-Do Item (P2)

- [x] **T017 [US3]**: Integration tests for PATCH success, title and completion-state updates, and
  unknown-id 404 in `ToDo1/tests/integration/todo-update-delete.test.js`.
- [x] **T018 [US3]**: Unit test for `TodoService.update` persistence in
  `ToDo1/tests/unit/todo-service-repository.test.js`.

---

## Phase 6: US4 — Delete a To-Do Item (P2)

- [x] **T019 [US4]**: Integration tests for DELETE success (200 with deleted item) and unknown-id
  404 in `ToDo1/tests/integration/todo-update-delete.test.js`.
- [x] **T020 [US4]**: Unit test for `TodoService.remove` persistence in
  `ToDo1/tests/unit/todo-service-repository.test.js`.

---

## Phase 7: Legacy optional persistence (superseded; to be removed)

> **Superseded**: These tasks describe the Web Storage implementation that the approved
> PostgreSQL-only requirement prohibits. They are checked because the code exists and its tests
> passed; they are **not** evidence of spec compliance. The migration removes this code in Phase 11.

- [x] **T021**: Unit tests for `LocalStorageStore` (load, save, clear, missing store, quota and
  serialization failures) in `ToDo1/tests/unit/local-storage.test.js`.
- [x] **T022**: Unit tests for repository load/persist, invalid stored entries, custom key, and
  non-fatal write failure in `ToDo1/tests/unit/local-storage-todo-repository.test.js`.
- [x] **T023**: Manual two-process verification of `node --experimental-webstorage
  --localstorage-file=<path> src/app.js` persistence across a restart; result recorded in
  `ToDo1/specs/001-todo-api/quickstart.md`.

---

## Phase 8: Auxiliary browser demo (not part of the API contract)

- [x] **T024**: Provide the static demo in `ToDo1/public/index.html`; it stores data in the
  browser's localStorage and makes no API calls. Documented as auxiliary in `spec.md`, `plan.md`,
  `quickstart.md`, `data-model.md`, and `README.md`.

---

## Phase 9: Documentation alignment

- [x] **T025**: Align `ToDo1/specs/001-todo-api/spec.md` with all four endpoints, opaque ids, and
  unsupported-method 404s. (The persistence wording was later superseded by the approved
  PostgreSQL-only requirement.)
- [x] **T026**: Correct `ToDo1/specs/001-todo-api/data-model.md` (id validation, O(n) lookup,
  persistence/failure semantics, demo-only `completed` flag).
- [x] **T027**: Extend `ToDo1/specs/001-todo-api/contracts/todo-api.json` with PATCH and DELETE,
  the opaque id parameter, and accurate 400 examples. Verified: contract parses as JSON and its
  operations are asserted by `ToDo1/tests/contract/todo.test.js`.
- [x] **T028**: Extend `ToDo1/tests/contract/todo.test.js` with PATCH/DELETE 200 shapes and 404
  shape coverage (contract test count increased by three).
- [x] **T029**: Extend `ToDo1/tests/integration/todo.test.js` with non-object/primitive body
  handling and unsupported-method 404 coverage (integration test count increased by two).
- [x] **T030**: Rewrite `ToDo1/specs/001-todo-api/plan.md` with real paths and dependencies, the
  constitution check, persistence behavior, and an explicit non-goals list.
- [x] **T031**: Rewrite `ToDo1/specs/001-todo-api/quickstart.md` with all four endpoints, the legacy
  Web Storage flags, scenarios, validation commands, and a Verification Record. (Updated on
  2026-12-06 to separate legacy behavior from the approved PostgreSQL target.)
- [x] **T032**: Update `ToDo1/specs/001-todo-api/checklists/requirements.md` with an implementation
  alignment section and corrected notes.
- [x] **T033**: Update `README.md` with backend setup, tests, endpoint summary, persistence caveat,
  the frontend-only live-demo clarification, and the completed backend review record.
- [x] **T034**: Correct the description in `ToDo1/package.json` (package metadata only; no engines
  or dependency change). The 2026-12-06 note described the runtime of that pass; the description now
  states that the API is backed by PostgreSQL.
- [x] **T035**: Rebuild this task ledger with real IDs, verified statuses, and file traceability.
  Verified: task IDs are concrete and sequential; no placeholder-style IDs remain. Files named as
  planned in Phase 11 are explicitly marked as not yet existing.

---

## Phase 10: Final verification

- [x] **T036**: Run `cd ToDo1 && npm test` — 50 tests, 50 pass, 0 fail (2026-11-22 run; see the
  2026-12-06 record below for the current count, 120).
- [x] **T037**: Run `cd ToDo1 && npm run lint` — exit 0, no findings.
- [x] **T038**: Run `cd ToDo1 && npm run format:check` — exit 0, all matched files formatted.
- [x] **T039**: Run `git diff --check` — exit 0, no whitespace errors.
- [x] **T040**: Confirm the Spec Kit prerequisite check resolves `ToDo1/specs/001-todo-api` and
  lists the available docs (data model, contracts, quickstart).

## Phase 11: PostgreSQL persistence migration (implemented and verified)

> **Status**: Complete. `spec.md` (FR-005, FR-014, SC-007) and Constitution v2.0.0 require
> PostgreSQL as the sole authoritative store, and [`plan.md`](plan.md) defines the migration. Every
> task below is checked because T052 passed: `npm test` (120 pass), `npm run test:postgres` (9 pass
> against PostgreSQL 16 on port 5432), lint, format check, and the whitespace check.

- [x] **T041**: Add `ToDo1/docker-compose.yml` with separate development and test PostgreSQL 16
  services on the shared host port 5432 and health checks.
- [x] **T042**: Add `ToDo1/.env.example` documenting `DATABASE_URL`, `TEST_DATABASE_URL`, pool
  settings, and `PORT`.
- [x] **T043**: Implement `ToDo1/src/config/database.js` (replace the empty stub) with validated
  configuration and `pg.Pool` creation.
- [x] **T044**: Add `ToDo1/migrations/001_create_todos.sql` and `ToDo1/src/config/migrate.js`
  (transactional, ordered, repeatable runner).
- [x] **T045**: Implement `ToDo1/src/repositories/postgres-todo-repository.js` with parameterized
  CRUD and `creation_seq` ordering; remove the non-fatal-write exception from
  `ToDo1/src/repositories/todo.repository.js`.
- [x] **T046**: Refactor `ToDo1/src/app.js` into `createApp({ todoService, logger })` plus
  `startServer()` with configuration/connectivity/migration checks, fail-closed startup, and
  graceful `close()`.
- [x] **T047**: Remove `ToDo1/src/repositories/local-storage-todo-repository.js` and
  `ToDo1/src/storage/local-storage.js`, and their unit tests, from the backend runtime.
- [x] **T048**: Update `ToDo1/tests/helpers/server.js` to inject `InMemoryTodoRepository`
  explicitly.
- [x] **T049**: Add `ToDo1/tests/postgres/helpers.js` and
  `ToDo1/tests/postgres/todo-postgres.test.js` covering CRUD, restart persistence, startup
  failures, query failure `500` without fallback, and shutdown.
- [x] **T050**: Add `test:postgres` and `test:all` scripts to `ToDo1/package.json`; keep `npm test`
  isolated from PostgreSQL.
- [x] **T051**: Re-synchronize `quickstart.md`, `data-model.md`, `contracts/todo-api.json`,
  `checklists/requirements.md`, `README.md`, and `package.json` with the implemented PostgreSQL
  behavior, and record real test counts and dates.
- [x] **T052**: Run `npm test`, `npm run test:postgres`, `npm run lint`, `npm run format:check`, and
  `git diff --check`; mark T041–T051 complete only after they pass.

## Dependency notes

- Phases 1–2 are prerequisites for every user story; US1–US4 each have independent integration
  coverage and can be verified separately.
- Documentation tasks follow their corresponding implementation tasks; a documentation task is
  marked complete only after the matching file and tests were verified.
- The final verification phase follows all implementation and documentation tasks.
- Phase 11 depends on Phases 1–2 (tooling and repository boundary). The spec's persistence
  requirements are not complete until T041–T052 pass against real PostgreSQL.

## Verification record

| Check | Command | Result (2026-11-22) |
| --- | --- | --- |
| Tests | `cd ToDo1 && npm test` | 50 tests, 50 pass, 0 fail |
| Lint | `cd ToDo1 && npm run lint` | exit 0, no output |
| Format | `cd ToDo1 && npm run format:check` | exit 0, all matched files formatted |
| Whitespace | `git diff --check` | exit 0 |
| Spec Kit paths | `.specify/scripts/bash/check-prerequisites.sh --json --require-spec --require-tasks` | resolves `ToDo1/specs/001-todo-api` |
| Contract JSON | `node -e "require('./specs/001-todo-api/contracts/todo-api.json')"` | parses successfully |

### Verification record — 2026-11-28 (contract corrections)

| Check | Command | Result |
| --- | --- | --- |
| Tests | `cd ToDo1 && npm test` | 112 tests, 112 pass, 0 fail |
| Lint | `cd ToDo1 && npm run lint` | exit 0, no output |
| Format | `cd ToDo1 && npm run format:check` | exit 0, all matched files formatted |
| Whitespace | `git diff --check` | exit 0 |
| Contract JSON | `node -e "require('./specs/001-todo-api/contracts/todo-api.json')"` | parses successfully |

### Verification record — 2026-12-06 (documentation synchronization)

| Check | Command | Result |
| --- | --- | --- |
| Tests | `cd ToDo1 && npm test` | 120 tests, 120 pass, 0 fail |
| Lint | `cd ToDo1 && npm run lint` | exit 0, no output |
| Format | `cd ToDo1 && npm run format:check` | exit 0, all matched files formatted |
| PostgreSQL | `cd ToDo1 && npm run test:postgres` | not run at that time; see the PostgreSQL integration record below |
| Whitespace | `git diff --check` | exit 0 |

### Verification record — 2026-12-06 (PostgreSQL integration)

| Check | Command | Result |
| --- | --- | --- |
| Tests | `cd ToDo1 && npm test` | 120 tests, 120 pass, 0 fail |
| PostgreSQL | `cd ToDo1 && npm run test:postgres` | 9 tests, 9 pass, 0 fail (PostgreSQL 16, port 5432) |
| Migrations | `cd ToDo1 && npm run migrate` | `Applied migration 001_create_todos.sql`, then `No pending migrations (1 migration(s) already applied)` |
| Lint | `cd ToDo1 && npm run lint` | exit 0, no output |
| Format | `cd ToDo1 && npm run format:check` | exit 0, all matched files formatted |
| Whitespace | `git diff --check` | exit 0 |
| Contract JSON | `node -e "require('./specs/001-todo-api/contracts/todo-api.json')"` | parses successfully |

## Notes

- Phase 11 tasks are checked because the PostgreSQL suite ran against `todo_api_test` on port
  5432: 9 tests, 9 pass, 0 fail.
- The 2026-12-06 pass changes documentation only; no source behavior changed. It labels the
  memory/Web Storage path as legacy and records the approved PostgreSQL target accurately.
- The 2026-11-22 ledger records a documentation-only change: the only source edit was a
  whitespace-only fix in `ToDo1/src/api/todo.routes.js`.
- No product features were added in that pass; the five added tests only observe existing behavior.
- The 2026-11-28 contract corrections change `PATCH` behavior (partial updates) and reject unknown
  request fields on `POST` and `PATCH`; they add no endpoint and touch no database.
- No commit or push was performed.
