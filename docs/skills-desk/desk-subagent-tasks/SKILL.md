---
name: desk-subagent-tasks
description: Load when dispatching a multi-task build or probe to child agents on the ZTPK desk - fresh-context implementer plus fresh reviewer per task, reports appended to GROUND. Adapted from obra/superpowers subagent-driven-development; feeds MESH-ROUTER-AGENT.
---

# Desk Subagent Tasks (fresh eyes per task)

Multi-task work goes through child agents: a fresh implementer per task and a
fresh reviewer per task. A context that did the work cannot fairly grade it.

## Task loop

1. **Brief the implementer** with a self-contained prompt: exact file paths,
   exact interfaces, the test that proves the task, and the standing rules
   (no `git add -A`, no ledger writes, fortress is read-only, never write the
   metering word). The brief assumes the child has ZERO project context.
2. **Implementer returns:** what changed, commands run, verbatim outputs.
3. **Brief a DIFFERENT reviewer** (fresh child, no implementer context) with
   the diff and the spec: try to prove the work wrong — wrong files, missing
   checks, invented success, standing-rule violations.
4. **Reviewer verdict:** PASS → commit+push the task (verified work only).
   FAIL → back to implementer with the review attached. Two FAILs on the
   same task → surface to the owner, do not loop a third time.
5. **Append** each task's outcome to GROUND.md under the current sweep.

## Sizing

- One task = one verifiable outcome, small enough for a child that has never
  seen the repo. If the brief cannot state the proving test, the task is not
  ready to dispatch.
- Independent tasks dispatch in parallel; dependent tasks wait.

## Desk wiring

- This protocol is the task layer for MESH-ROUTER-AGENT.md: the router owns
  transport (livewire), this skill owns discipline.
- ROUTER-ALPHA/BETA/GAMMA and any future agents follow the same loop.
- Never dispatch work that writes to the ledger or mutates the fortress.
