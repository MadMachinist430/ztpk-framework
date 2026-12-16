# dev-bench/ — Gen-1 artifacts salvaged from the pre-recovery bench

Source: `~/dev/ztpk-framework` (NOT a git clone — flat working dir,
Dec 11-12 2026, pre-dating the fortress archive restore). Copied here
2026-12-16 by the brain agent under the owner's review-and-edit
authorization. The original bench directory is untouched.

## Why this matters (lineage)

The bench is where the build lived between the Termux childhood and
the restore. Several organs here exist nowhere else in the repo, and
two of them are ancestors of tonight's work:

### vibe-link.js — THE MESH ORGAN (Dec 11-12)
Outbound-only WebSocket bridge: Vibe (WSL) <-> fortress:3000.
Security posture per standing orders: CLIENT only — dials OUT,
listens on NOTHING ("it has no door"). Auto-reconnect with backoff,
optional ZTPK_DROP_TOKEN, dies with its session. Modes: `say` (one-
shot) and `listen` (standing relay).
This predates the Nyx Gen-2 handshake (83af4d1) and is the natural
transport for the desk-fortress link when the fortress listener is
ruled in. REVIEW VERDICT: keep as-is; candidate wiring for Gen-3.

### recall-fix.js — THE DIAGNOSIS (Dec 11)
Documented the recall disease live over the wire BEFORE the
learning-engine rewrite fixed it a different way: writes sealed
perfectly, reads never matched ("storage keys and retrieval keys
never agree"), plus the first ledger-integrity anomaly on record
(4469 entries, ledgerValid false, integrityStats checks 0).
Its subjectKey() normalization (lowercase, strip question
scaffolding, recall by subject) is an improvement CANDIDATE for the
current searchLearned() — not yet merged; folding it in is a
deliberate future edit, not a salvage-time rush.

### brain-net.js — zero-dependency HTTP client for bare Termux
The brain's network layer when the fortress had no node_modules.
KEEP: fortress-side utility for any future listener (owner ruling
required before anything runs there).

### edge-helper.js / ztpk-sms.js / drop-server.sh / verify-ledger.sh
Grid pieces from the Gen-1 era. verify-ledger.sh is the hand-rolled
integrity checker that predates the ledger's built-in validation.

## NOT copied (divergent state, owner's call)

The bench holds its own `ztpk-brain.json`, `ztpk-brain.vibe.json`,
`ztpk-ledger.chain`, and `chat-server.js`. Those are divergent state
from the pre-recovery era — merging them into the repo risks the
exact corruption the recovery fought. They stay on the bench until
the owner rules. The bench ledger may contain the 4469-entry chain
recall-fix.js examined; if so it is historically significant and
worth a deliberate archive decision, not an auto-copy.
