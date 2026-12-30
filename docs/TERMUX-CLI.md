# Termux CLI Integration — Progress & Cheatsheet

Updated: 2026-12-30

## Status at a glance

| Item | Current state | Evidence |
|---|---|---|
| Upstream CLI | `mistral-vibe` 3.2.4, Apache-2.0; maturin/pyo3 hybrid with a compiled Rust native extension | Upstream repo + package metadata |
| Official TUR package | PR `termux-user-repository/tur#3390` is **open and not merged**; rechecked 2026-12-30 | https://github.com/termux-user-repository/tur/pull/3390 |
| Working fork | `MadMachinist430/tur`, branch `add-mistral-vibe`, HEAD `fddc193` | Git clone checked 2026-12-30 |
| Native dependency fix | Fork adds `python-cryptography` + `python-brotli`, sets `PIP_NO_BUILD_ISOLATION=1`, and relaxes the exact cryptography pin | Fork `tur/mistral-vibe/build.sh` |
| Phone pip install | Last phone-verified result: failed building `cryptography`; `vibe` not installed | `GROUND.md`, 2026-12-29 entries |
| A15 wheel build | **Owner-reported**, not phone-verified: build failed soft at 8%; exact error unknown | Owner report, 2026-12-29 |
| SSH / mesh link | Not confirmed. Needs device IP + Termux username, then owner approval for mesh registration | `GROUND.md`, 2026-12-30 entry |
| Phone reachability | Unreachable on port 8022 at last watcher checks; desk agents remain read-only | Watcher entries, 2026-12-29/30 |

## Integration paths

| Path | Status | Notes |
|---|---|---|
| Official TUR package | Preferred after PR merge | With `tur.sources` configured: `pkg install mistral-vibe` |
| Prebuilt Termux wheel | Not confirmed | Would avoid the long Rust/maturin compile if a compatible aarch64 wheel exists |
| Manual pip / maturin build | Known failure path | Isolated pip build failed on `cryptography`; requires Rust, maturin, native deps, and no build isolation |

## Termux command cheatsheet

### Base build/SSH dependencies

```bash
pkg update && pkg upgrade
pkg install -y openssh rust python git clang make pkg-config libopenssl \
  binutils patchelf cmake ninja python-cryptography python-brotli
pip install maturin
```

### SSH access from the desk

On the Termux device:

```bash
mkdir -p ~/.ssh && chmod 700 ~/.ssh
# Append the desk public key to ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
sshd
ip addr
```

From the desk:

```bash
ssh -i ~/.ssh/fortress_ed25519 -p 8022 <TERMUX-USER>@<PHONE-IP>
```

### Read-only install/build checks

```bash
pgrep -x pip          # never pgrep -f
which vibe
pip show mistral-vibe
tail -1 ~/vibe-install2.log
```

### Post-install verification

```bash
vibe --version
pip show mistral-vibe
which vibe vibe-acp vibe-app-server
```

Do **not** perform interactive auth after a successful install.

## TUR fork / build script notes

Clone the working fork for reference or manual packaging:

```bash
git clone https://github.com/MadMachinist430/tur.git -b add-mistral-vibe ~/tur
cd ~/tur/tur/mistral-vibe
```

`build.sh` is a Termux package script intended for `termux-build`.
Do **not** run `pkg update build.sh` or `pkg upgrade build.sh`; `build.sh`
is a file, not a package name.

The fork at `fddc193` is the current source of truth for the native
cryptography/brotli fix. The banked copies in `docs/termux/` predate that
fix and are older references.

## Build policy for this project only

- Reuse confirmed artifacts; verify once.
- Rebuild only when inputs change or verification fails.
- Cache the wheel/native `.so` and build logs; avoid full rebuilds per attempt.
- Desk agents treat the phone as read-only unless the owner rules otherwise.

## Open items / next actions

1. Owner decision: merge TUR PR #3390, use a prebuilt wheel if available, or continue the manual native build path.
2. When the phone is reachable, read the actual A15/wheel build log before any retry; the exact failure is not yet verified.
3. Confirm A15 SSH access (`sshd` + `authorized_keys`), then obtain the device IP/Termux username for mesh registration with owner approval.
4. Verify final install with `pip show mistral-vibe`, `which vibe`, and the CLI entry points.
5. Refresh the older banked `docs/termux/` build copy if the fork becomes the canonical packaging source.

## Progress timeline

| Date | Progress |
|---|---|
| 2026-12-17 | TUR package/build script authored; upstream identified as a maturin/Rust hybrid |
| 2026-12-25 | PR #3390 opened; phone pip failed on `cryptography`; native crypto/brotli fix pushed as `fddc1931` |
| 2026-12-28 | Fork clone link confirmed; fresh-clone A15 build path discussed |
| 2026-12-29 | Phone pip remained failed; A15 build attempted; owner reported wheel build failed soft at 8% |
| 2026-12-30 | PR rechecked open; phone unreachable; this cheatsheet created |

## References

- PR: https://github.com/termux-user-repository/tur/pull/3390
- Fork: https://github.com/MadMachinist430/tur.git (`add-mistral-vibe`)
- Upstream: https://github.com/mistralai/mistral-vibe
- Local older references: `docs/termux/mistral-vibe-build.sh`, `docs/termux/mistral-vibe-tur-package.patch`
- Dated evidence: `GROUND.md`
