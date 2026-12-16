---
name: desk-systematic-debugging
description: Load on any bug, test failure, or unexpected behavior on the ZTPK desk before proposing fixes - root cause first, channel before components, components before engine. Adapted from obra/superpowers systematic-debugging.
---

# Desk Systematic Debugging (root cause first)

**Iron law:** NO FIXES WITHOUT ROOT CAUSE INVESTIGATION FIRST. Symptom fixes
are failure — they rot the ground and cost recovery days.

## Desk diagnostic order (severed-nerve doctrine)

The desk's own fault class: two healthy components with a missing channel
between them. Check in this order:

1. **CHANNEL first** — is the path between components alive? (provider seam
   wired? livewire path-gated? SIGHUP handler registered? env var set?)
2. **Components second** — does each side work alone? (engine standalone
   answer, provider reachable via `curl localhost:11434`, bridge loads the
   capture file)
3. **Engine last** — only after both components and their channel check out.

Do not skip to rewriting the engine because it is the most interesting part.

## Phase 1 — Reproduce and read

- Reproduce the failure with the smallest command that shows it.
- Read the actual error and the actual logs (livewire.log, ledger verify,
  heartbeat JSONL, ~/.npm/_logs). Logs describe the moment they were written.
- Form a hypothesis that predicts where the break is BEFORE touching code.

## Phase 2 — Prove the cause

- One probe per hypothesis, cheapest first (echo/SIGHUP/curl probes beat
  code edits).
- A cause is proven only when fixing it changes the failure and reverting
  brings it back.

## Phase 3 — Fix, then prove the fix

- Smallest fix at the root, not a guard at the symptom.
- Re-run the failing check AND the neighboring checks (`npm run test:all`)
  so the fix does not break the next thing.
- Record the fault and its root cause in GROUND.md under the current sweep —
  the builder forgets, the files remember.

## Forbidden moves

- Random config churn ("try these env vars shotgun-style").
- Rewriting a working component because the channel is dead.
- Deleting anything on the fortress without owner's word DESTROY.
