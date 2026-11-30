# Workflow coverage ledger

Use this ledger before authoring the graph. Replace the example cells with concise evidence and exact source locations.

```markdown
# Workflow: <name>

Boundary: <entry trigger> → <terminal outcomes>

| Category | Status | Evidence | Diagram element |
| --- | --- | --- | --- |
| Entry triggers and actors | present | `path:line` | `node-id`, `message-id` |
| Input parsing and validation | present |  |  |
| Authentication and authorization | out of scope |  |  |
| Identity, ownership, or mismatch guards | present |  |  |
| Feature flags and configuration gates | absent by evidence |  |  |
| Deduplication and idempotency | present |  |  |
| State transitions and durable storage | present |  |  |
| Main success path | present |  |  |
| Alternate or skip paths | present |  |  |
| Manual review or override | present |  |  |
| Retry and backoff | present |  |  |
| Timeout and cancellation | present |  |  |
| Concurrency, lease, and stale-result handling | present |  |  |
| External reads | present |  |  |
| External writes and side effects | present |  |  |
| Partial success and rollback | absent by evidence |  |  |
| Audit, observability, and operator recovery | present |  |  |
| Terminal success states | present |  |  |
| Terminal blocked, failed, or deferred states | present |  |  |
| Tests proving branches | present |  |  |
```

## Branch inventory

After the category table, inventory the control points that can change the bounded workflow:

```markdown
| Control point | Condition | Pass outcome | Non-pass outcome | Classification | Evidence | Diagram mapping |
| --- | --- | --- | --- | --- | --- | --- |
| `<guard name>` | `<condition>` | `<what happens>` | `<what happens or does not happen>` | material | `path:line`, test | `node-id`, `edge-id`, or `message-id` |
```

Use `material`, `internal`, or `unknown` for the classification. A material row must have evidence and a diagram mapping before rendering. An internal row may omit a mapping, but its outcomes must support the classification. Resolve unknown rows that could change user-visible behavior, persisted state, data use, external side effects, recovery, or a terminal outcome.

For a data-safety guard, do not summarize the non-pass branch merely as `blocked`. Record each distinct effect supported by evidence. For example, an identity mismatch may allow background extraction to finish while suppressing its extracted fields, blocking a downstream write, and exposing a manual review action. This is one illustrative pattern, not a required implementation.

## Status meanings

- `present`: supported by implementation, test, schema, trace, or authoritative runtime evidence.
- `absent by evidence`: the inspected implementation has no such branch; say what was inspected.
- `out of scope`: outside the declared boundary and not required to understand an in-scope outcome.
- `unknown`: evidence is incomplete. Inspect more or ask before rendering if the category is material.

## Completeness rules

1. For each `if`, validation error, exception handler, status switch, feature flag, retry loop, or conditional external call that affects the boundary, record the outcome.
2. For every persisted status, find both the writer and the reader that changes later behavior.
3. For each external call, record success, retryable failure, permanent failure, timeout, and compensation behavior when implemented.
4. For background work, record claim, lease, heartbeat, retry, stale completion, shutdown, and manual recovery behavior when implemented.
5. For user review, record what can be edited, how stale edits are rejected, and which action resumes or bypasses the automated path.
6. For identity or ownership checks, distinguish a blocked call from discarded data, skipped processing, quarantined work, and manual continuation.
7. Use tests as proof of edge behavior, not only the implementation's apparent intent.
8. Before rendering, confirm there are zero material rows without a diagram mapping and that each negative path says what does not happen when that omission matters to safety or data integrity.

## Graph conventions

- Guard node label: the business question, such as `Referral identity mismatch guard`.
- Passing edge: `match → reviewed data usable`.
- Blocking edge: `mismatch → 409 before matching`.
- Retry edge: include limit or backoff when known.
- Manual edge: name the user action and its audited result.
- Terminal node or message: use the exact product status or externally visible outcome.

A complete workflow is bounded, not infinite. Dependencies beyond the boundary should appear as external nodes with only the interaction needed to explain an in-scope outcome.
