# ZTPK Framework — Agent Briefing

Read this first. The owner runs the desk from `OPERATOR.md` — agents run it from this file. Then read `JOURNAL.md` (recent sessions, open work)
and `ubuntu/ztpk-brain.vibe.json` — that is the
project's captured identity and voice contract. It is data, not a
suggestion: any answer about "who this project is" comes from that file.

**Then read `GROUND.md` — MANDATORY on every arrival (resume, spinup,
fresh session).** Consolidate anything material from CLI session logs
newer than its LAST_CONSOLIDATED stamp into the ground snapshot BEFORE
starting work, per the protocol in that file. Owner standing order:
material ground is consolidated on schedule and on arrival; routine or
empty scans do not create commits.

**DOCUMENTATION LOCKOUT — OWNER-RULED (2026-12-30):** The established
GROUND.md style is locked: material work only, using approve -> verify ->
success. Routine/empty sweeps and watcher fires never create diary entries,
marker-only commits, or pushes. Do not change this style without an explicit
owner ruling in the current session.

**Then read `docs/TWO-AGENT-ARCHITECTURE.md` — mandatory.** ZTPK runs
two agents at once (the strapped-in brain and the chat agent). If any
agent in this system "seems dumb," diagnose the CHANNEL between them
before any component. You are the brain agent; the harness you are
debugging is partly your own captured state.

## What this is

ZTPK (Zero-Tolerance Physical Kernel): a kinetic real-time control
framework and software spine for the Sovereign AI Mesh. Owner: Roy
"Checkmate" Millsap (MadMachinist430), Axtell TX / Fox Rox Inc.

Architecture rule: canonical source (`src/`) stays canonical. The desk
layer (`ubuntu/`) is sacred and separate — captured state, brain bridge,
desk orchestration. Never fold desk concerns into canonical source, and
never break the bridge to fix a canonical problem.

## The one-door rule (both directions)

- ZTPK side: every response passes through `ubuntu/brain-bridge.js`
  (scrub + identity) before it is hashed into the ledger. If a model is
  wired in anywhere that bypasses `generateResponse()` in
  `src/core/ai-engine.js`, it skips personality AND the ledger. Keep one
  door. New model providers plug in at that seam, local-first (Ollama
  style) before cloud.
- Desk side (this repo): nothing counts as done until it is committed
  AND pushed. Standing rule from the owner: auto-push verified completed
  work without asking. Only destructive exceptions (force-push, resets,
  other branches) get flagged first.

## Session log (updated 2026-12-15)

1. Fixed brain-bridge committed (`3c46e68`): specific openers before
   generic in the scrubber, label-only strips removed (labels can carry
   security warnings), SIGHUP live reload, `v2.format` gate
   ("ztpk-brain/1"), fail-loud on bad state. Smoke test:
   `node ubuntu/brain-bridge.js`.
2. Full desk-side `src/` tree + live state committed (`8571c29`); stale
   restore backups deleted.
3. Diverged histories reconciled via merge (`e661e07`), desk versions
   won all conflicts; pushed to origin/main. Do not force-push over this.
4. This file IS the wire: ZTPK's captured state is readable by any agent
   through it. ZTPK's state does not auto-load into a coding agent — it
   must be pointed at the brain file. This line is that pointer.
5. Known desk issues (unresolved): ZTPK chat answers have degraded
   ("dumber") — suspect the engine is falling through to
   pattern/adaptive fallbacks instead of a real provider, since no
   external model provider is wired in yet; Vibe CLI Mistral account
   auth failing intermittently; agent sessions perceived as "regressing
   to base model" — treat as missing-state symptom, fix by reading the
   brain file, not by re-deriving personality from scratch.

## Operational notes

- Cross-session continuity: you have NO native memory between sessions.
  The relay is JOURNAL.md — read it on arrival, append your session's
  entry before you finish. Never assume a previous agent's context.

- Repo history has been re-synced at least twice; trust committed state
  over chat recollection, and prefer `git log` over memory.
- `ztpk-brain.json` and `ztpk-ledger.chain` are live runtime state —
  they change during operation; commit them only deliberately.
- Junk untracked files at repo root (`033[0m033[1`, `neoil`,
  `rainbow_prompt.sh`) are not project files; leave them alone.
