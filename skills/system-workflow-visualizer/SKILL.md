---
name: system-workflow-visualizer
description: Map a selected part of a software system end to end from code, tests, schemas, and runtime evidence, including success, validation, mismatch/deny, retry, timeout, stale-result, manual, persistence, and failure paths, then save one self-contained HTML diagram under the repository's `.diagrams-luma/` folder. Use for requests to explain or visualize how a subsystem, request, job, integration, or operational workflow actually works. Do not use for speculative business processes with no implementation evidence.
---

# System Workflow Visualizer

Produce an evidence-backed workflow that is complete for the selected boundary, not merely an attractive happy-path diagram.

## Output contract

Create exactly one persistent deliverable for each requested workflow:

```text
<repository-root>/.diagrams-luma/<descriptive-kebab-case-name>.html
```

The HTML must be self-contained and open directly from disk. Every embedded diagram must support fullscreen viewing, button and mouse-wheel zoom, mouse-drag panning, and reset-to-fit. Treat the PR Lens graph, ledger, manifest, and SVGs as temporary build artifacts outside the repository. Do not create `.pr-lens/` in the target repository, push a canvas, publish, upload, attach, commit, or push unless the user separately asks for that action. Do not overwrite an existing diagram unless the request is clearly an update to it.

## Establish the boundary

Identify the workflow's entry trigger, actors, in-scope components, external boundaries, and terminal outcomes. If the request is broad, choose the narrowest useful end-to-end slice and state it. Ask only when different boundaries would materially change the result.

Choose the evidence mode:

- Existing system: read implementation, tests, schemas, configuration, and relevant operational docs.
- Pull request or diff: use the merge-base diff, then read affected code and unchanged direct neighbors.
- Runtime incident or operation: combine code with supplied logs, traces, runbooks, or metrics; distinguish observed behavior from code-inferred behavior.

Never infer a control-flow branch from names or folder structure alone.

## Build the coverage ledger first

Read [references/workflow-coverage.md](references/workflow-coverage.md), then write the ledger to `<work-dir>/workflow-coverage.md`, where `<work-dir>` is a newly created temporary directory outside the repository. Record evidence for each applicable category and mark it `present`, `absent by evidence`, `out of scope`, or `unknown`.

Do not render while a material category is `unknown`. Inspect more evidence or ask the user. The ledger is complete only when every terminal state and every externally visible side effect is accounted for.

## Audit every in-scope branch

Before drawing, inventory the actual control points inside the selected boundary: `if`/`else`, early returns and raises, `match`/switch cases, exception handlers, status checks, feature flags, retry/timeout/cancellation decisions, and tests that prove those paths.

Classify each branch:

- `material`: changes a user-visible outcome, persisted state, data use or suppression, external read/write, retry/recovery behavior, or terminal state. It must map to a diagram node, edge, message, or focused view.
- `internal`: changes only local formatting, logging, or implementation detail without affecting the workflow boundary. It may be omitted.
- `unknown`: its effect is not yet supported by evidence. Inspect more or ask before rendering.

For every material guard, map both the pass and non-pass outcomes and state the exact effect. In particular, distinguish whether background work continues, its result is suppressed, a downstream write is blocked, the work itself is skipped, or a manual path becomes available. Do not mechanically draw every `if`; draw every behavior-changing branch.

Do not render while any material branch lacks a diagram mapping.

## Model the workflow

Use PR Lens as the rendering engine. Before the first PR Lens command in a session, load its current manual:

```bash
npx @coldtea/pr-lens-cli@latest skill
npx @coldtea/pr-lens-cli@latest skill references
```

Write `<work-dir>/graph.json` using the current contract.

Modeling rules that preserve completeness:

- Draw explicit guard nodes for validation, identity checks, permissions, feature flags, deduplication, and revision checks when their failure changes behavior.
- Show both outcomes of every material guard. Label edges with the condition and the resulting action, such as `match → continue` and `mismatch → 409; manual review`.
- A branch that excludes data but does not stop background work must say exactly that. Distinguish `work skipped`, `result ignored`, `write blocked`, and `manual path selected`.
- Show retries, leases, timeouts, idempotency, stale-result rejection, rollback, and dead-letter/manual recovery when present.
- Show durable state transitions and audit records, not just calls between services.
- Include unchanged direct neighbors that explain the blast radius.
- Attach exact file and line references to implementation-backed nodes, edges, flow steps, tables, and relations.
- Use a data model only when schema or stored shape is material to understanding the workflow.

Prefer one architecture overview, a focused child view for each decision-heavy or failure-heavy slice, and separate data-flow roots for materially different sequences. Do not force several branches into one unreadable flow.

## Write the guided walkthrough

Use three to twelve behavior-change steps. Give every safety-critical guard, manual alternative, and terminal failure that changes user or system behavior its own step. The focus must point at the smallest view or consecutive flow messages that show the branch.

Do not end on a recap. End on the final real state change or outcome.

## Validate, render, and audit completeness

```bash
npx @coldtea/pr-lens-cli@latest validate "<work-dir>/graph.json"
npx @coldtea/pr-lens-cli@latest render "<work-dir>/graph.json" --out "<work-dir>/rendered"
```

Fix every validation error. Then cross-check `<work-dir>/workflow-coverage.md` against the rendered graph:

- The branch inventory has no unmapped material branch.
- Every `present` guard has pass and non-pass outcomes.
- Every terminal status appears in a flow or focused view.
- Every external write and durable state transition appears.
- Every retry or manual recovery path appears.
- Diagram claims have source evidence; unproven behavior is absent and disclosed in the handoff.

Inspect at least the overview, every branch-heavy child view, the data flows, and the walkthrough embed. A valid document can still be incomplete.

## Package the single result

Resolve the target repository root, choose a descriptive kebab-case filename, and run:

```bash
diagram_repo_root="$(git rev-parse --show-toplevel)"
node "<skill-dir>/scripts/build_gallery.mjs" \
  "<work-dir>/rendered/manifest.json" \
  "$diagram_repo_root/.diagrams-luma/<workflow-name>.html"
```

The builder creates `.diagrams-luma/` when needed and embeds the light/dark SVG pairs, walkthrough, and interaction code into one offline HTML file. Open the file and verify fullscreen, zoom, pan, and reset on a representative diagram, then hand back that path as the only diagram deliverable. Temporary build artifacts must not be presented as additional outputs.

## Explain how rendering works

When the user asks how PR Lens produces the SVGs or wants to extend the renderer, read [references/pr-lens-rendering.md](references/pr-lens-rendering.md).
