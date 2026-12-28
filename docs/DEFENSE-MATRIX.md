# DEFENSE MATRIX — 3-layer local defense (draft 2026-12-28)

Owner doctrine (kernel posture): verify, don't assume; never act
unsupervised; document every change. No real LAN IPs in this repo —
all examples use placeholders.

## Layer 1 — Outer ring: VyOS perimeter
- Platform: VyOS stream 2026.11 generic amd64 ISO
  (community-downloads.vyos.dev), minisign-verified against the VyOS
  public key.
- Deploy: VM (Hyper-V) or spare x86 box; 2+ NICs (WAN placeholder
  `WAN-if`, LAN placeholder `LAN-if`).
- Baseline config sketch (placeholders only):
  ```
  set system host-name vyos-edge
  set interfaces ethernet WAN-if address dhcp
  set interfaces ethernet LAN-if address 10.99.0.1/24   # placeholder LAN
  set protocols static route 0.0.0.0/0 next-hop WAN-GW  # placeholder GW
  # firewall: default-deny inbound on WAN-if; allow established/related;
  # allow LAN -> WAN; log dropped packets
  set firewalls name WAN-IN default-action drop
  set firewalls name WAN-IN rule 10 action accept state established enable
  set firewalls name WAN-IN rule 20 action accept state related enable
  set firewalls name WAN-IN rule 30 action drop log enable
  ```
- ISO verification:
  `minisign -Vm vyos-2026.11-generic-amd64.iso -P RWTR1ty93Oyontk6caB9WqmiQC4fgeyd/ejgRxCRGd2MQej7nqebHneP`

## Layer 2 — Middle ring: detect & fail loud
- Purpose: alarm loudly on breach or config revert; never silently fail
  open.
- Seeds already on the box: Windows System event 7040 watch (service
  start-type flip-flops), desk log watchers.
- Mechanisms: log anomaly alerts, port-scan detection on `LAN-if`,
  config-drift detection against a known-good backup.
- Action on alarm: page owner + write incident note. No autonomous
  lockdown without owner word.

## Layer 3 — Inner ring: durable & self-healing
- Pattern: the `assert-locks` watchdog
  (`C:\Users\fafot\Scripts\assert-locks.ps1` + `AssertWinLocks` task,
  every 15 min, SYSTEM).
- Extend the same pattern to VyOS: periodic config backup + diff +
  re-assert of the known-good ruleset (VyOS CLI commit), only with
  owner-approved baseline.
- Everything logged; every change requires owner approval.

## Status (2026-12-28)
- VyOS ISO downloading to `~/vyos/` (detached curl, survives app
  restarts); minisign installed locally at
  `~/tools/minisign-root/usr/bin/minisign`.
- `assert-locks` watchdog LIVE on the Windows box — validated by
  catching and fixing service registry reverts.
