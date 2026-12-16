---
name: desk-ground-arrival
description: Load on every session start or resume on the ZTPK desk - read GROUND.md snapshot first, scan session logs newer than LAST_CONSOLIDATED, consolidate, then work. Operationalizes the owner's standing order.
---

# Desk Ground Arrival (ground before work)

The builder forgets; files remember. Before any other work in a session:

1. Read `~/fortress-archive-20261212/restore/ztpk-framework/GROUND.md` —
   snapshot, decisions, still-open list.
2. Scan CLI session logs newer than `LAST_CONSOLIDATED` (all sessions:
   subagents, failed sessions, base-model sessions — work exists in logs
   even when the agent that did it is gone).
3. Consolidate anything material into GROUND.md: completed work, decisions,
   discoveries, state changes. Update `LAST_CONSOLIDATED`. Empty scan still
   updates the marker.
4. Commit+push if anything changed (standing rule: verified work only,
   never `git add -A`).
5. Then start the session's actual work, with ground in hand.

## Rules

- Never delete ground. Corrections are appended with dates.
- Conflicts: journal entry wins for detail, GROUND.md wins for currency.
- Scheduled sweeps fire 2x daily (09:00/21:00 cron, loop 1d047d9c); this
  skill covers every other arrival: new session, resume, subagent spinup.
- Do not write the ledger. Do not touch the fortress beyond read/copy.

This skill is the Vibe-native port of superpowers' session-start hook:
instead of injecting a hook script, the routing description makes every
arrival load the protocol.
