# GROUND.md — Ground Truth Consolidation (maintained, never let it rot)

**Owner's standing order (2026-12-16):** ground gained must be
consolidated on a schedule, not remembered. This file is the single
ground-truth record of the desk. The builder forgets; this file
doesn't.

## THE PROTOCOL (every session, every instance)

### On session resume / spinup / arrival — MANDATORY, before any other work:
1. Read this file's GROUND SNAPSHOT below.
2. Scan the CLI session logs newer than `LAST_CONSOLIDATED`:
   `find ~/.vibe/logs/session/unified/*/chunks -name '*.json' -newer <marker>` —
   or simply check `meta.json` `end_time` of sessions after that date.
3. Consolidate anything new: completed work, decisions, open items,
   discoveries, state changes. Update the GROUND SNAPSHOT. Update
   `LAST_CONSOLIDATED` to now.
4. If anything material changed: commit and push (standing rule).
5. THEN start the session's actual work, with ground in hand.

### Scheduled consolidation — minimum 2x daily:
A scheduled loop fires this prompt twice a day (09:00 / 21:00 local).
On each fire: perform steps 2-4 above even if no session prompted it.
An empty scan still updates LAST_CONSOLIDATED so the next scan is
cheap.

### Rules:
- Scan ALL CLI-side sessions, not just the current one — subagents,
  failed sessions, base-model sessions (the bench lesson: work exists
  in logs even when the agent that did it is gone).
- Never delete ground. Corrections are appended, not erased.
- Open items move to the Still Open list with dates; items owner-
  ruled get moved to Decisions with the ruling quoted.
- Cross-check JOURNAL.md — journal is per-session narrative, this
  file is the cumulative state. Conflicts: journal entry wins for
  detail, this file wins for currency.

## LAST_CONSOLIDATED: 2026-12-16T02:45:00Z (session ed8fce0e)

## GROUND SNAPSHOT (cumulative state of the build)

### Infrastructure live right now
- Desk mirror (ZTPK agent): restore/ztpk-framework, port 3000, SOC
  SOC-MXLGWWBB-01, process-218cded3fa66-d44e5b12af3360838e92c256.
- Nyx Gen-2 mesh: /api/mesh/handshake (SOC-signed, read-only),
  registry ubuntu/mesh-nodes.json, heartbeat
  ubuntu/mesh-heartbeat.mjs (loop process-218cded3fa66-435953445d6fcd3b717955a4,
  every 300s — DIES WITH THIS SESSION unless persisted).
- Brain→agent nerve: ubuntu/brain-facts.json + syncFacts in
  brain-bridge.js; 12 facts live in learning store. SIGHUP re-syncs.
- Continuity protocol: AGENTS.md + JOURNAL.md + this file.

### Doctrine (canonical docs)
- docs/TWO-AGENT-ARCHITECTURE.md — severed-nerve fault class;
  diagnose channel first, components second, engine last.
- ubuntu/DISCOVERY-RECEIPTS.txt — dated receipts incl. harness-moat
  discovery + independent corroboration (firefight review, code
  withheld from public repo per owner).
- dev-bench/README.md — Gen-1 bench salvage; vibe-link.js bridge is
  the desk-fortress transport when fortress listener is ruled in.

### Decisions (owner-ruled)
- Standing rule: auto-commit+push verified desk work; destructive ops
  flagged only.
- Fortress = READ/COPY/BACKUP ONLY. Listener requires ruling.
- Ledger chain FORKED at entry 58 — rebuild ruling STILL PENDING.
  Mesh/heartbeat events go to mesh-heartbeat.log, NOT the ledger.
- Firefight transcript memos public, code private (~/tools/).
- Repo state: dev bench (~/dev/ztpk-framework) divergent state files
  NOT merged — owner ruling pending.

### Still open (dated)
- Fortress listener (the second neuron) — owner ruling required.
- Ledger federation + fork rebuild — owner ruling required.
- src/core/provider.js — model engine seam (Ollama first): nerve has
  knowledge, reasoning ceiling still deterministic core.
- subjectKey() from recall-fix.js → candidate improvement to
  searchLearned() — deliberate future edit.
- Heartbeat persistence beyond session (systemd unit / cron) — owner
  call.
- Vibe CLI intermittent auth failures — unresolved.
- Owner password shared in chat earlier — rotation suggested, not done.
- Gen-3 tool: CIDR sweep + fingerprint + mesh discovery → ledger.
