---
name: desk-verification
description: Load when about to claim any work is complete, fixed, passing, or verified on the ZTPK desk - requires running the actual command and confirming its output before any success claim. Adapted from obra/superpowers verification-before-completion.
---

# Desk Verification (evidence before claims)

**Iron law:** no success statement without a command that ran and output you
read. "Should work", "looks right", and "the code says so" are not evidence.

## Before any completion claim

1. Identify the exact claim: what works, on what path, through which entry
   point.
2. Run the user's or the project's real command for it — for this desk that is
   `npm run test:all` in the repo, plus any targeted `node -e` probe of the
   changed seam. For servers, curl the actual endpoint. For agents, exercise
   the actual message path.
3. Read the output. PASS must appear in the output, not in your expectation.
4. If the check cannot run (missing dependency, dead process), say so
   plainly and mark the work UNVERIFIED in GROUND.md. Never bank unverified
   work as done.

## Desk-specific evidence rules

- **Engine changes:** prove the seam end-to-end (message in, SOURCE line
  out, one door — scrubber+ledger), not just unit-level.
- **Ledger:** never write to `ztpk-ledger.chain`; verification is
  `verifyChain()` read-only. Fork at entry 58 stands until owner ruling.
- **Fortress (phone FORTRESS-LAN):** READ/COPY/BACKUP ONLY — verification
  there means checksums and listings, never mutation.
- **Runtime claims** (process up, port listening): verify with `curl` /
  `pgrep` in the same turn as the claim, not from memory of a previous turn.

## Failure handling

If the check fails: do not commit, do not claim progress. Diagnose first
(desk-systematic-debugging), fix, re-run the check, then claim. If the same
check fails twice, stop and report the disagreement instead of forcing it.

Appended corrections, never deletions — same rule as GROUND.md.
