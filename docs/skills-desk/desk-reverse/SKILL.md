---
name: desk-reverse
description: Load when asked to reverse engineer, decompile, or analyze a binary on the ZTPK desk - use ~/tools/ghidra-harness (Ghidra headless) and tag every finding SEEN, INFERRED, or UNKNOWN. Modeled on REA (Reverse Engineer Anything).
---

# Desk Reverse (evidence-tagged binary analysis)

Harness: `~/tools/ghidra-harness {status|analyze|decompile|functions|strings}`
→ Ghidra headless → JSON dump, cached by binary hash. Run `status` first.

## Evidence law (from REA, desk-adopted)

Every claim in an analysis report carries exactly one tag:

- **SEEN** — the binary itself proves it. Only harness dump output qualifies:
  a decompiled function, a string with an address, an import. Cite the
  address or function name.
- **INFERRED** — a pattern-based deduction (naming conventions, call
  structure, string context). Say what the inference rests on.
- **UNKNOWN** — unresolved. Say so. An honest UNKNOWN beats a confident
  INFERRED wearing a SEEN costume.

Never upgrade a tag to make the report look stronger. That is the reverse
engineering version of claiming a test passed without running it.

## Desk rules

- The fortress (phone) is READ-ONLY: never point the harness at binaries on
  FORTRESS-LAN for mutation — copy the binary to the desk, analyze the
  copy, keep checksums with the copy.
- Analysis copies and dumps live in `~/tools/re-output/` and
  `~/tools/ghidra-projects/` — treat dump contents as potentially sensitive
  (they contain the analyzed target's strings and logic).
- If the box runs out of RAM mid-analysis (3GB box, Ghidra is heavy),
  report the binary's size and fail-soft instead of swapping the box to
  death. Kill with the harness's timeout, not by freezing the desk.
- Findings that feed ZTPK work (e.g. how a target validates its watchword)
  go into GROUND.md as discoveries, never into the ledger.
