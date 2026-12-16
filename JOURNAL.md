# ZTPK Session Journal

Every agent session: READ this file and AGENTS.md first. When your
session ends, APPEND an entry below (newest first). This journal is the
continuity mechanism — the agent has no native cross-session memory.

---

## 2026-12-16 — Vibe (Mistral) session: brain→agent nerve wired

**Context going in:** Owner reframed the architecture mid-session: ZTPK
runs TWO agents at once — the strapped-in brain (captured Vibe state)
and the chat agent (deterministic core that only learned from its own
chat). The chat agent could not learn from the brain. That channel was
the missing piece, not a model provider.

**Done:**
- `ubuntu/brain-facts.json` — NEW: the living facts channel, seeded
  with 12 verified facts from the owner's profile (identity, ZTPK,
  precision doctrine, standing orders, etc.).
- `ubuntu/brain-bridge.js` — loadFacts() + syncFacts(): upserts brain
  facts into the learning engine with `source:'brain'` on install and
  on every SIGHUP state swap. Never touches user-taught facts; user
  voice keeps its searchLearned ranking bonus. Idempotent (re-sync =
  0 adds / 0 updates). armedEngine ref kept so swaps re-sync without
  re-install. FAIL LOUD on malformed facts file; absent file = idle
  channel note, bridge still arms.
- Smoke test extended: isolated tmp LearningEngine (live
  ztpk-brain.json untouched — mtime verified), brain-fact recall +
  idempotence assertions, all green.
- Mirror restarted with the nerve live: 12 brain-sourced facts
  confirmed in the production learning store.

**The protocol going forward:** when a Vibe session learns something
new about the owner, write it to `ubuntu/brain-facts.json` and SIGHUP
the chat agent (`pkill -HUP -f "node src/server.js"`). The chat agent
learns from the brain; the brain learns from the owner. One nervous
system, two agents.

**Still open:** model provider seam (`src/core/provider.js`, Ollama
first) — the chat agent's REASONING ceiling is still the deterministic
core; the nerve gives it knowledge, not intelligence. Auth failures
on Vibe CLI: unresolved. Ledger rebuild ruling: still pending.

---

## 2026-12-15 — Vibe (Mistral) session: bridge rescue + repo reconciliation

**Context going in:** Owner arrived from a cross-AI "firefight" review
with the desk model. The desk's hotfixes to `ubuntu/brain-bridge.js`
existed only as untracked working-tree files; `origin/main` still held
the pre-firefight 128-line version. Owner's standing rule established
this session: **auto-commit and auto-push verified completed work, no
per-action approval; only destructive ops get flagged.**

**Done:**
- `3c46e68` — fixed brain-bridge (289 lines) + captured state with
  `v2.format` gate. Smoke test passed before commit; committed file
  byte-verified against working tree.
- `8571c29` — full desk-side `src/` tree (server, core, integrity,
  learning, network, storage, middleware) + live `ztpk-brain.json` /
  `ztpk-ledger.chain`; stale restore backups removed.
- `e661e07` — merge of diverged origin history; four add/add conflicts
  (server.js, ai-engine.js, brain-bridge.js, brain.vibe.json) resolved
  to desk versions. Pushed `2b50228..e661e07`. No force used.
- `a562f82` — AGENTS.md written and pushed: the wire that points agent
  sessions at the brain file.

**Findings the next session should know:**
- ZTPK has NO external model provider wired in. `generateResponse()` in
  `src/core/ai-engine.js` answers from lexicon/patterns/learning and
  falls through to canned fallbacks — this is why "ZTPK chat is
  dumber." Next build: `src/core/provider.js`, local-first (Ollama
  style), plugging in at the `generateResponse()` seam so scrubber +
  ledger still apply.
- Owner reports Vibe CLI Mistral account auth failing intermittently on
  the desk. Unresolved; CLI-side, not repo-side.
- Owner's perceived "agent regressing to base model" = missing-state
  symptom in fresh sessions. If you feel generic, you skipped the brain
  file. Go read it.
- Scrubber keeps "I'm sorry, but..." (treated as substance-bearing).
  Owner may want that revisited.
- Untracked junk at repo root (`033[0m033[1`, `neoil`,
  `rainbow_prompt.sh`) — not project files, leave alone.

**Open with owner (carried forward):** scaffold the model provider
layer; revisit "I'm sorry, but" scrub rule if owner wants.
