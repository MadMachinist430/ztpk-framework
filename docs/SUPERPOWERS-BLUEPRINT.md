# SUPERPOWERS BLUEPRINT — obra/superpowers, audited & ported to the desk

Source: https://github.com/obra/superpowers (cloned read-only at
`~/tools/reference/superpowers`, 269 files, 15 skills). Dec 2026.

## What it is

A complete software development methodology shipped as composable skills
plus session-start hooks. Core loop: brainstorm → spec → bite-sized plan
written for a context-free engineer → per-task subagent implement+review →
evidence-gated completion. Skills trigger automatically; the agent doesn't
need to be told.

## Pluses (ranked for this desk)

1. **verification-before-completion** — "evidence before claims, always."
   No success statement without a command run and its output read. Kills
   the exact failure class that cost us days (seam declared working before
   an end-to-end run existed).
2. **systematic-debugging** — iron law: no fixes without root cause.
   Phases: reproduce → hypothesize → prove cause → fix → re-prove. Merges
   1:1 with our severed-nerve doctrine; we added the desk order: channel →
   components → engine.
3. **subagent-driven-development** — fresh-context implementer + fresh
   reviewer per task, fix-loop capped, reports structured. This is the
   missing task discipline inside MESH-ROUTER-AGENT (router had transport,
   not protocol).
4. **writing-plans** — plans addressed to an engineer with zero context.
   Same philosophy as GROUND.md: the builder forgets, files must remember.
5. **Session-start hooks** — the trick that makes discipline fire without
   being asked. Vibe-native equivalent: skill routing + GROUND arrival.

## What we skipped and why

- **using-git-worktrees** — Vibe has `vibe:worktree` built in.
- **brainstorming** — owner is the spec source and hates ceremony; the
  brainstorm step would be theater here.
- **diagnosing-superpowers** — self-audit of their own framework; ours is
  GROUND.md sweeps.
- Marketplace/telemetry/commercial plumbing — not ours.

## What was implemented (2026-12-16)

Four desk skills ported and adapted (credited to superpowers in each
frontmatter description), live at user scope `~/.vibe/skills/` so they fire
in any session on this box, mirrored in `docs/skills-desk/` as receipts:

- `desk-verification` — evidence before claims; desk-specific proof rules
  (engine seam end-to-end, ledger read-only, fortress checksums, runtime
  claims verified same-turn).
- `desk-systematic-debugging` — root cause first, severed-nerve order
  (channel → components → engine), forbidden moves list.
- `desk-subagent-tasks` — fresh implementer + fresh reviewer per task,
  two-FAIL cap, outcomes appended to GROUND; the task layer for the mesh
  router.
- `desk-ground-arrival` — GROUND.md protocol as a loadable skill; the
  Vibe-native replacement for their session-start hook.

## Verification

- Cloned and inventoried (15 skills, 269 files) — receipt above.
- Frontmatter of all four ports validated (name/description schema-checked).
- Benefit argument per skill is in "Pluses"; each port cites its upstream.
- Live discovery requires a session restart or `/reload` (Vibe picks up
  new user-scope skills on next session).

## Full catalog not ported (available if wanted)

brainstorming · writing-plans · executing-plans · finishing-a-development-
branch · requesting-code-review · receiving-code-review · using-git-
worktrees · writing-skills · using-superpowers · test-driven-development
(their TDD SKILL + writing-good-tests.md are worth a read before the next
engine build).
