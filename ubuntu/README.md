# Ubuntu Desk Section — checkmateos (WSL2)

Desk-side orchestration for the ZTPK build mirrored from the fortress
(Termux @ FORTRESS-LAN). Fortress = production, this box = precision work.

## What lives here
- `mirror.sh start|stop|status` — normal orchestration boot of the restored
  framework (plain `node src/server.js`, no ceremony).
- `FORTRESS-ARCHIVE-MANIFEST.txt` — provenance of the 2026-12-12 read-only
  backup the mirror was restored from.

## Golden boot preserved, not ported
The fortress boot sequence (ztpk-ghidra -> dt4 -> dragon-boot.sh, Ghidra on
Termux:X11) is owner-built and lives ONLY on the fortress and in the
checksummed archive. Do not port it to the desk without explicit owner order.

## Desk rules
- The git index on this repo is a fossil relative to the fortress working
  tree: NEVER `git add -A`. Commit only deliberate, separate changes.
- Desk copy of ztpk-brain.json / ztpk-ledger.chain may mutate while the
  mirror runs; pristine evidence stays in the archive tarballs.
- SSH: `~/.ssh/github_ed25519` (deploy key) for github, `fortress_ed25519`
  for the fortress link (outbound-only; fortress accepts nothing inbound).
