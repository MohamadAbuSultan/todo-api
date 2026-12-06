# ToDo Application Constitution

## Core Principles

### I. Documentation Accuracy and Status Integrity

Feature specifications MUST state approved requirements, while plans, quickstarts,
checklists, task ledgers, and verification records MUST distinguish those requirements
from implemented and verified behavior.

No document or task MAY claim that PostgreSQL, persistence, failure handling, or any
other capability is implemented until the corresponding code and tests verify it. Every
endpoint, status code, persistence guarantee, and operational claim MUST be verifiable
against the code and tests or explicitly identified as approved but not yet implemented.
Unsupported implementation claims MUST be corrected rather than presented as completed
work.

### II. Stable Architecture and Minimal Dependencies

The backend MUST remain a Node.js and Express application with an explicit Repository
contract and a `TodoService`. `TodoService` owns business rules and delegates data access
to the Repository. PostgreSQL access MUST be encapsulated behind the Repository contract.

Removing or replacing Express, the Repository layer, or `TodoService`, or introducing a
new architectural layer, framework, or storage model, REQUIRES documented engineering
justification in the implementation plan and review in the corresponding pull request.

The backend runs directly on Node.js without a bundler, transpiler, or build script. New
dependencies MUST justify their runtime value. The frontend remains static files without
a build tool.

### III. Tested Observable Behavior

The documented API surface MUST be covered by the Node.js built-in test runner
(`node --test`) through contract, integration, and unit tests. New or changed observable
behavior MUST be accompanied by tests in the same change. Existing behavior MUST NOT be
changed merely to make tests pass.

PostgreSQL persistence, startup connectivity requirements, prohibition of fallback
storage, and database failure mapping MUST be covered by appropriate integration tests
against real PostgreSQL before PostgreSQL work is marked complete. In-memory
implementations and test doubles MAY support isolated unit tests, but they MUST NOT be
used as evidence of production persistence or production failure behavior.

A task or document MAY be marked complete only after the relevant tests and quality gates
pass.

### IV. PostgreSQL-Only Persistence and Fail-Closed Startup

PostgreSQL MUST be the sole authoritative persistent data store for every backend
application runtime. LocalStorage, Web Storage, and in-memory storage MUST NOT be used as
the application's primary store, production fallback, or recovery mechanism when
PostgreSQL is unavailable.

The application MUST validate the required database configuration and establish
PostgreSQL connectivity before accepting requests. Missing or invalid database
configuration, or an unavailable PostgreSQL connection during startup, MUST cause
startup to fail. The application MUST NOT start serving requests with alternative
storage.

After a successful startup, a request-scoped database failure MUST fail the affected
request and MUST NOT activate LocalStorage, Web Storage, in-memory storage, or any other
fallback.

### V. Database Error Confidentiality

Database failures MUST be mapped to appropriate server-error responses with a generic,
client-safe message. API responses MUST NOT expose SQL statements, stack traces, driver
error details, connection strings, credentials, database host or port details, schema
names, or other internal infrastructure information.

Detailed diagnostics MAY be recorded through server-side operational logging, with
credentials and secrets redacted. Client validation and not-found errors MUST remain
distinct from database and internal server failures.

### VI. API Contract Independent of Auxiliary Demos

The REST API is the core backend contract. The browser page served by the backend and
the separately deployed `ToDo2` frontend are auxiliary demos with their own browser
localStorage.

Those demos MUST NOT be treated as part of the API contract, as backend persistence, as
a fallback store, or as evidence of API behavior. Their browser-only localStorage usage
does not relax the PostgreSQL-only requirement for the backend.

## Technical Constraints

- Backend: Node.js 18+, Express 4, CommonJS, `uuid`, `node:test` / `node:assert`,
  ESLint, and Prettier.
- Backend architecture: Express HTTP routes, `TodoService`, and an explicit Repository
  contract backed by PostgreSQL.
- Local development: Docker Compose MUST provide PostgreSQL for local development and
  database-backed integration testing. Database configuration and startup instructions
  MUST be documented.
- Docker Compose is local development and test tooling; it does not introduce a separate
  production architecture or a deployment requirement.
- Frontend: vanilla HTML/CSS/JS, no build tool, and no external runtime dependencies.
- Authentication, multi-user behavior, user accounts, and per-user ownership are outside
  the current scope.
- Application-managed file storage, health-check endpoints, performance monitoring, file
  logging, rate limiting, CORS configuration, and input-sanitization layers beyond the
  existing validation remain outside the current scope.
- The startup connectivity validation required by Principle IV is not a health-check
  endpoint.

## Development Workflow and Quality Gates

1. Run `cd ToDo1 && npm install` before local backend work. Start the documented local
   PostgreSQL service through Docker Compose and provide the required database
   configuration before starting the application. No build step exists or is required.
2. Run `npm test`, `npm run lint`, and `npm run format:check` from `ToDo1/` before
   declaring work complete. Database-backed integration checks MUST run against real
   PostgreSQL before database work is marked complete.
3. Changes MUST be integrated through reviewed pull requests. An unreviewed pull request
   MUST NOT be merged. Review MUST cover behavior, tests, documentation, and compliance
   with this constitution.
4. Update every affected feature specification, plan, data model, contract, quickstart,
   task ledger, checklist, README, and verification record in the same pull request as
   the corresponding behavior change.
5. Keep `tasks.md` statuses tied to verified work. Do not mark implementation,
   persistence, or failure-handling tasks complete while their code, tests, or
   documentation remain inconsistent.
6. Keep changes scoped and independently reviewable. Do not combine unrelated
   refactoring or architecture changes with the PostgreSQL work without documented
   justification.
7. Do not commit or push without explicit approval.

## Governance

This constitution supersedes ad-hoc conventions in this repository. Feature
specifications define approved requirements; they are not evidence that those
requirements have been implemented.

Amendments REQUIRE a documented rationale, pull request review, a Sync Impact Report,
and an updated version and amendment date. Versioning follows these rules:

- MAJOR: backward-incompatible removal or redefinition of governance or principles.
- MINOR: a new principle or section, or materially expanded guidance.
- PATCH: clarification, wording correction, or a non-semantic refinement.

Amendments MUST identify every affected document and workflow. Contradictory artifacts
MUST be updated in the same amendment when they are in scope, or recorded as explicit
follow-up work. Affected feature implementation MUST NOT be marked complete until those
contradictions are resolved.

Every pull request review MUST verify compliance with this constitution. Implementation
plans MUST include a Constitution Check against the current version. Complexity beyond
these principles MUST be justified in the implementation plan before it is introduced.

**Version**: 2.0.0 | **Ratified**: 2026-11-22 | **Last Amended**: 2026-12-03
