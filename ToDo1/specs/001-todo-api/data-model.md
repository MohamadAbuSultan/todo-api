# Data Model: Minimal To-Do API

> **Implementation status (2026-12-06)**: PostgreSQL is the authoritative persistent store. Startup
> validates `DATABASE_URL`, checks connectivity, and applies migrations before listening; database
> failures return a generic `500` with no fallback. Verified against PostgreSQL 16.15.

## Entity: To-Do Item

### Fields

- **id**: `string`
  - **Description**: Opaque identifier assigned at creation time; immutable for the lifetime of the item.
  - **Generation**: UUID v4 by default (example: `550e8400-e29b-41d4-a716-446655440000`). A custom generator may be supplied programmatically.
  - **Validation**: Not validated as a UUID on input. Path identifiers are matched as arbitrary strings; a stored item must have a non-empty string id, and unknown ids produce a 404 response.
  - **Constraints**: Cannot be changed by the update operation; uniqueness is enforced by the
    PostgreSQL primary key. The service does not scan for duplicate ids.

- **title**: `string`
  - **Description**: Text describing the to-do item.
  - **Format**: Plain text string.
  - **Validation**:
    - Must be present, non-null, and text (a non-text value is rejected with 400).
    - Surrounding whitespace is trimmed; a result that is empty is rejected with 400.
    - Can contain any valid text characters.
  - **Constraints**: Maximum length is not specified; no explicit cap is imposed.
  - **Note**: For the update operation the title is optional: it may be replaced on its own, and it
    is kept as it is when the request supplies only the completion state. A body that carries
    neither the title nor the completion state is rejected with 400.

- **completed**: `boolean`
  - **Description**: Whether the to-do item is marked as done.
  - **Validation**: Must be a boolean. The update operation rejects any other value with a client-error status.
  - **Constraints**: Defaults to `false` when the item is created. The update operation keeps the stored value when the field is absent.

### Entity Characteristics

- **Storage**: PostgreSQL is the authoritative persistent data store. The stored collection lives
  behind the repository implementation (`ToDo1/src/repositories/postgres-todo-repository.js`). The
  service owns no copy of the collection; every read and write goes through the injected
  repository. The in-memory repository is test-only and is never used by application startup.
- **Failure behavior**: reads and writes go to PostgreSQL. If the database is unavailable or a
  query fails, the affected request returns a generic server-error status and the service does NOT
  switch to in-memory, Web Storage, or any other storage mechanism.
- **Lifetime**: persisted in PostgreSQL; data survives application restarts.
- **Relationships**: No relationships between items; each item is independent.
- **State management**: Items are stored as-is, including their completion state. The auxiliary browser demo keeps its own separate `completed` flag in the browser's localStorage; that flag is unrelated to this entity.

### Validation Rules from Requirements

Based on FR-002, FR-008, FR-011, FR-016, FR-017 and FR-018:

- Title must be provided in the request body for create. For update it is optional, but the body must carry at least one of the title and the completion state.
- Request bodies must be JSON objects; malformed JSON and non-object bodies are rejected with 400. Arrays reach the object check (`Request body must be a JSON object`); JSON primitives are rejected by the parser (`Invalid JSON body`).
- Title must pass whitespace trimming; empty results are rejected with 400.
- Non-text titles are rejected with 400.
- A completion state that is not a boolean is rejected with 400.
- A body carrying a field other than the ones the operation accepts is rejected with 400 and names the unknown field.
- Update and delete with an unknown id are rejected with 404.

### Technical Notes

- Identifiers are generated as UUID v4 by default. PostgreSQL enforces uniqueness with the primary
  key, so the service does not scan for duplicate ids.

## Summary

The To-Do Item entity is a simple data structure with three fields: an opaque identifier (UUID v4 by
default), a validated title, and a completion state that is a boolean and defaults to not completed.
It supports create, list, update, and delete through the API endpoints defined in the feature
specification. Validation and persistence behavior live in the service and repository layers
(`ToDo1/src/services/todo.service.js`, `ToDo1/src/utils/validation.js`,
`ToDo1/src/repositories/`), keeping the data model lightweight and focused on structure.
