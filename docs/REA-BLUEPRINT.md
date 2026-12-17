# REA BLUEPRINT & DESK HARNESS — Reverse Engineer Anything, desk-native port

Source: https://github.com/morluto/rea (cloned read-only at
`~/tools/reference/rea`, 10914 files, 210MB). Dec 2026. Owner order:
"build a harness to use it like REA."

## What REA is

An agentic RE harness + MCP server: the coding agent drives local analysis
tools (Ghidra headless, Hopper, IDA, JADX, ...) through a protocol layer,
inspects apps/binaries without source, explains features with evidence, and
builds from findings. 130+ tools, dozens of providers. All local.

## The pattern (what we took)

    agent <-> protocol layer <-> provider bridge <-> engine (headless)

- REA's protocol layer is MCP + 130 tools. Ours is one CLI: `ghidra-harness`.
- REA's Ghidra bridge is a JVM extension plugin. Ours is analyzeHeadless +
  a Jython postScript that dumps JSON (functions + decompiled C + strings +
  imports), cached by binary hash. One-shot, no persistent JVM — right for
  a 3GB box.
- REA's evidence taxonomy SEEN / INFERRED / UNKNOWN — adopted verbatim as
  desk law (skill `desk-reverse`).

## What was built (2026-12-16)

- `~/tools/ghidra-harness` (python3, compiles clean) — commands: status,
  analyze, decompile <bin> <func>, functions, strings. Fail-soft with
  printed setup steps when Ghidra/Java missing. Cache in ~/tools/re-output/,
  projects in ~/tools/ghidra-projects/. GHIDRA_HOME env or autodetect.
- `~/tools/ghidra-harness.d/dump_all.py` — Ghidra postScript: decompiles all
  functions (DecompInterface), extracts defined strings (cap 5000), external
  symbols, writes JSON tagged evidence=SEEN with provenance.
- Skill `desk-reverse` (user scope + mirrored docs/skills-desk/) — evidence
  tagging law, fortress read-only rule for binaries, RAM discipline.

## Verification

- Harness compiles; `status` verified: correctly reports ghidra+java
  missing and prints the setup ladder (fail-soft works, evidence=UNKNOWN).
- FULL PLUMBING verified with a fake analyzeHeadless shim: analyze -> hash
  cache -> decompile lookup all returned correct JSON (exit=0, SEEN tags).
- NOT yet verified end-to-end with real Ghidra — desk has no Java and no
  Ghidra (3GB RAM box). Setup when owner gives the word:
    sudo apt install -y openjdk-21-jdk-headless
    # Ghidra public release from NSA GitHub (no auth needed), unzip ~/ghidra
  Headless needs roughly 1-1.5GB heap — tight but viable on 3GB for
  small/medium binaries; big targets may need the phone or a bigger box.
- Separate and unrelated: the owner's private MadMachinist430/ztpk-ghidra
  repo (Termux launcher + dt4 + dragon-boot.sh) still needs auth to clone;
  the harness does NOT depend on it — it works on any local binary.

## Relationship to Ghidra-ZTPK (phone)

The phone build proved constrained-Ghidra works (native ARM64 Termux,
milestone Nov 2026). The desk harness is the Ubuntu-side counterpart: when
the desk engine is installed, a target can be analyzed on either machine —
desk via ghidra-harness, phone via the existing build — same evidence law.

## OPERATIONAL LESSONS (2026-12-17, first real-target runs — appended)

- /bin/true: full analyze OK (~1 min). /bin/ls: EXCEEDS the default 900s
  budget on this box — raised budget needed (GHIDRA_HARNESS_TIMEOUT env).
- HARNESS BUG #1 (found by use, fixed same day): on subprocess timeout the
  child analyzeHeadless JVM was orphaned, leaking RAM. Fix: configurable
  GHIDRA_HARNESS_TIMEOUT (default 900) + start_new_session + process-group
  kill on expiry.
- FOOTGUN (shell, not harness): `pgrep -f`/`pkill -f` match their OWN
  wrapper's command line — a pkill whose pattern appears in your own
  command string kills your own shell (observed: returncode -9). Always
  verify kills with `ps aux | grep X | grep -v grep`.
- RAM calibration: during analysis, free RAM dropped 2.7GB -> 1.4GB avail.
  One Ghidra run at a time on this box; do not parallel-analyze.
- Evidence law held: failed runs return evidence=UNKNOWN, never guess.
