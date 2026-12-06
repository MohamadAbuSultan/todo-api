# Implementation Plan: PostgreSQL Persistence Migration

**Feature**: `001-todo-api`

**Working branch**: `feature/postgres-integration`

**Spec**: [spec.md](spec.md)

**Constitution**: `.specify/memory/constitution.md` **v2.0.0**

**Last updated**: 2026-12-06

**Status**: Implemented. PostgreSQL is the sole runtime store as of commit `781b527`; the isolated
suites pass 120/120 and the database suite passes 9/9 against PostgreSQL 16 on port 5432.

**Path convention**: Paths are relative to the repository root (`ToDo1/` is the backend project
root; `ToDo2/` is a separate frontend). Commands below run from `ToDo1/` unless stated otherwise.

## Summary

Migrate the backend from the pre-migration `LocalStorageTodoRepository` runtime to PostgreSQL as the
sole authoritative persistent store.

The migration will:

- Preserve Express, `TodoService`, the Repository abstraction, and the existing HTTP API.
- Add validated database configuration and a PostgreSQL connection pool.
- Add SQL migrations and a `PostgresTodoRepository`.
- Fail startup before accepting requests when configuration, connectivity, or migrations fail.
- Remove backend LocalStorage/Web Storage persistence and its non-fatal failure behavior.
- Keep existing unit, contract, and HTTP integration tests isolated through an injected in-memory
  test repository.
- Add real PostgreSQL integration tests using Docker Compose.
- Preserve all existing validation rules, response formats, and HTTP status codes.

This document describes the migration that has since been implemented. Completeness is established
by the recorded test runs (`npm test`, `npm run test:postgres`), not by this plan.

## Clarified Decisions and Assumptions

These clarifications are part of the reviewed plan and do not change the approved API requirements:

1. **SC-005 interpretation**: SC-005 means API clients require no additional client-side
   configuration to use the documented endpoints. It does **not** mean the server can start without
   `DATABASE_URL`. Server startup remains subject to Constitution Principle IV.
2. **Legacy data import**: Automatic import or migration of legacy browser LocalStorage data into
   PostgreSQL is out of scope. This plan covers the backend storage-engine migration only.
3. **Configuration defaults are proposals, not immutable architecture**: PostgreSQL 16,
   `DATABASE_URL`, `TEST_DATABASE_URL`, separate development and test databases, a single host port
   `5432`, and the proposed pool defaults are documented defaults. They may be adjusted during
   implementation review when the engineering reason is recorded, as long as the approved decisions
   and Constitution remain satisfied.
4. **Test doubles are not production storage**: `InMemoryTodoRepository` and other test doubles may
   remain in isolated tests only. They are not evidence of production persistence and are never
   selected by application startup.
5. **No production deployment decision**: Docker Compose is local development and test tooling only.
   This feature does not introduce hosting, deployment, or production infrastructure decisions.

## Current Implemented State

The following behavior exists and is covered by the current passing test suite (120 tests on
2026-12-06):

- `GET /todos`
- `POST /todos`
- `PATCH /todos/:id`
- `DELETE /todos/:id`
- Title trimming and validation.
- Boolean completion-state validation.
- Rejection of unknown request fields.
- Structured `{ "error": "..." }` responses.
- `201` create, `200` list/update/delete, `400` validation, `404` not-found/unrouted, and generic
  `500` handling.
- `TodoService` delegates persistence to an injected repository.
- `InMemoryTodoRepository` supports isolated tests.
- `LocalStorageTodoRepository` was the application default before this migration, keeping records
  in memory with optional Web Storage write-through; the migration removed it.
- The browser demo in `public/index.html` uses browser localStorage independently of the API.

Pre-migration repository state, as recorded when this plan was written:

- `pg@8.23.1` is present as an uncommitted dependency.
- `src/config/database.js` exists as an uncommitted, empty file.
- There is no PostgreSQL repository, pool configuration, schema, migration, Docker Compose file, or
  PostgreSQL integration test.
- Docker and `docker compose` are not available in the current execution environment.
- `psql` 16.15 is installed.
- `quickstart.md`, `data-model.md`, `tasks.md`, the checklist, the contract description, and README
  labeled the memory/Web Storage path as legacy and recorded PostgreSQL as the approved target.
  They now describe the migrated, verified behavior.

## Technical Context

| Area | Before | After |
| --- | --- | --- |
| Language | Node.js 18+, CommonJS | Unchanged |
| HTTP | Express 4 | Unchanged |
| Business logic | `TodoService` | Unchanged |
| Persistence boundary | Repository contract | Same contract semantics; PostgreSQL implementation added |
| Runtime storage | LocalStorage/Web Storage write-through memory | PostgreSQL only |
| Test storage | InMemory and fake storage | InMemory/test doubles for isolated tests; real PostgreSQL for database integration tests |
| Database driver | `pg` installed but unused | `pg.Pool` used by the PostgreSQL repository |
| Migrations | None | Ordered SQL files with a small transactional runner |
| Local database | None | Docker Compose PostgreSQL services |
| Test runner | `node --test` | Unchanged |
| Build step | None | None |
| Authentication / multi-user | Out of scope | Unchanged |
| Deployment / hosting | Out of scope | Unchanged |

No ORM, migration framework, `dotenv`, application container service, or production deployment
component is proposed.

## Constitution Check

Checked against `.specify/memory/constitution.md` **v2.0.0**:

| Principle | Plan compliance |
| --- | --- |
| **I. Documentation Accuracy and Status Integrity** | The plan separates existing behavior from planned behavior. PostgreSQL tasks are marked complete only after `npm run test:postgres` passed against a real database, and the affected documents were updated in the same change. |
| **II. Stable Architecture and Minimal Dependencies** | Express, `TodoService`, and Repository are preserved. `pg` is the only additional runtime dependency already present. No ORM, build step, or new application architecture is introduced. |
| **III. Tested Observable Behavior** | Existing isolated tests remain. Real PostgreSQL tests are required for persistence, startup failure, query failure, no-fallback behavior, and shutdown before completion. |
| **IV. PostgreSQL-Only Persistence and Fail-Closed Startup** | The application will validate configuration, establish connectivity, and run migrations before listening. LocalStorage/Web Storage will be removed from the backend runtime. InMemory remains test-only. |
| **V. Database Error Confidentiality** | SQL values are parameterized. Database failures return generic 500 responses. Connection strings, credentials, SQL, stack traces, and driver details are not returned to clients. |
| **VI. API Contract Independent of Auxiliary Demos** | `public/index.html` and `ToDo2` remain auxiliary browser demos. Their localStorage is not backend persistence and is not changed by this feature. |
| **Technical Constraints** | Docker Compose is local development/test tooling only. Authentication, multi-user behavior, health-check endpoints, and production hosting remain out of scope. |
| **Workflow and Quality Gates** | Implementation must use reviewed pull requests, synchronized documentation, verified task statuses, and small reviewable phases. |

**Gate result**: The proposed design has no constitutional violations. The **current implementation**
remains non-compliant with Principle IV until the migration is completed and verified.

## Project Structure

### Documentation (this feature)

```text
ToDo1/specs/001-todo-api/
├── spec.md                      # Observable behavior and acceptance criteria
├── plan.md                      # This file
├── data-model.md                # Entity, validation, and storage behavior
├── quickstart.md                # Setup, endpoints, scenarios, verification record
├── tasks.md                     # Task ledger with traceability and statuses
├── contracts/
│   └── todo-api.json            # OpenAPI 3.0 contract
└── checklists/
    └── requirements.md          # Spec quality and implementation alignment
```

There is no `research.md`; no additional research artifact is required by this plan.

### Planned Source Code and Test Structure

```text
ToDo1/
├── .env.example                 # Documented local defaults; no automatic loading
├── docker-compose.yml           # Local development and test PostgreSQL services
├── migrations/
│   └── 001_create_todos.sql     # Initial PostgreSQL schema
├── package.json                 # Scripts and existing pg dependency
├── package-lock.json
├── public/
│   └── index.html               # Auxiliary browser demo (unchanged)
├── src/
│   ├── app.js                   # Pure createApp plus async startup/shutdown lifecycle
│   ├── api/
│   │   └── todo.routes.js       # Existing routes, unchanged behavior
│   ├── config/
│   │   ├── database.js          # Database configuration and pg.Pool creation
│   │   └── migrate.js           # Transactional SQL migration runner
│   ├── models/
│   │   └── todo-item.js         # Existing model, unchanged
│   ├── repositories/
│   │   ├── todo.repository.js   # Repository contract; no non-fatal persistence exception
│   │   ├── in-memory-todo-repository.js   # Isolated test double only
│   │   └── postgres-todo-repository.js    # PostgreSQL implementation
│   ├── services/
│   │   └── todo.service.js      # Existing service, unchanged
│   └── utils/
│       └── validation.js        # Existing validation, unchanged
└── tests/
    ├── contract/todo.test.js
    ├── helpers/server.js        # Explicit InMemory TodoService injection
    ├── integration/todo.test.js
    ├── integration/todo-update-delete.test.js
    ├── postgres/
    │   ├── helpers.js
    │   └── todo-postgres.test.js
    └── unit/
        ├── database-config.test.js
        ├── in-memory-todo-repository.test.js
        ├── postgres-todo-repository.test.js
        ├── repository-contract.test.js
        ├── todo-item.test.js
        ├── todo-service-repository.test.js
        ├── todo-service.test.js
        └── validation.test.js
```

**Structure decision**: Keep the single backend project and existing HTTP/service/model layers.
PostgreSQL access is added behind the existing Repository contract. Docker Compose and migrations
are local infrastructure for this feature, not a new production architecture.

## Target Architecture

```text
Process startup: src/app.js
  -> loadDatabaseConfig(env)
  -> create pg.Pool
  -> SELECT 1
  -> runMigrations(pool)
  -> new PostgresTodoRepository({ pool })
  -> new TodoService({ repository })
  -> createApp({ todoService, logger })
  -> app.listen(...)

Request path:
  Routes
    -> TodoService
       validation and business rules
    -> PostgresTodoRepository
       parameterized SQL
    -> PostgreSQL

Shutdown:
  SIGINT/SIGTERM or test close()
    -> server.close()
    -> pool.end()
```

### Required lifecycle refactoring

`src/app.js` created a default LocalStorage-backed application at module import time before this
migration. That behavior was removed.

Planned exports:

- `createApp({ todoService, logger })`
  - Pure Express application construction.
  - Requires an injected `TodoService`.
  - Does not read database configuration or create a pool.
- `startServer(options)`
  - Asynchronous composition root.
  - Creates and validates the pool, runs migrations, constructs the service, and starts listening.
  - Returns the server, pool, application, and an idempotent `close()` function for tests and
    shutdown.
  - Throws on startup failure instead of calling `process.exit()` directly.
- The CLI `require.main === module` path catches startup failures, logs a sanitized message, sets a
  nonzero exit code, and never starts listening without PostgreSQL.

The module-level `app` instance/export will be removed. This is justified because import-time
storage construction would otherwise create unwanted database connections in isolated tests and
prevent reliable startup/restart testing.

## Database Configuration and Pool Lifecycle

### Environment configuration

`src/config/database.js` will provide configuration parsing and pool creation.

Required:

- `DATABASE_URL`
  - Must use `postgres:` or `postgresql:`.
  - Must identify a server and database.
  - Must not appear in thrown errors or logs.

Optional, documented proposed defaults:

| Variable | Default | Validation |
| --- | ---: | --- |
| `PGPOOL_MAX` | `10` | Positive integer |
| `PGPOOL_CONNECTION_TIMEOUT_MS` | `5000` | Positive integer |
| `PGPOOL_IDLE_TIMEOUT_MS` | `30000` | Non-negative integer |
| `PORT` | `3000` | Existing behavior preserved |

`TEST_DATABASE_URL` is used only by PostgreSQL integration tests. It is not an application fallback
and is never selected automatically by production startup.

The application will not automatically load `.env`; this avoids a new dependency and preserves Node
18 compatibility. `.env.example` documents values, while developers export them through their shell
or process manager.

### Pool lifecycle

- One `pg.Pool` is created per application startup.
- The same pool is shared by the PostgreSQL repository.
- No pool is created when `createApp` or repository modules are imported.
- Startup executes `SELECT 1` before migrations and before listening.
- Pool creation/connectivity/migration failures close any partially initialized resources and reject
  startup.
- A pool-level error listener records sanitized operational diagnostics without activating fallback
  storage.
- Graceful shutdown stops the HTTP listener first, waits for active requests to finish, then calls
  `pool.end()`.
- Test helpers use the same `close()` path to prevent leaked sockets and hanging test processes.

## Schema and Migration Strategy

### Proposed table

```sql
CREATE TABLE todos (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL CHECK (btrim(title) <> ''),
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  creation_seq BIGINT GENERATED ALWAYS AS IDENTITY UNIQUE
);
```

Design decisions:

- **`id TEXT`**, not `UUID`: preserves the existing opaque-identifier contract. Arbitrary unknown
  identifiers must produce `404`, not a PostgreSQL UUID-cast error.
- **`title TEXT`**: preserves the unlimited-length requirement. The check is defense-in-depth;
  `TodoService` remains responsible for API validation and trimming.
- **`completed BOOLEAN DEFAULT FALSE`**: preserves the model default.
- **`creation_seq`**: provides deterministic insertion ordering. It is internal and is never
  returned by the API. A timestamp alone would not guarantee exact ordering for equal timestamps.

### Migration tracking

A small internal table records applied migrations:

```sql
CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### Files and execution

- `ToDo1/migrations/001_create_todos.sql` — initial schema.
- `ToDo1/src/config/migrate.js` — migration runner.
- Migration files are ordered lexicographically by filename.
- Each migration runs in its own transaction and is recorded only after success.
- A failed statement rolls back that migration and rejects startup.
- Re-running an applied migration is a no-op.
- Startup runs migrations before accepting requests.
- Concurrent multi-instance deployment migration coordination is out of scope for this
  local-development feature.
- No down-migration or migration framework is introduced in the current scope.

**Tradeoff**: A small runner is justified for the current single-schema migration because it avoids
a new dependency. A dedicated migration tool should be reconsidered only if migration complexity
materially increases.

## PostgreSQL Repository Responsibilities

New file: `src/repositories/postgres-todo-repository.js`.

The implementation receives `{ pool }` and implements the existing contract without changing
`TodoService`.

| Method | Responsibility |
| --- | --- |
| `create(todo)` | Parameterized `INSERT ... RETURNING id, title, completed`; defaults omitted `completed` to `false`; returns the stored record |
| `findAll()` | `SELECT id, title, completed FROM todos ORDER BY creation_seq ASC` |
| `findById(id)` | Parameterized lookup by text `id`; returns a record or `null` |
| `update(id, changes)` | One parameterized `UPDATE ... RETURNING`; updates only supplied `title`/`completed`; returns `null` when no row matches |
| `remove(id)` | `DELETE ... RETURNING`; returns the deleted record or `null` |

Repository invariants:

- No in-memory collection or cache.
- No LocalStorage/Web Storage access.
- No catch-and-succeed behavior.
- Unexpected database errors reject and propagate to `TodoService` and the central error handler.
- Dynamic update columns come only from a fixed repository-owned mapping for `title` and
  `completed`.
- User values are never interpolated into SQL text.
- An empty update is not converted into a full-record overwrite.
- Unknown ids map to `null`, preserving service-level `404` behavior.
- Returned objects contain only `id`, `title`, and `completed`; `creation_seq` never leaks into
  responses.

`src/repositories/todo.repository.js` will retain the existing method contract but remove the
deliberate exception permitting non-fatal persistence writes.

## Startup, Failure, and Shutdown Semantics

### Startup must fail when

- `DATABASE_URL` is missing.
- `DATABASE_URL` is malformed or uses an unsupported scheme.
- Pool options are invalid.
- PostgreSQL cannot be reached within the configured connection timeout.
- Authentication or database selection fails.
- Any migration fails.

In every case:

- No HTTP listener is started.
- No in-memory or LocalStorage repository is constructed.
- Partially created resources are closed.
- The CLI exits nonzero.
- Logs contain a safe operational message without the connection URL or credentials.

### After successful startup

- Query/connection failures reject the repository operation.
- The affected request returns `{ "error": "Internal server error" }` with status `500`.
- Existing `400` and `404` behavior remains unchanged.
- The process is not required to crash after a post-startup query failure; this matches
  Constitution v2.0.0.
- No fallback or silent memory copy is allowed.

### Graceful shutdown

`startServer()` will expose an idempotent `close()` used by signal handlers and tests.

Shutdown order:

1. Stop accepting new HTTP connections using `server.close()`.
2. Allow active requests to finish.
3. Close the PostgreSQL pool using `pool.end()`.
4. Resolve only after both operations complete.
5. Set a nonzero exit code if shutdown itself fails.

The signal handlers for `SIGINT` and `SIGTERM` must not be registered during isolated `createApp()`
tests.

## Test Isolation Strategy

### Existing isolated tests

The existing unit, contract, and HTTP integration tests must remain independent of Docker,
PostgreSQL configuration, and network availability.

`tests/helpers/server.js` will construct:

```text
InMemoryTodoRepository
  -> TodoService
  -> createApp({ todoService, logger })
```

Consequences:

- Existing contract and HTTP integration tests keep their current assertions and expected behavior.
- `createApp()` no longer creates a default production repository.
- No `DATABASE_URL` is needed for `npm test`.
- InMemory remains a test double only and is never imported by application startup.
- Current validation, response, and status-code tests remain regression coverage for the HTTP
  contract.

### PostgreSQL integration tests

Database tests will live under `tests/postgres/` and run through a separate script.

To preserve Node 18 compatibility and avoid cross-file database races, the initial real-database
suite will be a single sequential test file:

- `tests/postgres/todo-postgres.test.js`
- `tests/postgres/helpers.js`

The suite will:

- Require `TEST_DATABASE_URL`.
- Fail clearly when it is missing or PostgreSQL is unavailable; it must not silently skip and
  report success.
- Run migrations using the production migration runner.
- Clean only the dedicated test database.
- Use the same `startServer()` and `close()` lifecycle as production.
- Never use `DATABASE_URL` or the development database.
- Avoid parallel execution against the shared test schema.

### Package scripts

Planned scripts:

```text
test             Existing isolated unit/contract/HTTP integration suites only
test:postgres    Sequential real-PostgreSQL integration suite
test:all         npm test followed by npm run test:postgres
```

The exact `test` script will enumerate the existing unit/contract/integration paths so
`tests/postgres/` is excluded from the isolated run.

## Required Real-PostgreSQL Tests

### Repository behavior

- Create returns the stored record and defaults `completed` to `false`.
- `findAll` returns records in creation order.
- `findById` returns a record or `null`.
- Partial updates preserve unspecified columns.
- Unknown update/delete ids return `null`.
- Delete returns the deleted record.
- Repository methods reject on real SQL/database errors.

### Startup failures

- Missing `DATABASE_URL` rejects before listening.
- Invalid `DATABASE_URL` rejects before listening.
- Unreachable PostgreSQL rejects before listening.
- Migration failure rejects before listening.
- Startup errors do not contain credentials or the full connection string.
- The CLI process exits nonzero and does not open the HTTP port.

### Persistence across application restarts

1. Start against the real test database.
2. Create several items through the API.
3. Close the HTTP server and pool.
4. Start a new server and pool against the same database.
5. Verify all items and their creation order are preserved.
6. Verify update/delete state is also preserved.

This tests application restart, not deletion or reset of the PostgreSQL container.

### Database/query failure after startup

- Start successfully against the real test database.
- Induce a deterministic database failure in the isolated test schema, such as dropping the test
  table.
- Verify the affected request returns `500` with `{ "error": "Internal server error" }`.
- Verify the response contains no SQL, table name, stack trace, driver detail, host, port, or
  credentials.
- Verify no data is written to an alternative store.
- Restore the schema during cleanup.

### Shutdown

- `close()` stops the listener and ends the pool.
- Repeated `close()` calls are safe.
- No open database handles keep the test process alive.

## Docker Compose and Local Environment

New file: `ToDo1/docker-compose.yml`.

Proposed default services:

| Service | Purpose | Host port | Storage |
| --- | --- | ---: | --- |
| `postgres` | Development database | `5432` | Named persistent volume |
| `postgres-test` | Destructive integration-test database | `5432` | Ephemeral/tmpfs storage |

Both services publish host port `5432` and run PostgreSQL 16 with local-only credentials, so only
one of them can be up at a time. Container
`pg_isready` healthchecks are local tooling, not API health-check endpoints.

**Why two services**: integration tests will truncate/drop/recreate test objects. A separate
service prevents accidental destruction of development data and allows test failures without
weakening no-fallback assertions.

New file: `ToDo1/.env.example`, documenting proposed defaults:

```text
DATABASE_URL=postgresql://todo:todo@localhost:5432/todo_api
TEST_DATABASE_URL=postgresql://todo:todo@localhost:5432/todo_api_test
PGPOOL_MAX=10
PGPOOL_CONNECTION_TIMEOUT_MS=5000
PGPOOL_IDLE_TIMEOUT_MS=30000
PORT=3000
```

The application itself remains outside Docker. No production image, deployment manifest, hosting
choice, or production Compose profile is introduced.

## Security Requirements

- Parameterize every SQL value.
- Use a fixed allowlist for update columns.
- Keep identifiers as text to avoid UUID-cast information leakage and behavior changes.
- Never return PostgreSQL errors directly to clients.
- Return generic `{ "error": "Internal server error" }` for database/internal failures.
- Do not log `DATABASE_URL`, parsed configuration objects, passwords, or request bodies.
- Server-side diagnostics may include safe error codes/messages after credential redaction.
- Use least-privilege local database credentials where practical; local example credentials are
  development-only.
- Do not commit actual `.env` files.
- Keep existing security headers and `x-powered-by` removal.
- Do not add authentication or multi-user fields/endpoints.

## Implementation Phases and Expected Files

### Phase 1 — Database tooling, configuration, and migrations

Expected files:

- `ToDo1/docker-compose.yml` — new
- `ToDo1/.env.example` — new
- `ToDo1/migrations/001_create_todos.sql` — new
- `ToDo1/src/config/database.js` — replace empty stub
- `ToDo1/src/config/migrate.js` — new
- `ToDo1/tests/unit/database-config.test.js` — new
- `ToDo1/tests/postgres/helpers.js` — new

Exit criteria:

- Configuration validation is tested.
- Docker Compose defines isolated development/test databases.
- Migrations apply transactionally and are repeatable.
- Startup helpers do not create import-time connections.

### Phase 2 — PostgreSQL repository

Expected files:

- `ToDo1/src/repositories/postgres-todo-repository.js` — new
- `ToDo1/src/repositories/todo.repository.js` — remove non-fatal-write exception
- `ToDo1/tests/unit/postgres-todo-repository.test.js` — new, SQL mapping/failure tests with a test
  double
- `ToDo1/tests/unit/repository-contract.test.js` — include PostgreSQL contract compliance
- `ToDo1/tests/postgres/todo-postgres.test.js` — new, real repository CRUD coverage

Exit criteria:

- All five repository methods work against real PostgreSQL.
- Creation order, partial updates, and unknown-id `null` behavior match the existing contract.
- No non-PostgreSQL store is used.

### Phase 3 — Application lifecycle and isolated existing tests

Expected files:

- `ToDo1/src/app.js` — pure `createApp`, asynchronous `startServer`, CLI startup, and graceful
  shutdown
- `ToDo1/tests/helpers/server.js` — explicit InMemory test injection
- `ToDo1/tests/postgres/todo-postgres.test.js` — startup, restart, failure, and shutdown scenarios
- `ToDo1/package.json` — `test`, `test:postgres`, and `test:all` scripts

Exit criteria:

- Existing isolated tests pass without PostgreSQL or `DATABASE_URL`.
- Valid startup listens only after connectivity and migrations succeed.
- Invalid startup never listens and never starts with fallback storage.
- Graceful shutdown releases HTTP and database resources.

### Phase 4 — Remove legacy backend persistence

Expected files:

- Delete `ToDo1/src/repositories/local-storage-todo-repository.js`
- Delete `ToDo1/src/storage/local-storage.js`
- Delete `ToDo1/tests/unit/local-storage-todo-repository.test.js`
- Delete `ToDo1/tests/unit/local-storage.test.js`
- Update `ToDo1/tests/unit/repository-contract.test.js`

Exit criteria:

- No backend production import or runtime path references LocalStorage/Web Storage.
- InMemory remains only in isolated tests.
- `public/index.html` remains unchanged as an auxiliary browser demo.
- All remaining isolated tests pass.

This removal is justified by the approved prohibition on LocalStorage/Web Storage backend
persistence. It is not an unrelated deletion.

### Phase 5 — Documentation and verification

Expected files:

- `ToDo1/specs/001-todo-api/data-model.md` — PostgreSQL schema, internal ordering field, and
  constraints
- `ToDo1/specs/001-todo-api/quickstart.md` — Docker Compose, environment, startup, tests, and
  restart/failure validation
- `ToDo1/specs/001-todo-api/contracts/todo-api.json` — update only the outdated storage
  description; paths/schemas/status codes unchanged
- `ToDo1/specs/001-todo-api/checklists/requirements.md` — revalidate against Constitution v2.0.0
  and actual verification
- `ToDo1/specs/001-todo-api/tasks.md` — regenerate through `/speckit.tasks`; implementation tasks
  remain unchecked until verified
- `README.md` — local setup and persistence behavior
- `ToDo1/package.json` — update outdated package description
- `ToDo1/specs/001-todo-api/plan.md` — update only if approved decisions or verification records
  change

Exit criteria:

- Documentation matches implemented behavior.
- No document claims success before real PostgreSQL tests pass.
- `npm test`, `npm run test:postgres`, `npm run lint`, `npm run format:check`, and
  `git diff --check` pass.
- Actual test counts and dates are recorded.

## Dependencies

Phase order:

```text
Phase 1 database tooling
  -> Phase 2 PostgreSQL repository
    -> Phase 3 lifecycle and test isolation
      -> Phase 4 legacy persistence removal
        -> Phase 5 documentation and final verification
```

External requirements:

- Docker Engine with the Compose plugin.
- Ability to pull the PostgreSQL image selected during implementation review.
- Available local ports for the selected development/test database mappings.
- `TEST_DATABASE_URL` for database-backed tests.

**Current environment blocker**: `docker` and `docker compose` are not installed. Real PostgreSQL
verification cannot be completed here until Docker Compose is available. This must block completion
of PostgreSQL tasks rather than cause a fallback to another test storage mechanism.

## Architectural Tradeoffs, Risks, and Complexity Tracking

| Decision / risk | Tradeoff or mitigation |
| --- | --- |
| Custom SQL migration runner | Avoids a dependency and is sufficient for the current schema; documented transactional behavior is required |
| Two PostgreSQL services | Slightly more local resources, but prevents destructive tests from touching development data |
| `id TEXT` instead of `UUID` | Preserves opaque ids and `404` behavior; uniqueness is enforced by the primary key |
| Internal identity sequence | Adds an internal column but guarantees creation order without changing API responses |
| Startup lifecycle refactor | Changes the module export/composition path, but is necessary to remove import-time storage and test restart/failure behavior |
| Automatic startup migrations | Convenient locally, but every failure must abort startup; concurrent production migration policy is intentionally out of scope |
| Separate `test:postgres` script | Keeps `npm test` fast and isolated; final completion requires both test commands |
| Shared test database | Requires sequential integration tests and careful cleanup; never use the development database |
| Pool timeouts | Prevents indefinite startup hangs; values must be validated and documented |
| Existing uncommitted `pg` and empty config file | Treat as incomplete work to review and replace, not as implemented functionality |
| Docker unavailable in current environment | Real integration verification is blocked until Docker Compose is installed; no alternate persistence may be used as evidence |
| Proposed configuration defaults changing | Defaults are recorded in this plan and `.env.example`; changes must remain consistent with Constitution v2.0.0 |

## Acceptance Criteria

The migration is acceptable only when all of the following are verified:

1. PostgreSQL is the only backend runtime persistent store.
2. No application startup or request path constructs LocalStorage/Web Storage/InMemory fallback
   storage.
3. Missing/invalid database configuration causes nonzero startup failure before listening.
4. Unreachable PostgreSQL or failed migrations cause nonzero startup failure before listening.
5. Valid configuration starts only after connectivity and migrations succeed.
6. All existing API validation, response shapes, and status codes remain unchanged.
7. Existing isolated tests pass without Docker or `DATABASE_URL`.
8. Real PostgreSQL CRUD/repository tests pass.
9. Items and creation order survive an application restart.
10. A real database/query failure returns generic `500` without internal details or fallback.
11. Graceful shutdown closes the server and pool without hanging tests.
12. `npm test` and `npm run test:postgres` both pass; `test:postgres` never silently skips missing
    database verification.
13. `npm run lint`, `npm run format:check`, and `git diff --check` pass.
14. Docker Compose, environment, quickstart, data model, README, contract description, checklist,
    and verification records are synchronized.
15. No authentication, multi-user, health-check endpoint, production deployment, hosting, or legacy
    LocalStorage data import functionality is added.

## Remaining Conflicts or Unresolved Decisions

- **Spec/Constitution conflict**: None after the approved SC-005 clarification. API clients require
  no additional client-side configuration; the server still requires `DATABASE_URL` before startup.
- **Legacy LocalStorage data**: Resolved as out of scope. No automatic import or migration into
  PostgreSQL is planned.
- **Docker availability**: Docker Compose is an approved requirement, but Docker is unavailable in
  the current environment. This remains an operational prerequisite, not a design conflict.
- **Reviewable proposed defaults**: PostgreSQL version, `DATABASE_URL`, `TEST_DATABASE_URL`,
  separate development/test databases, host ports, and pool defaults are documented proposals. They
  require implementation review but are not immutable architectural requirements.
- **Existing uncommitted changes**: `pg`, `package-lock.json`, and the empty
  `src/config/database.js` are preserved as pre-existing work and are not evidence of completed
  PostgreSQL integration.

## Verification Commands

From `ToDo1/`, after implementation:

```bash
npm test
npm run test:postgres
npm run lint
npm run format:check
git diff --check
```

Additionally verify manually:

```bash
# Missing configuration: must exit nonzero and must not listen
npm start

# Valid local environment (both services publish host port 5432, so run one at a time)
docker compose up -d postgres-test
export DATABASE_URL=postgresql://todo:todo@localhost:5432/todo_api
export TEST_DATABASE_URL=postgresql://todo:todo@localhost:5432/todo_api_test
npm start

# Valid startup applies migrations before serving
# Create items, restart only the application, and verify they remain
# Break only the test database/schema and verify generic 500 responses
```
