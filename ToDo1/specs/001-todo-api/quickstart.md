# Quickstart: Minimal To-Do API

## Implementation Status (2026-12-06)

- **Implemented and verified**: all four endpoints, title/completion validation, unknown-field
  rejection, status codes, and structured errors.
- **Persistence**: PostgreSQL is the authoritative store through `PostgresTodoRepository`.
  `DATABASE_URL` is required; startup validates configuration, checks connectivity, and applies
  migrations before listening. A database failure returns a generic `500` with no fallback.
- **Tests**: 120 isolated tests pass, and 9 real PostgreSQL integration tests pass against
  PostgreSQL 16.15.
- **Verification environment**: Docker is not installed in this environment, so a local PostgreSQL
  cluster was used for the database tests. `docker-compose.yml` is provided for normal local
  development.

## Prerequisites

- Node.js 18+ and npm.
- PostgreSQL 16, either through Docker Compose (recommended) or an existing local server.
- All commands below assume the `ToDo1/` directory as the working directory. From the repository
  root, run `cd ToDo1` once before starting; do not repeat it in the command blocks below.

## Setup

Start the development database and export its URL. The application does **not** load `.env`
automatically, so export the variables in your shell (or use your process manager):

```bash
docker compose up -d postgres
export DATABASE_URL=postgresql://todo:todo@localhost:5432/todo_api
npm install
npm start
# Server listens on http://localhost:3000 (override with PORT=4000 npm start)
```

`npm start` fails before listening when `DATABASE_URL` is missing or malformed, PostgreSQL is
unreachable, or a migration fails. Startup applies pending migrations before accepting requests.
There is no build step: `npm start` runs `node src/app.js` directly.

For a local PostgreSQL server without Docker, set `DATABASE_URL` to its connection string and make
sure the role can create the `todos` and `schema_migrations` tables. `.env.example` documents the
defaults; it is not loaded automatically.

## API Endpoints

The API is the core contract. The browser page served at `http://localhost:3000/` is an auxiliary
demo that stores its data in the browser's own localStorage and makes no API calls; it is not part
of the API contract.

### POST /todos

Create a to-do item.

**Request body**: `{ "title": "Buy groceries" }`

**Success (201)**:

```json
{ "id": "550e8400-e29b-41d4-a716-446655440000", "title": "Buy groceries", "completed": false }
```

The title is trimmed and the item starts out not completed. Identifiers are generated as UUID v4
values but are not validated as UUIDs on input; duplicate titles create distinct items.

**Client errors (400)** — all use `{ "error": "message" }`:

| Cause | Message |
| --- | --- |
| Missing title | `Title is required` |
| Empty or whitespace-only title | `Title cannot be empty` |
| Title is not text | `Title must be a string` |
| A field other than `title` | `Unknown field: completed` |
| JSON array used as the body | `Request body must be a JSON object` |
| Malformed JSON or JSON primitive (string/number/boolean/null) | `Invalid JSON body` |

### GET /todos

List all items in creation order.

**Success (200)**:

```json
[
  { "id": "550e8400-e29b-41d4-a716-446655440000", "title": "Buy groceries", "completed": false },
  { "id": "550e8400-e29b-41d4-a716-446655440001", "title": "Walk the dog", "completed": true }
]
```

Empty collection: `[]` with status 200.

### PATCH /todos/{id}

Update an item's title, its completion state, or both. The `title` and the `completed` fields are
both optional, but at least one of them must be supplied. Either one may be updated on its own and
both may be updated together. A supplied `title` is validated and trimmed; a supplied `completed`
value must be a boolean. No other field is accepted. The id is preserved.

**Request body**: `{ "title": "Buy groceries and cook dinner", "completed": true }`

**Success (200)**: the updated item, e.g.
`{ "id": "550e8400-e29b-41d4-a716-446655440000", "title": "Buy groceries and cook dinner", "completed": true }`.

**Errors** — all use `{ "error": "message" }`:

| Cause | Message |
| --- | --- |
| Neither `title` nor `completed` supplied | `At least one of 'title' or 'completed' is required` |
| A field other than `title` or `completed` | `Unknown field: priority` |
| Empty or whitespace-only title | `Title cannot be empty` |
| Title is not text | `Title must be a string` |
| `completed` is not a boolean | `Completed must be a boolean` |
| JSON array used as the body | `Request body must be a JSON object` |
| Malformed JSON or JSON primitive | `Invalid JSON body` |

`404` with `{ "error": "Todo not found" }` is returned for an unknown id. The change is validated
before the id lookup, so an invalid field with an unknown id returns 400.

### DELETE /todos/{id}

Delete an item. No request body is used.

**Success (200)**: the deleted item, e.g.
`{ "id": "550e8400-e29b-41d4-a716-446655440000", "title": "Buy groceries", "completed": false }`.

**Error**: `404` with `{ "error": "Todo not found" }` for an unknown id.

### Error responses for unrouted requests

Methods without a route for a path (for example `PUT /todos`, `PUT /todos/{id}`, `DELETE /todos`)
return `404` with `{ "error": "Not found" }`. The service does not return 405. Automatic `HEAD`
and `OPTIONS` responses are framework behavior and are not part of this contract.

## Persistence

PostgreSQL is the sole authoritative store. The application does not use LocalStorage, Web Storage,
or an in-memory store at runtime.

- `DATABASE_URL` is required; startup fails before listening when it is missing, malformed, uses a
  non-PostgreSQL scheme, or does not identify a server and database.
- Startup runs `SELECT 1`, then applies pending SQL migrations from `migrations/` inside
  transactions, before the HTTP listener starts.
- The `todos` table stores `id TEXT PRIMARY KEY`, `title TEXT NOT NULL`, `completed BOOLEAN NOT
  NULL DEFAULT FALSE`, and an internal `creation_seq` identity column used only for ordering.
- `POST`, `GET`, `PATCH`, and `DELETE` go through `PostgresTodoRepository` with parameterized SQL.
- A database failure rejects the affected request; the central error handler returns
  `{ "error": "Internal server error" }` with status `500`. The service never switches to another
  store.

Migrations are applied automatically on startup. The runner records applied files in
`schema_migrations`; re-running an applied migration is a no-op.

### Optional local database helpers

`docker compose up -d postgres` starts the development database. `docker compose up -d
postgres-test` starts the isolated test database on port 5432. Both services publish host port 5432
and cannot run at the same time. `TEST_DATABASE_URL` is used only by
`npm run test:postgres`; it is never selected by application startup.

## Validation Scenarios

Scenarios 1–10 cover the HTTP API. Scenario 11 covers PostgreSQL persistence across a restart, and
scenario 12 covers a database failure with no fallback.

1. **Create with a valid title** — POST `{"title":"Complete project"}` → 201 with id/title; GET shows it.
2. **Create with a missing title** — POST `{}` or no body → 400 `Title is required`; nothing stored.
3. **Create with a blank title** — POST `{"title":"   "}` → 400 `Title cannot be empty`; nothing stored.
4. **Create with a non-text title** — POST `{"title":123}` → 400 `Title must be a string`.
5. **List items** — create two items; GET returns both in creation order with id/title/completed. Empty GET → `[]`.
6. **Malformed / non-object bodies** — POST malformed JSON → 400 `Invalid JSON body`; POST `[]` → 400 `Request body must be a JSON object`; service stays available.
7. **Update** — PATCH an existing id with `{"title":"  New  "}` → 200 with trimmed title and same id; list reflects it. PATCH `{"completed":true}` → 200 with the completion state replaced and the title kept. PATCH `{}` → 400 `At least one of 'title' or 'completed' is required`; PATCH `{"priority":"high"}` → 400 `Unknown field: priority`; PATCH unknown id → 404.
8. **Completion state** — PATCH an existing id with `{"title":"  New  ","completed":true}` → 200 with `completed: true`; GET reflects it. PATCH with `"completed":"yes"` → 400 `Completed must be a boolean`.
9. **Delete** — DELETE an existing id → 200 with the deleted item; list no longer contains it. DELETE unknown id → 404.
10. **Unsupported methods** — PUT `/todos` → 404 `{ "error": "Not found" }`.
11. **PostgreSQL persistence across restart** — start against PostgreSQL, create items, close the application, start it again against the same database, and confirm the items and creation order are preserved (including updated completion state).
12. **Database failure** — start successfully, drop or rename the `todos` table, request the collection, and confirm a generic `500` `{ "error": "Internal server error" }` without SQL, schema, host, or credential details.

## Validation Commands

Run from `ToDo1/`:

```bash
npm test                  # isolated unit, contract, and HTTP integration tests
npm run test:postgres     # real PostgreSQL tests; requires TEST_DATABASE_URL
npm run test:all          # both
npm run lint
npm run format:check

# Individual suites
npm test -- tests/contract/todo.test.js
npm test -- tests/integration/todo.test.js
npm test -- tests/integration/todo-update-delete.test.js
npm test -- tests/unit/database-config.test.js
npm test -- tests/unit/in-memory-todo-repository.test.js
npm test -- tests/unit/postgres-todo-repository.test.js
npm test -- tests/unit/repository-contract.test.js
npm test -- tests/unit/todo-item.test.js
npm test -- tests/unit/todo-service-repository.test.js
npm test -- tests/unit/todo-service.test.js
npm test -- tests/unit/validation.test.js
npm run test:postgres
```

Results on 2026-12-06: `npm test` — 120 tests, 120 pass, 0 fail; `npm run test:postgres` — 9
tests, 9 pass, 0 fail against PostgreSQL 16.15. `TEST_DATABASE_URL` is required for the PostgreSQL
suite; it fails clearly when missing and never silently skips.

Quick curl checks:

```bash
curl -X POST http://localhost:3000/todos -H 'Content-Type: application/json' -d '{"title":"Test task"}'
curl http://localhost:3000/todos
```

## API Contract Reference

See `specs/001-todo-api/contracts/todo-api.json` for the OpenAPI 3.0 definition.

## Notes

- **Persistence**: PostgreSQL is the only runtime store. There is no LocalStorage, Web Storage, or
  in-memory fallback, and no application file storage.
- **Implemented lifecycle**: startup validates configuration, checks connectivity, applies
  migrations, then listens; graceful shutdown closes the HTTP server before the pool.
- **Still out of scope**: build step, health-check endpoint, performance monitoring, file logging,
  sanitization layer, authentication, rate limiting, and production deployment.
- Error responses include human-readable messages.
- The browser demo and the deployed `ToDo2` frontend are auxiliary, browser-only demos.

## Verification Record

### Record of 2026-11-22

- **Date**: 2026-11-22
- **Environment**: Node.js v24.21.0, npm 11.19.0, Linux.
- **Commands and results**:
  - `npm test` — 50 tests, 50 pass, 0 fail.
  - `npm run lint` — exit 0, no findings.
  - `npm run format:check` — exit 0, all matched files formatted.
  - Manual two-process check with `--experimental-webstorage --localstorage-file=<temp path>` —
    an item created before restart was returned by GET after restart; without the flags, data was
    empty after restart.

### Record of 2026-11-28

- **Date**: 2026-11-28
- **Environment**: Node.js v24.21.0, npm 11.19.0, Linux.
- **Scope**: Contract corrections — partial `PATCH` updates, rejection of unknown request fields, and
  the matching documentation and test coverage.
- **Commands and results**:
  - `npm test` — 112 tests, 112 pass, 0 fail.
  - `npm run lint` — exit 0, no findings.
  - `npm run format:check` — exit 0, all matched files formatted.
  - `git diff --check` — exit 0, no whitespace errors.

### Record of 2026-12-06 (documentation synchronization)

- **Date**: 2026-12-06
- **Environment**: Node.js v24.21.0, npm 11.19.0, Linux. Docker is not installed; `psql` 16.15 is
  available.
- **Scope**: Documentation synchronization only — no source behavior changed. The quickstart labels
  the memory/Web Storage path as legacy; the PostgreSQL implementation followed in commit
  `781b527`.
- **Commands and results**:
  - `npm test` — 120 tests, 120 pass, 0 fail.
  - `npm run lint` — exit 0, no findings.
  - `npm run format:check` — exit 0, all matched files formatted.
- **Not run**: `npm run test:postgres` (no such script), real PostgreSQL
  persistence/restart/failure checks (no PostgreSQL integration code; Docker unavailable).
