<!--
Sync Impact Report
==================
Version change: 1.0.0 → 2.0.0 (MAJOR)

Rationale: The product direction changed from a vanilla, framework-free,
Local Storage-only demo to a modern React frontend backed by the existing
To-Do API. Principles I, II, and V of v1.0.0 are replaced rather than
expanded, which is a backward-incompatible governance change and therefore a
MAJOR version bump.

Modified principles:
- I. Vanilla, Framework-Free Foundation → I. Modern React + TypeScript Foundation
- II. Local-First Persistence → II. API-First Data Flow
- III. Modular and Semantic Architecture → III. Modular Feature Architecture
- IV. Explicit Documentation → IV. Explicit Documentation (kept, minor rewording)
- V. Simplicity and Lightweight Delivery → V. Simplicity, Accessibility, Performance

Modified sections:
- Technical Constraints (rewritten for the new stack)
- Development Workflow and Quality Gates (rewritten for build/test tooling)
- Governance (kept, with the ratification date updated)

Removed sections:
- None. All sections are retained, rewritten for the new foundation.

Templates requiring follow-up:
- None. Dependent templates read this file at runtime and require no separate edit.

Deferred items:
- None. Gamification (XP/Streaks) is explicitly out of scope for this release and
  will be proposed as its own amendment when adopted.
-->

# ToDo2 Constitution

## Core Principles

### I. Modern React + TypeScript Foundation

The application MUST be built with React and TypeScript, scaffolded and bundled with
Vite, and styled with Tailwind CSS v4. Framer Motion is permitted for interaction and
transition animation. TypeScript MUST be run in strict mode; the `any` type MUST NOT be
used except where a short comment justifies why a more precise type is not feasible.
Any additional runtime dependency beyond React, TypeScript, Vite, Tailwind CSS v4, and
Framer Motion MUST be justified in the plan before it is introduced.

**Rationale**: A typed component model makes the UI auditable, refactorable, and safe to
extend (for example, when Gamification is added later), while Vite and Tailwind keep the
developer loop fast and the styling consistent.

### II. API-First Data Flow

The backend API is the single source of truth for all to-do data. The frontend MUST read
and write only through a dedicated API layer, and MUST NOT persist to-do data in Local
Storage, IndexedDB, cookies, or any other browser store. All requests MUST target the
API through the Vite development proxy (`/todos` → the backend) so the browser never
needs cross-origin access; no CORS workaround is permitted. The backend project
(`ToDo1/`) MUST NOT be modified from this frontend project.

**Rationale**: A single, thin API boundary keeps network concerns in one place, makes
optimistic updates and rollbacks testable, and prevents silent divergence between the
UI and the stored state.

### III. Modular Feature Architecture

Source MUST be organized by responsibility into clearly separated layers — `api`,
`hooks`, `components`, `types`, and `lib` — with no layer reaching into another layer's
internals. Interaction MUST occur through exported functions, hooks, or typed props.
Components MUST use semantic HTML5 elements where one exists, and every interactive
control MUST be keyboard operable and expose an accessible name. User-supplied text MUST
be rendered as React text nodes, never through `dangerouslySetInnerHTML`, `eval`, `new
Function`, or string-built markup.

**Rationale**: Layered boundaries keep each unit independently understandable,
replaceable, and testable, which is the foundation for adding features such as
Gamification without disturbing the to-do flows.

### IV. Explicit Documentation

Every non-trivial module MUST begin with a short comment stating its responsibility and
its public exports. Non-obvious logic — optimistic rollback, request/error translation,
ordering constraints, and cross-layer contracts — MUST carry an explanatory comment
describing intent rather than restating the code. Comments and identifiers MUST stay in
sync with the code; stale comments are defects.

**Rationale**: Intent-level comments are the primary maintenance interface and the main
defense against regressions in asynchronous, stateful UI code.

### V. Simplicity, Accessibility, and Performance

The interface MUST be fully Arabic and rendered right-to-left. It MUST be mobile-first
and remain usable at a 320-pixel viewport without horizontal scrolling. It MUST meet
WCAG 2.1 Level AA for color contrast and keyboard operability, with a visible focus
indicator on every focusable control, touch targets of at least 44×44 px, and respectful
handling of `prefers-reduced-motion`. Features MUST be implemented in the simplest way
that satisfies the specification; speculative abstractions, unused configuration, dead
code, and premature optimization MUST be removed before completion. Gamification,
XP/Streaks, and any fields beyond `id`/`title`/`completed` MUST NOT be introduced in this
release.

**Rationale**: Accessibility and a clean Arabic RTL experience are product requirements,
not extras; keeping the implementation lean keeps first load fast and the codebase
comprehensible.

## Technical Constraints

- **Platform**: React 18+, TypeScript 5+ in strict mode, bundled by Vite, styled with
  Tailwind CSS v4, animated with Framer Motion. Node.js 18+ is required to build and test.
- **No forbidden runtime libraries**: no UI kit, no icon library (icons are inline SVG),
  no toaster library (toasts are built in-house), and no data-fetching library
  (React Query and friends are not used; a hand-written `useTodos` hook owns state).
- **Data**: the backend API is the only store for to-dos. No Local Storage, IndexedDB, or
  cookies for task data. The API base URL is configurable via `VITE_API_BASE_URL` for
  production, defaulting to the Vite proxy path `/todos` in development.
- **Backend isolation**: `ToDo1/` and the root `README.md` are out of scope and MUST NOT
  be modified from this project.
- **Security and privacy**: no `eval`, `new Function`, `dangerouslySetInnerHTML`, inline
  event-handler attributes, or string-built markup that interpolates user data.
- **Accessibility baseline**: WCAG 2.1 Level AA contrast and keyboard operability, a
  visible focus indicator, and reduced-motion support.

## Development Workflow and Quality Gates

- **Tests**: Vitest with React Testing Library MUST cover the API layer (success, error
  translation, network failure), `useTodos` (optimistic toggle, rollback on failure,
  delete with position-preserving restore), and filter derivation. `npm test` MUST pass.
- **Build**: `npm run build` MUST succeed with no TypeScript errors.
- **Responsive verification**: 320/768/1280-pixel breakpoints MUST be checked manually in
  a browser; no automated responsive tests are required.
- **Change scope**: changes MUST stay within the stated feature specification and within
  `ToDo2/`. Unrelated refactors, dependency additions, and architectural rewrites MUST be
  proposed as separate work.
- **Definition of done**: a change is complete only when `npm test` passes, `npm run
  build` succeeds, the feature is verified manually against the backend, and the review
  checklist is satisfied.

## Governance

This constitution supersedes all other development practices for this project. When
guidance in a specification, plan, or task list conflicts with this document, this
document prevails.

Amendments MUST be proposed as a written change to this file, MUST state the motivation
and the affected principles, and MUST include a migration note when the change
invalidates existing data, file layout, or running artifacts. Amendments take effect once
merged into this file; dependent templates and commands read it at runtime and require no
separate update.

Versioning follows semantic versioning: MAJOR for removal or redefinition of a principle
or for any backward-incompatible governance change; MINOR for a new principle or section,
or a material expansion of existing guidance; PATCH for clarifications, wording fixes, and
non-semantic refinements.

Compliance review is mandatory for every change: reviewers MUST verify each principle and
the Technical Constraints, and any violation MUST be either corrected or recorded as an
approved amendment before merge. Complexity that conflicts with Principle V MUST be
justified in writing, and unjustified complexity MUST be removed.

**Version**: 2.0.0 | **Ratified**: 2026-12-06 | **Last Amended**: 2026-12-06
