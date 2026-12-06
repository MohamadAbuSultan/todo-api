# Feature Specification: Minimal To-Do API

**Feature Branch**: `001-todo-api`

**Created**: 2026-11-13

**Last updated**: 2026-12-06

**Status**: Implemented and verified (2026-12-06)

**Input**: User description: "Build a minimal Node.js and Express To-Do API with in-memory array storage, supporting GET /todos and POST /todos endpoints, input validation for the title, and proper HTTP status codes."

**Specified scope**: The service supports create, list, update, and delete operations, with PostgreSQL as its authoritative persistent data store.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create a To-Do Item (Priority: P1)

A client submits a to-do title to the service and receives back a newly created to-do item, so that the item can be tracked.

**Why this priority**: Creating items is the core purpose of the service; without it there is no to-do functionality at all.

**Independent Test**: Submit a single request containing a valid title and confirm a new item is returned and retrievable; delivers a working create capability on its own.

**Acceptance Scenarios**:

1. **Given** the service is running and no items exist, **When** a client submits a request with a non-empty title, **Then** the item is accepted, assigned a unique identifier, returned with a success status indicating the resource was created, and reported as not completed.
2. **Given** the service is running, **When** a client submits a request whose title is missing, blank, or whitespace-only, **Then** the request is rejected with a validation error status and no item is stored.
3. **Given** the service is running, **When** a client submits a request with a title that is not text (for example, a number or an object), **Then** the request is rejected with a validation error status and no item is stored.

---

### User Story 2 - List To-Do Items (Priority: P1)

A client requests the full collection of stored to-do items and receives them in a consistent, ordered form, so that existing work can be reviewed.

**Why this priority**: Viewing items is essential to make the stored data useful; it is part of the minimal viable product alongside creation.

**Independent Test**: Create one or more items, then request the collection and confirm every created item is returned; delivers read capability independently.

**Acceptance Scenarios**:

1. **Given** the service contains one or more to-do items, **When** a client requests the collection, **Then** all stored items are returned in creation order with a success status.
2. **Given** the service contains no to-do items, **When** a client requests the collection, **Then** an empty collection is returned with a success status rather than an error.

---

### User Story 3 - Update a To-Do Item (Priority: P2)

A client updates the title and/or the completion state of an existing item so that mistakes can be corrected without deleting and recreating the item.

**Why this priority**: Update extends the create/list core by modifying an item's title and completion state, both of which are already part of the Todo model; it introduces no new state or relationships, so it is useful but not required for the minimal create-and-list flow.

**Independent Test**: Create one item, update both its title and its completion state, and confirm the item's identifier is unchanged and the list reflects the new title and completion state.

**Acceptance Scenarios**:

1. **Given** an item exists, **When** a client submits a valid title for its identifier, **Then** the service returns the updated item with a success status, the title is trimmed, the identifier is unchanged, the completion state is unchanged unless the request supplies one, and a subsequent list shows the new title.
2. **Given** an item exists, **When** a client submits a valid completion state for its identifier, **Then** the service returns the updated item with a success status, the title is unchanged, and the completion state is replaced.
3. **Given** an item exists, **When** a client submits a valid title and a valid completion state together, **Then** both are replaced and the service returns the updated item with a success status.
4. **Given** an item exists, **When** a client submits a title that is blank, whitespace-only, or not text, **Then** the request is rejected with a validation error status and the stored item is unchanged.
5. **Given** no item has the requested identifier, **When** a client submits a valid change, **Then** the request is rejected with a not-found status and no item is created.
6. **Given** an item exists, **When** a client submits a completion state that is not a boolean, **Then** the request is rejected with a validation error status and the stored item is unchanged.
7. **Given** a client submits an update without a title and without a completion state, **Then** the request is rejected with a validation error status and the stored item is unchanged.
8. **Given** a client submits an update carrying a field other than the title and the completion state, **Then** the request is rejected with a validation error status and the stored item is unchanged.

**Note**: The title and the completion state are both optional, but at least one of them must be
supplied. Either one may be updated on its own and both may be updated together. A supplied
completion state must be a boolean. No other field is accepted.

---

### User Story 4 - Delete a To-Do Item (Priority: P2)

A client removes an existing item so that completed or mistaken entries can be cleared.

**Why this priority**: Like update, delete builds on the existing collection without new concepts, but is not needed for the minimal create-and-list flow.

**Independent Test**: Create one item, delete it, and confirm the response contains the deleted item and a subsequent list is empty.

**Acceptance Scenarios**:

1. **Given** an item exists, **When** a client requests its deletion, **Then** the service returns the deleted item with a success status and a subsequent list no longer contains it.
2. **Given** no item has the requested identifier, **When** a client requests deletion, **Then** the request is rejected with a not-found status and the collection is unchanged.

**Note**: Delete takes no request body.

---

### Edge Cases

- What happens when a request body is missing entirely, is malformed JSON, or is not a JSON object? The service responds with a client-error status, stores nothing, and remains available. A JSON array reaches the object check and returns `Request body must be a JSON object`; a JSON primitive (string, number, boolean, or null) is rejected by JSON parsing as `Invalid JSON body`.
- What happens when the title consists only of leading/trailing whitespace? It is trimmed and treated as empty, so the request is rejected.
- What happens when the title is extremely long? It is still accepted as long as it is non-empty text; no explicit length cap is imposed in this minimal scope.
- What happens when the same title is submitted twice? Duplicate titles are permitted; each submission creates a distinct item.
- Are identifiers validated as UUIDs on input? No. Identifiers are opaque strings; the service generates UUID v4 values by default, but an arbitrary identifier simply resolves to a not-found response when no item matches.
- What happens when PATCH has both an invalid field and an unknown identifier? The change is validated first, so the request is rejected as a validation error rather than a not-found error.
- What happens when PATCH carries a completion state that is not a boolean? The request is rejected with a client-error status and the stored item is unchanged.
- What happens when PATCH omits the completion state? The stored completion state is kept as it is.
- What happens when PATCH omits the title? The stored title is kept as it is.
- What happens when PATCH carries neither the title nor the completion state? The request is rejected with a client-error status because at least one of them is required.
- What happens when PATCH or POST carries a field the operation does not define? The request is rejected with a client-error status naming the unknown field; the unknown field is never stored.
- What happens when a method has no route for the requested path (for example, `PUT /todos` or `DELETE /todos`)? The service returns a structured 404 response; it does not return 405. Automatic `HEAD` and `OPTIONS` handling by the HTTP framework is not part of this contract.
- What happens when the service restarts? Items are restored from PostgreSQL, the authoritative persistent data store, so they survive a restart.
- What happens when the database is unavailable or a query fails? The service returns a server-error status for the affected request and does NOT silently switch to in-memory, Web Storage, or any other storage mechanism.
- Is the browser page served at `/` part of this API? No. It is an auxiliary demo that keeps its own data in the browser's localStorage; it makes no API calls. The separately deployed `ToDo2` frontend is likewise a browser-only demo.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The service MUST expose an endpoint to create a to-do item that accepts a title supplied by the client.
- **FR-002**: The service MUST validate that a submitted title is present, is text, and is non-empty after trimming surrounding whitespace; requests failing this check MUST be rejected.
- **FR-003**: The service MUST assign a unique identifier to every successfully created item.
- **FR-004**: The service MUST expose an endpoint to retrieve all stored to-do items.
- **FR-005**: The service MUST persist to-do items in PostgreSQL, which is the authoritative persistent data store.
- **FR-006**: The service MUST return a success status when an item is created (201) and when the collection is retrieved (200).
- **FR-007**: The service MUST return a client-error status when input validation fails, and MUST NOT store the invalid item.
- **FR-008**: The service MUST return a client-error status for malformed request bodies, non-object bodies, or missing bodies instead of crashing.
- **FR-009**: The service MUST include the stored item's identifier, title, and completion state in the create response, and MUST include each item's identifier, title, and completion state in the list response.
- **FR-010**: The service MUST respond to requests with structured content (a readable representation of items and errors) rather than an empty body.
- **FR-011**: The service MUST expose an endpoint that updates the title and/or the completion state of an item identified by an opaque identifier. At least one of those two fields MUST be supplied; a supplied title MUST be normalized; the identifier MUST be preserved; the updated item MUST be returned with a success status.
- **FR-012**: The service MUST expose an endpoint that deletes an item identified by an opaque identifier and returns the deleted item with a success status. The endpoint MUST NOT require a request body.
- **FR-013**: Update and delete requests for an unknown identifier MUST be rejected with a not-found status and MUST NOT change the collection.
- **FR-014**: PostgreSQL MUST be the authoritative persistent data store: to-do items MUST be read from and written to PostgreSQL. In-memory storage MUST NOT be used as a production fallback, and LocalStorage/Web Storage MUST NOT be used as a primary store or fallback. When the database is unavailable, the service MUST return an error for the affected request and MUST NOT silently switch to another storage mechanism.
- **FR-015**: Methods without a defined route for a path MUST return a structured 404 response rather than a 405 response.
- **FR-016**: Every to-do item MUST carry a completion state that is a boolean, MUST default to not completed when the item is created, and MUST be reported alongside the identifier and title in every response that returns an item.
- **FR-017**: The update operation MUST accept an optional completion state, MUST reject a value that is not a boolean with a client-error status, and MUST leave the stored completion state unchanged when the field is absent.
- **FR-018**: The create operation MUST accept only a title, and the update operation MUST accept only a title and a completion state. A request carrying any other field MUST be rejected with a client-error status and MUST NOT be stored.

### Key Entities

- **To-Do Item**: Represents a unit of work to be tracked. Key attributes: an opaque identifier (generated as a UUID v4 by default, immutable for the item), a required, whitespace-trimmed title, and a completion state that is a boolean and is not completed when the item is created.
- **Error response**: A readable object with a single `error` message, used for validation, not-found, and unrouted-request failures.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A valid create request succeeds on the first attempt and the created item can be retrieved immediately afterward.
- **SC-002**: 100% of create requests with a missing, blank, or non-text title are rejected without storing an item.
- **SC-003**: A request to list items returns every stored item in the order they were created.
- **SC-004**: Every documented error case (invalid title, malformed body, non-object body, missing body, unknown identifier, unsupported method) results in a client-error response and the service remains available for subsequent valid requests.
- **SC-005**: A client can create, list, update, and delete to-do items using only the documented endpoints, without any additional configuration.
- **SC-006**: Update accepts a title and/or a completion state, requires at least one of them, preserves the identifier, and returns the updated item; delete returns the deleted item; both return 404 for an unknown identifier.
- **SC-007**: Observed persistence matches the documented behavior: items are stored in and read from PostgreSQL, survive a service restart, and a database failure returns an error for the affected request rather than silently switching to another storage mechanism.

## Assumptions

- The service runs locally for development and testing; no deployment, hosting, or authentication is required for this scope.
- PostgreSQL is the authoritative persistent data store; in-memory storage is never used as a production fallback, and LocalStorage/Web Storage is not used as a primary store or fallback.
- The client is expected to send and receive structured data (for example, JSON) over HTTP.
- Filtering, pagination, sorting, authentication, health checks, performance monitoring, and a build step are out of scope.
- Errors are surfaced with an appropriate status code and a human-readable message; no specific error body schema is mandated beyond being readable.
- Node.js with Express is the implementation technology named by the requester, but the specification is expressed in terms of the API's observable behavior. PostgreSQL connection configuration is documented in the implementation plan and quickstart.
- The browser page served by the backend and the deployed `ToDo2` frontend are auxiliary demos with their own localStorage and are not part of the API contract.
