# GROUND.md — Ground Truth Consolidation (maintained, never let it rot)

**Owner's standing order (2026-12-16):** ground gained must be
consolidated on a schedule, not remembered. This file is the single
ground-truth record of the desk. The builder forgets; this file
doesn't.

## THE PROTOCOL (every session, every instance)

### On session resume / spinup / arrival — MANDATORY, before any other work:
1. Read this file's GROUND SNAPSHOT below.
2. Scan the CLI session logs newer than `LAST_CONSOLIDATED`:
   `find ~/.vibe/logs/session/unified/*/chunks -name '*.json' -newer <marker>` —
   or simply check `meta.json` `end_time` of sessions after that date.
3. Consolidate anything new: completed work, decisions, open items,
   discoveries, state changes. Update the GROUND SNAPSHOT. Update
   `LAST_CONSOLIDATED` to now.
4. If anything material changed: commit and push (standing rule).
5. THEN start the session's actual work, with ground in hand.

### Scheduled consolidation — minimum 2x daily:
A scheduled loop fires this prompt twice a day (09:00 / 21:00 local).
On each fire: perform steps 2-4 above even if no session prompted it.
An empty scan still updates LAST_CONSOLIDATED so the next scan is
cheap.

### Rules:
- Scan ALL CLI-side sessions, not just the current one — subagents,
  failed sessions, base-model sessions (the bench lesson: work exists
  in logs even when the agent that did it is gone).
- Never delete ground. Corrections are appended, not erased.
- Open items move to the Still Open list with dates; items owner-
  ruled get moved to Decisions with the ruling quoted.
- Cross-check JOURNAL.md — journal is per-session narrative, this
  file is the cumulative state. Conflicts: journal entry wins for
  detail, this file wins for currency.

## HOSTILE ENVIRONMENT COUNTERMEASURES (2026-12-28, owner kernel doctrine)
Kernel posture: this box is ours; anything that reinstalls bloat or
forces updates is an adversary to remove/neutralize. Verify, don't
assume; never re-enable what owner disabled. Full cleanup record in
the 2026-12-28T00:09:00Z entry below.

### REMOVED (verified gone 2026-12-28 ~00:09Z, elevated PS via WSL)
- Provisioned appx (8 — these were reinstalling themselves despite
  per-user removal): Clipchamp.Clipchamp, Microsoft.GamingApp,
  Microsoft.Xbox.TCUI, Microsoft.XboxGameOverlay,
  Microsoft.XboxGamingOverlay, Microsoft.XboxIdentityProvider,
  Microsoft.XboxSpeechToTextOverlay, MicrosoftTeams. All removed via
  Remove-AppxProvisionedPackage -Online; verified 0 left.
- Per-user appx: all debloat targets gone EXCEPT
  Microsoft.XboxGameCallableUI (protected system app, HRESULT
  0x80073CFA; needs SystemApps/optional-feature route if owner wants
  it gone too).
- Still holding from earlier debloat: Roblox, Spotify, Discord,
  TikTok, Netflix, CandyCrush, Disney, PrimeVideo, Hulu, gaming apps.

### DISABLED (verified 2026-12-28 ~00:10Z)
- Update services Stopped + startup=Disabled + registry Start=4:
  wuauserv, UsoSvc, bits, DoSvc, WaaSMedicSvc (DoSvc/WaaSMedicSvc
  refused SCM change — access denied; registry Start=4 used instead).
- Policy: HKLM\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate
  DisableWindowsUpdateAccess=1 (blocks WU even if services revert).
- Xbox services (earlier debloat, holding): XblAuthManager,
  XblGameSave, XboxGipSvc, XboxNetApiSvc Disabled; XboxService absent.
- NOT touched: Defender AV cluster (Running/Auto) — owner has not
  re-confirmed disabling it; its definition updates (KB2267602) were
  the only things installing "last night".

### WHAT WINDOWS WILL LIKELY RESTORE — AND WHERE TO RECHECK
- Provisioned appx can return via feature updates (if WU re-enabled),
  new-user provisioning, servicing repairs, or the Teams machine-wide
  installer. Recheck: Get-AppxProvisionedPackage -Online filtered to
  the 8 names above; per-user: Get-AppxPackage.
- Update services REVERTED ONCE mid-session (wuauserv+bits back to
  Manual/Running) — do not trust a single check. Recheck services AND
  registry: Get-Service wuauserv,bits,UsoSvc,DoSvc,WaaSMedicSvc;
  HKLM\SYSTEM\CurrentControlSet\Services\<name> Start (4=disabled);
  policy DisableWindowsUpdateAccess must stay 1.
- Update cache C:\Windows\SoftwareDistribution\Download: purge was
  IN PROGRESS at last record (single robocopy /MIR, confirmed
  actively deleting); refills only if WU is re-enabled. Recheck:
  top-level item count = 0.
- Phone watcher blind spot: desk has no route to 192.168.1.0/24
  (eth0 172.26.0.197/20 only). Recheck: ip route. Owner action
  needed (LAN reconnect or phone IP on a reachable subnet).
- Standing recheck: ground-sweep loop 6001424c (09:00/21:00) should
  re-verify this section; phone watcher 88b884e5 every 3h (blind
  until route restored).

### FOLLOW-UP (2026-12-28 ~00:18Z): reversion actor hunt + task lockdown
- Teams machine-wide installer MSI: NOT PRESENT (no uninstall registry
  entries, no Program Files dir) — no MSI reinstall path; only the
  provisioned appx existed, now removed.
- Scheduled tasks: 7 UpdateOrchestrator/WindowsUpdate tasks DISABLED
  (Reboot, Refresh Settings, Schedule Scan, USO_UxBroker_Display,
  USO_UxBroker_ReadyToReboot, Scheduled Start, sih). 10 protected
  system tasks RESIST disable (access denied): Report policies,
  Schedule Scan Static Task, Schedule Work, Start Oobe Expedite Work,
  StartOobeAppsScanAfterUpdate, StartOobeAppsScan_LicenseAccepted,
  UIEOrchestrator, USO_UxBroker, UUS Failover Task, Refresh Group
  Policy Cache. Neutered while update services are Start=4 (a
  disabled service cannot be started by a task); recheck with
  Get-ScheduledTask if services ever revert.
- REVERSION ACTOR: System event 7040 shows BITS start type
  flip-flopping repeatedly on 12/27 (disabled->auto->demand->disabled
  cycles within minutes) — an active process/person is reverting
  service changes. wuauserv+bits reverted AGAIN during this
  investigation; re-asserted (SCM + registry Start=4) and holding.
  WU history confirms NO new update installs since 12/27 10:21PM
  (Defender definitions only) — the lock has held against installs.
- Cache purge progressing: top-level items 9->8 at last check;
  single robocopy /MIR still running.

## LAST_CONSOLIDATED: 2026-12-30T04:15:24Z (arrival consolidation — d87cddd0 01:00→04:03Z)

### Arrival consolidation (2026-12-30 ~04:15Z): session d87cddd0, 01:00Z→04:03Z
- Scan: only d87cddd0 (plus this live session) had logs newer than the 01:00:46Z
  marker. 371 raw entries, deduped by id; chat-only exchange omitted.
- PROCESS RULING (owner, ~01:30-01:31Z): sweepers/loops are READ-ONLY — scan and
  report material findings only; NO GROUND.md edits, marker updates, commits,
  pushes, or PRs. Docs/PR work belongs to the main session/owner. Loop 6001424c
  prompt rewritten to match. CORRECTION (appended, not erased): this file's
  protocol steps 2-4 above are superseded for scheduled sweeper loops by this
  ruling; main-session arrivals still consolidate per desk-ground-arrival.
- Revert record: assistant's attempted doc "lockout" sections were corrected by
  owner and reverted (push 3b26e3d); AGENTS.md+GROUND.md restored to 9c65f40.
- DOC STYLE (owner, ~01:55Z): keep docs/summaries tight and clean, one stack per
  project; no diary-style routine-sweep entries. Also (~01:16Z, THIS PROJECT
  ONLY): reuse pre-confirmed artifacts, verify once, rebuild only on input
  change or failed verification — not a general rule.
- DOC PUSHED: docs/TERMUX-CLI.md, commit 3ee6801 (Termux CLI integration
  cheatsheet). TUR PR #3390 still OPEN at 03:00Z; fork add-mistral-vibe has 4
  workflow_dispatch workflows (packages, package_updates, package_on_device, +1).
- PHONE/A15 SSH LINK ATTEMPT (owner hands-on on Termux after nuking phone,
  02:50→04:03Z): fresh Termux setup; desk pubkey supplied for authorized_keys
  (see ~/.ssh/fortress_ed25519.pub). Lessons: `<...>` placeholders in pasted
  bash parse as redirection and cause newline errors — use real values; phone
  user after nuke is u0_a257 (NOT u0_a400); sshd needed manual start (8022
  refused before). FINAL STATE 04:03Z: permission denied on every attempt;
  next step is an ssh -vv auth trace once the phone IP is known. LINK NOT
  ESTABLISHED. Desk watcher at 03:00Z could not reach the phone (last lease
  .163 dark, LAN sweep found no 8022) — owner is working hands-on on device.

## Previous marker: 2026-12-30T01:00:46Z (ground sweep — A15/evidence/phone state)

### Ground sweep fire (2026-12-30 ~01:00Z): A15, evidence copy, phone state
- Scan: only live session d87cddd0 had chunks newer than the 2026-12-29T09:48:00Z
  marker; no other session logs were newer. Material items below; chat-only
  exchanges omitted.
- A15 SSH LINK: desk supplied key-auth/sshd walkthrough (Termux openssh,
  authorized_keys, port 8022, then mesh registration after owner approval).
  Owner interrupted the setup; SSH/mesh link is NOT confirmed. Open item:
  verify sshd + authorized_keys, obtain A15 IP/Termux username, then test.
- A15 BUILD/POWER: at 2026-12-29 ~11:29Z the build device was at .174 but
  port 8022 refused connection; owner reported 7% battery on a bad charger.
  OWNER-REPORTED, NOT PHONE-VERIFIED: wheel build later failed soft at 8%.
  Owner ruling: let it rest — no retry, no poking, no interactive auth, no
  phone changes until log and phone state are checked first.
- EVIDENCE COPY INCOMPLETE: read-only listing at .170 found three tars
  (~227 MB, ~453 MB, ~907 MB). Detached copy started from .170 (bash PID
  28207); phone load was ~29. At ~11:53Z file 1 stalled at
  151449600 / 237757231 bytes (~64%) when .170 dropped. Partial destination:
  /home/fox/fortress-archive-20261212/phone-evidence/evidence-2026-05-15-1921.tar.gz.
  No final size/SHA-256 verification; files 2-3 not confirmed copied. Owner
  said no rush; leave the partial tar untouched until the phone is reachable.
- PHONE REACHABILITY: watcher at ~12:00Z and ~00:59Z found .163 with no
  route to host; /24 sweeps found no open port 8022 (6 hosts up, then 5).
  Known phone leases are unstable; no phone commands were run while dark.
- SSD UPGRADE OPEN: owner asked for shopping specs; no purchase made. Need
  desk/motherboard make+model and budget before choosing SATA vs M.2 NVMe.
  Safe candidates discussed: 1TB Samsung 870 EVO / Crucial MX500 / WD Blue
  SATA, or 1TB Samsung 990 EVO / WD Black SN770 if NVMe is supported.

## Previous marker: 2026-12-29T09:48:00Z (ground sweep — no new material)

### Ground sweep fire (2026-12-29 ~09:48Z): no new material
- Scanned logs newer than 09:00:00Z: 5 chunk files, all already
  consolidated (watcher fires c0f282d/e83dd41 and related chat). No
  new decisions/discoveries. Marker updated per protocol.

## Previous marker: 2026-12-29T09:00:00Z (phone watcher — same failed state at .170)

### Phone watcher fire (2026-12-29 ~09:00Z): same failed state confirmed
- Phone still at 192.168.1.170:8022 (user u0_a400). pgrep -x pip: no pip
  process; which vibe: not found; pip show mistral-vibe: not found.
- Log tail unchanged: "ERROR: Failed to build 'cryptography'...".
- ROLLBACK POINT unchanged: ~/vibe-install.log (352544 B) +
  ~/vibe-install2.log (57051 B), mode 600, preserved on phone.
- No state change since 06:00Z entry; marker updated per protocol.
- No interactive auth performed.

## Previous marker: 2026-12-29T06:00:00Z (phone watcher — phone at .170, install failed)

### Phone watcher fire (2026-12-29 ~06:00Z): phone FOUND at .170, install FAILED
- .163 stale; /24 sweep found 192.168.1.170:8022 OPEN — new DHCP lease
  (same Termux device, user u0_a400). Known-good lease now .170
  (.169 and .163 stale).
- CHECKS (read-only): pgrep -x pip → no pip process (install ended);
  which vibe → not found; pip show mistral-vibe → not found.
- RESULT: INSTALL FAILED. Log tail: "ERROR: Failed to build
  'cryptography' when installing build dependencies" (maturin
  subprocess) — same failure as 2026-12-25.
- ROLLBACK POINT: ~/vibe-install.log (352544 bytes, Dec 25 19:39) +
  ~/vibe-install2.log (57051 bytes, Dec 25 14:37), mode 600,
  preserved untouched on phone.
- No interactive auth performed.
- NEXT (owner call): TUR PR #3390 merge path or prebuilt wheel;
  owner also building on A15 device with fresh clones.

## Previous marker: 2026-12-29T03:00:00Z (honeypots, auto-erase watcher, adware source, ExecuLens v.1)

### Consolidation 2026-12-28 ~21:24Z -> 2026-12-29 ~03:00Z
- HONEYPOTS: 3 localhost decoys running (~/tools/honeypot.py, PID 8321):
  127.0.0.1:2222 (SSH banner), 2121 (FTP), 8080 (HTTP). Log:
  ~/honeypot.log. Currently DARK (localhost only); LAN exposure pending
  owner approval (needs ufw exceptions 2222/2121/8080 + possible
  Windows port proxy for WSL2 networking).
- WATCHER (final state AUTO-ERASE, PID 8524): ~/tools/norton-watch.sh
  scans Windows every 5 min and AUTO-REMEDIATES known malicious
  artifacts (norton-remediate.ps1): removes Norton/Symantec services,
  AppX, folders, tasks, Run keys; auto-exterminates ProtectSearch
  extension; blocks 5 ad domains in Windows hosts file (norwera.com,
  qd83trk.com, ow5a.net, ojrq.net, findlysearch.com). Log:
  ~/norton-watch.log; qwen2.5:0.5b (Ollama) summarizes remediations.
  Scope: defensive auto-remediation on owner's own boxes; no
  offensive actions.
- ADWARE SOURCE FOUND (browser history): Edge history shows
  malvertising redirect chains to Norton 360 Deluxe affiliate links
  via tracker domains (norwera.com, qd83trk.com, norton.ow5a.net,
  ojrq.net) + findlysearch.com hijacker newtab. Confirms "Norton
  popup" = adware, not installed Norton. ProtectSearch extension
  (Edge ID kfhcolejhlfdgfgicnhnhjglmghbjobm) REMOVED. Garbled Chrome
  extension was just built-in PDF viewer (false positive). Browser
  notification permissions: no sites allowed to push.
- EXECULENS v.1 (owner's first real app): extracted to
  ~/execulens-src/, full source markdown at
  ~/execulens-src/SOURCE.md (2242 lines). React 19 + TS + Firebase +
  Capacitor (Android). AI logic = API calls to hosted Gemini models
  (gemini-3-flash/pro-preview, gemini-2.5-flash-tts); custom logic =
  system prompts + response schemas + thinkingBudget 24000 on rewrite.
  NO modded local "brain file" exists. Offer made to wire local
  Ollama models instead (owner to confirm).
- AI STUDIO APPLETS: 20 .applet+zip packages downloaded to
  ~/ai-studio-applets/ with size+MD5 verification. Contents: React/TS
  consumer apps (ExecuLens Resume AI family, HashBasket Explorer,
  GreenThumb AI, Franken-Assistant Control, NetBridge, GeminiTwin).
  "Red Hat Audit Engine" NOT among survivors (backend record only).

## Previous marker: 2026-12-28T21:24:00Z (desk armor plating applied)

### Desk armor plating (2026-12-28 ~21:24Z, owner granted sudo)
- Owner ran sudoers setup; passwordless sudo for fox VERIFIED.
- Port 4369 identified: epmd (Erlang port mapper, pid 309) — legitimate;
  allowed for now, can restrict to localhost later if unused.
- Ad-domain blocks added to desk /etc/hosts (norwera.com, qd83trk.com,
  ow5a.net, ojrq.net, findlysearch.com) — same 5 as Windows box.
- ufw ENABLED: default deny incoming / allow outgoing / deny routed;
  allowed 22/tcp (SSH), 3000/tcp (desk mirror), 4369/tcp (epmd),
  loopback 127.0.0.1 + ::1. Logging on (low). Enabled on startup.
- Existing good posture noted: ollama + DNS localhost-only; user
  services only dbus/mesh-heartbeat/ollama; ~/.ssh and archive 700.

## Previous marker: 2026-12-28T19:55:00Z (self-healing lock watchdog installed)

### Self-healing watchdog + debloat research (2026-12-28 ~19:55Z)
- RESEARCH (owner order: find who already succeeded, rinse and
  repeat): verified successful tools exist — Chris Titus Tech
  WinUtil, Raphire Win11Debloat, NTDEV Tiny11 Builder (repos
  confirmed live via ls-remote), Sordum Windows Update Blocker
  (WUB) whose "Protect Service Settings" targets service reversion.
- DECISION: implement equivalent self-protection natively
  (auditable script) instead of a closed-source binary.
- DONE: C:\Users\fafot\Scripts\assert-locks.ps1 + scheduled task
  AssertWinLocks (NT AUTHORITY\SYSTEM, every 15 min, highest).
  Re-asserts registry Start=4 + startup=Disabled + stopped for
  wuauserv/UsoSvc/bits/DoSvc/WaaSMedicSvc, policy
  DisableWindowsUpdateAccess=1, and disables update tasks.
  Log: C:\Users\fafot\Scripts\assert-locks.log.
- VALIDATION: first direct run CAUGHT wuauserv+bits registry
  reversion and re-asserted them — proof the reversion actor is
  active AND the watchdog works. 10 protected tasks still resist
  (expected; neutered while services Start=4).
- Recheck: task state + assert-locks.log via ground-sweep loops.

## Previous marker: 2026-12-28T19:44:47Z (ground sweep — no new material)

### Ground sweep fire (2026-12-28 ~19:44Z): no new material
- Scanned logs newer than 19:44:00Z: 3 chunk files in the live
  session (d87cddd0) — all already consolidated: pin/tur-clone-link
  entry (19:42), Norton removal entry (19:44), watcher unreachable
  fire (chat-only, no state change). Nothing new to append.
- Marker updated per protocol (no material found).

## Previous marker: 2026-12-28T19:44:00Z (Norton remnant removed)

### Norton remnant removed (2026-12-28 ~19:44Z, owner order "get rid of
norton again first")
- Found: only leftover was the SymSilent service (Norton Activation
  Helper, C:\Program Files (x86)\SymSilent\SymSilent.exe, start=Auto,
  stopped). No Norton uninstall entry, no Program Files Norton dirs,
  no scheduled tasks.
- DONE: sc delete SymSilent SUCCESS (registry service key gone);
  folder C:\Program Files (x86)\SymSilent removed (contained
  install.dat, SAUpdt.dll, SymSilent.exe). Verified: no Norton/
  Symantec services remain.
- Defender AV cluster untouched (still Running/Auto per standing
  note; owner has not re-confirmed disabling it).

## Previous marker: 2026-12-28T19:42:00Z (owner pin + Termux clone link)

### Owner pin + Termux clone link (2026-12-28 ~19:42Z)
- PAUSED BY OWNER ("put a pin in it for now"): evidence tar copy
  (v2 script ~/tools/phone-evidence-copy2.sh) — killed by app-server
  restart during file 1 (~114MB of 227MB partial at
  ~/fortress-archive-20261212/phone-evidence/); phone then
  unreachable at .169, /24 sweep found nothing. Resume on owner
  word; phone lease may have changed — re-sweep on resume.
- Windows cache purge also stopped by same restart (robocopy not
  running; cache at 7 top-level items). Resume on owner word.
- Both jobs were background-process-managed and did not survive the
  app restart; on resume prefer detached setsid/nohup + log polling.
- CLONE LINK CONFIRMED for Termux build: https://github.com/
  MadMachinist430/tur.git branch add-mistral-vibe (branch HEAD
  fddc1931 = native python-cryptography fix). Build files also
  banked in this repo docs/termux/ (mistral-vibe-tur-package.patch
  + mistral-vibe-build.sh). Upstream source: github.com/
  mistralai/mistral-vibe. TUR PR #3390 path exists.
- Mesh: owner has another Termux device to add. Registry template:
  ubuntu/mesh-nodes.json FORTRESS entry (Termux phone, port 8022,
  role sovereign-node). Needs owner to supply the new device's
  Termux ID + address; handshake via /api/mesh/handshake
  (SOC-signed, read-only). Not yet registered.

## Previous marker: 2026-12-28T03:29:00Z (ground sweep — empty scan)

### Ground sweep fire (2026-12-28 ~03:29Z): empty scan, marker updated
- Scanned all of ~/.vibe/logs/session/unified newer than 03:28:00Z:
  only the live session's meta.json bump (d87cddd0, end_time 00:17,
  no loops/children); zero chunk files newer than marker. Nothing
  unconsolidated. Marker updated per protocol (empty scan still
  counts).

## Previous marker: 2026-12-28T03:28:00Z (phone watcher fire #2 — phone found, install failed)

### Phone watcher fire #2 (2026-12-28 ~03:28Z): phone FOUND at .169, pip install FAILED
- 192.168.1.163 still EHOSTUNREACH; /24 sweep found 192.168.1.169:8022
  OPEN — current phone lease. SSH key auth OK (user u0_a400, Termux
  home /data/data/com.termux/files/home). Fallback design worked.
- CHECKS (read-only): pgrep -x pip → no pip process (install ended);
  which vibe → not found; pip show mistral-vibe → not found.
- RESULT: INSTALL FAILED. Log tail: "ERROR: Failed to build
  'cryptography' when installing build dependencies" (maturin
  subprocess). Same cryptography build failure as 2026-12-25.
- ROLLBACK POINT: ~/vibe-install.log (352544 bytes, Dec 25 19:39) +
  ~/vibe-install2.log (57051 bytes, Dec 25 14:37), both mode 600,
  preserved untouched on phone. No vibe installed = nothing to roll
  back to; logs are the evidence copy.
- No interactive auth performed (install failed anyway).
- NEXT (owner call): TUR PR termux-user-repository#3390 merge path
  (native python-cryptography deps) or prebuilt wheel; phone stays
  read-only until owner rules.
- CORRECTION (appended, fire #1 was wrong): fire #1 claimed "no
  route to 192.168.1.0/24" — incorrect. Desk reaches the subnet via
  default gateway; .163 was simply a stale lease. Current known-good
  phone lease: 192.168.1.169 (matches FORTRESS-LAN-OLD from the
  history rewrite). Watcher loop needs no change — its /24 fallback
  discovered the lease correctly.

## Previous marker: 2026-12-28T00:18:00Z (task lockdown + reversion actor)

### Task lockdown + reversion actor findings (2026-12-28 ~00:18Z)
- See HOSTILE ENVIRONMENT COUNTERMEASURES follow-up above: 7 update
  tasks disabled, 10 protected tasks resist, BITS flip-flop events
  observed, services re-asserted, no new WU installs since lock.

## Previous marker: 2026-12-28T00:13:00Z (countermeasures section added)

### Countermeasures section added (2026-12-28 ~00:13Z)
- New top-level HOSTILE ENVIRONMENT COUNTERMEASURES section: what was
  removed, what was disabled, what Windows will likely restore, and
  where to recheck (full list in the section above).

## Previous marker: 2026-12-28T00:10:00Z (phone watcher fire #1 — unreachable)

### Phone watcher loop 88b884e5 fire #1 (2026-12-28 ~00:10Z): phone UNREACHABLE, noted once, stopped
- SSH 192.168.1.163:8022 (key ~/.ssh/fortress_ed25519, user fox per
  prior sessions): EHOSTUNREACH ("No route to host").
- /24 sweep 192.168.1.0/24 port 8022: nothing open. ROOT CAUSE is
  desk-side, not phone-side: desk eth0 is 172.26.0.197/20 with routes
  only to 172.26.0.0/20 + default via 172.26.0.1 — NO route to
  192.168.1.0/24 exists from this environment (same condition as
  sweep #6 on 2026-12-27). Internet itself works (ping 8.8.8.8 OK).
- Per loop protocol: noted once, no retry storm. The watcher cannot
  do its job until the desk has a route to the phone's LAN (owner:
  reconnect desk to 192.168.1.0/24 LAN or supply phone IP on a
  reachable subnet). Phone install state UNKNOWN at this fire.

## Previous marker: 2026-12-28T00:09:00Z (Windows box cleanup + kernel doctrine)

### OWNER DOCTRINE (new law, owner word 2026-12-27): kernel posture
- Owner ruling, quoted: "this is our machine our build our os we
  established it for a reason ... from now on you are to assume the
  role of kernel that treats its own environment as hostile and build
  and act accordingly."
- Meaning: the box is ours; anything that reinstalls bloat, forces
  updates, or works against the established build is treated as an
  adversary to remove or neutralize. Verify instead of assume; never
  re-enable what the owner disabled; document every change. Applies
  to desk + Windows box from this session onward.

### WINDOWS BOX (CHECKMATE_OS, Windows 11 23H2 build 22631.6199)
### debloat finished properly + forced updates disabled (owner order 2026-12-27)
- WHY (owner order): "finish what i started do the cleanup better than
  i did, dump that new update and disable all forced updates moving
  forward." Owner: majority of the reinstalled stuff not necessary
  for the build setup. Record of the original debloat: fafot's
  PSReadLine history (per-user Remove-AppxPackage + service stops).
- FINDINGS: last night's WU installed ONLY Defender definition
  updates (KB2267602); no OS update completed (the "Windows 11,
  version 25H2" attempts were 12/10-12/13 and never finished; box
  still 23H2). Apps kept returning because of PROVISIONED appx
  packages, which per-user removal never touches.
- DONE (elevated PowerShell via WSL):
  * Provisioned appx REMOVED (8): Clipchamp.Clipchamp,
    Microsoft.GamingApp, Microsoft.Xbox.TCUI, Microsoft.XboxGameOverlay,
    Microsoft.XboxGamingOverlay, Microsoft.XboxIdentityProvider,
    Microsoft.XboxSpeechToTextOverlay, MicrosoftTeams. Verified 0 left.
  * Per-user appx removed; residual: Microsoft.XboxGameCallableUI —
    Windows refuses per-user removal (system app, HRESULT 0x80073CFA);
    needs SystemApps/optional-feature route if owner wants it gone.
  * Forced updates disabled: wuauserv, UsoSvc, bits, DoSvc,
    WaaSMedicSvc all Stopped + startup=Disabled AND registry Start=4
    (DoSvc/WaaSMedicSvc refused SCM change: access denied; registry
    Start=4 used instead). Registry policy set:
    HKLM\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate
    DisableWindowsUpdateAccess=1.
  * Staged update cache C:\Windows\SoftwareDistribution\Download
    purge IN PROGRESS at push time (robocopy /MIR from an empty dir;
    staged content was 26100-family rollup packages). Earlier
    attempts collided — 3 parallel robocopies were found and killed;
    a single instance is now running as a background process.
- INCIDENT: wuauserv + bits reverted to Manual/Running mid-session
  after the first disable — re-asserted via SCM + registry Start=4;
  holding at push time. Future sweeps should re-verify.
- Defender AV cluster left RUNNING (owner has not re-confirmed
  disabling it; their history shows they tried). Flagged, not touched.

## Previous marker: 2026-12-27T23:02:00Z (singular session + loops)

### Singular session 7f3a9c21 + TWO loops created (2026-12-27 ~23:02Z)
- Arrival scan 23:00Z->23:02Z: only session d87cddd0 ("Phone watcher
  and ground sweep", 22:59-23:02Z) — stub: no chunks, no loops, no
  artifacts; apparent aborted attempt at this same task. Nothing
  material to consolidate.
- Owner designated session 7f3a9c21 (vibe --session-id <uuid>) as THE
  single session from now on; old sessions to be archived by owner
  via /sessions.
- LOOP 88b884e5 "phone watcher": cron 0 */3 * * * (every 3h). NOTE:
  owner wrote 6-field '0 */3 * * * *'; cron tool takes 5-field, so
  scheduled as '0 */3 * * *' = every 3 hours at minute 0. SSH
  192.168.1.163:8022 key ~/.ssh/fortress_ed25519, /24 sweep fallback,
  pgrep -x pip only (never -f), READ/COPY only on phone, GROUND.md-
  only commit+push when install ends; no interactive auth on success.
- LOOP 6001424c "ground sweep": cron 0 9,21 * * * (09:00/21:00 local),
  log scan -> consolidate -> LAST_CONSOLIDATED -> GROUND.md-only push
  (git add GROUND.md, never -A). These two are the only loops in this
  session; the f31a5cfd triplicate 'perfect agent persona' loops were
  NOT recreated (they live in that session, invisible here).

## Previous marker: 2026-12-27T23:00:00Z (cross-session sweep)

### Cross-session inventory + corrections (2026-12-27 ~23:00Z)
- 24 CLI sessions on disk. Loops are PER-SESSION (scheduled-loops.json
  beside each session); /clear starts with NO schedules, /branch copies
  them. Other sessions' loops are NOT visible via cron tool or meta.json.
- DISCOVERY: session f31a5cfd ("Starting Ollama server") scheduled the
  SAME daily loop ("the perfect agent persona...") THREE times
  (interval 86400s) — duplicate loops; owner may want duplicates
  cancelled in that session's /loop manager. It also edited
  ~/.workflow-state/CONTEXT.md.
- CORRECTION (appended, never deleted): ~/.workflow-state/CONTEXT.md
  DOES exist (2026-12-12, 7KB) — "Persistent Session Memory" with agent
  roster (Vibe orchestrator + qwen2.5:0.5b + llama3.2:1b), task log,
  backup-context.sh + backups/. Earlier first-sweep note "context.md
  GHOST: does not exist" was wrong about this path; the ghost was
  ~/context.md, not this one. Sweep #6 also audited
  workflow-context-backup systemd unit CLEAN (hourly, 600/700).
- Sweeps #5/#6 (3-bot audit, archive permission hardening dir 700 /
  files 600) were consolidated by those sessions themselves — verified
  present in GROUND; no duplicate consolidation needed.
- Singular-session plan (owner request): bank state here, then run ONE
  session with stable ID: vibe --session-id <uuid>; resume via
  vibe --resume <uuid>; archive old sessions via /sessions 'a'.

## Previous marker: 2026-12-27T06:20:00Z (parallel bot audit + permission fix)

### Sweep #6 (2026-12-27 06:20Z) — three fresh-context audit bots
- Dispatched 3 read-only subagents (dogfooding desk-subagent-tasks):
  health-audit, infra-audit, fortress-probe. All reported, no writes.
- HEALTH: test:all PASS (crypto/ledger/ai); ollama 0.40.21 with 3
  models (dolphin-phi, qwen2.5:0.5b, llama3.2:1b); all systemd
  units active. Desk mirror :3000 DOWN — expected, owner-run
  (owner has not started it; agent never starts it without word).
- SECURITY FIX (infra-audit HIGH finding): fortress archive was
  world-readable — dir 755, tier*.tar.gz 644 (keys/ledgers),
  mirror.log 644 (leaked SOC ID + ports), mirror.sh odd 711.
  FIXED 2026-12-27: dir 700, tarballs/manifests/log 600,
  mirror.sh 700. Owner access unchanged. mirror.env was already 600.
- workflow-context-backup unit AUDITED CLEAN: hourly, Persistent,
  backups 600 in 700 dir, keeps newest 10. No risk.
- FORTRESS UNREACHABLE (EHOSTUNREACH, not refused): phone off-LAN
  or asleep after subnet migration. Local registry (gitignored)
  status updated live->unreachable with dated note. Old .152
  address likely stale — next owner touchpoint: verify phone IP.
- Mirror-down + fortress-down explain the degraded heartbeat
  (REFUSED probes) — infrastructure itself healthy.

## Previous marker: 2026-12-27T06:10:00Z (loop consistency + persistence reconciliation)

### Sweep #5 (2026-12-27 06:10Z) — corrections and loop audit
- CORRECTION (appended, never deleted): the snapshot line "heartbeat
  DIES WITH THIS SESSION unless persisted" and open item "Heartbeat
  persistence — owner call" are SUPERSEDED. Boot persistence was
  wired 2026-12-17 03:30Z: systemd user units ollama.service +
  mesh-heartbeat.service, enabled, linger=yes for fox. RE-VERIFIED
  LIVE 2026-12-27: both active+enabled; ollama process started at
  Dec26 boot, heartbeat at Dec25 boot — proof units survive reboots
  with no agent session present. "Still open" entry for heartbeat
  persistence is CLOSED by this correction.
- NEW DISCOVERY: another session created workflow-context-backup
  .service + .timer (default.target.wants) — independent backup
  infrastructure. Recorded; contents not audited this sweep.
- LOOP CONSISTENCY AUDIT (owner order): cancelled self-referential
  daily loop 1e825e54 (was just the audit prompt itself); added
  REDUNDANT ground-sweep loop 8400f8ad (03:30/15:30 local) alongside
  existing 1d047d9c (09:00/21:00) — two independent schedules so a
  missed fire never drops a consolidation day. Sweeps #1-4 + this
  one all completed; no ground was dropped between sessions.
- Nine days of parallel-session work (Dec 17-25) consolidated by
  those sessions themselves and present on origin: environment
  migrated to new subnet, TUR PR #3390, REA /bin/ls verified
  (18632 fns), phone reboot killed its pip build, phone link
  restored. Local repo fast-forwarded, in sync with origin at
  ef5c6bf. Current date verified: 2026-12-27.

## Previous marker: 2026-12-25T21:30:00Z (TUR PR #3390 + phone pip failure)

### TUR PR #3390 OPEN + phone pip failed on cryptography (2026-12-25)
- PR: termux-user-repository/tur#3390 "add(mistral-vibe): new package,
  v3.2.4" — OPEN. Branch MadMachinist430/tur:add-mistral-vibe.
- CI + phone pip BOTH failed: "Failed to build 'cryptography' when
  installing build dependencies" — pip builds cryptography from PyPI
  in isolated env. FIX PUSHED (fddc1931): native python-cryptography
  51.0.1 + python-brotli 1.2.1 as TERMUX_PKG_DEPENDS, exact pin
  relaxed at build time, PIP_NO_BUILD_ISOLATION=1.
- Phone has tur.sources configured; mistral-vibe NOT in TUR yet
  (PR unmerged). Path: PR merge -> pkg install mistral-vibe on phone.
- Phone pip retry (vibe-install2.log) FAILED, vibe not installed.
  Watcher loop f8d958d7 active every 30m at 192.168.1.163.

## Previous marker: 2026-12-25T21:00:00Z (phone link restored, build dead)

### Phone link RESTORED + vibe build DEAD (2026-12-25 ~21:00Z)
- Phone was reachable all along at new DHCP lease 192.168.1.163:8022
  (old .152 dead). Same SSH key authenticated = same device. Desk's
  lack of a 192.168.1.0/24 interface did NOT block routing.
- ROOT CAUSE of "build running forever": phone REBOOTED ~10 days ago
  (uptime 10d). pip/cargo processes all gone; pgrep self-match footgun
  had produced false BUILD-RUNNING positives. mistral-vibe NOT
  installed; ~/vibe-install.log preserved untouched (rollback point).
- NEXT STEP (owner ruling needed): retry pip install mistral-vibe on
  phone, or install prebuilt wheel if one appears for Termux.
- Watcher loop be855b22 needs retarget from .152 to .163 (owner or next
  session; prompt still has old IP).

## Previous marker: 2026-12-25T20:30:00Z (environment migrated)

### DESK ENVIRONMENT MIGRATED (2026-12-25, diagnosed)
- Desk no longer on 192.168.1.0/24. New interfaces: eth0
  172.26.0.197/20, lo alias 10.255.255.254. Clock jumped Dec 17 -> Dec 25
  across the move. Old fortress phone IP 192.168.1.152 UNREACHABLE from
  new environment (no route); sweep of 172.26.0.0/24 port 8022 found no
  phone. Phone build state UNKNOWN since ~02:00Z Dec 17 (last seen
  RUNNING under wakelock). Watcher loop be855b22 still fires every 2h
  against the dead IP — retarget when owner supplies phone's new IP/LAN.
- New repo: MadMachinist430/ztpk-ghidra-mobile (papertrail PoC
  VERIFIED on desk, commit d77d3b7). Kimi "v2" website zip + C: "parts
  for vibe" (React app + Ghidra 11.0 DEV ARM64 tarball 402MB) recovered
  to ~/drive-pull and /mnt/c — NOT integrated, owner call pending.
- Scanner archived: ~/tools/net-scan-default-creds.py (Le Chat
  provenance, owner ruling, stand-alone only).

## Previous marker: 2026-12-17T10:00:00Z (phone off-LAN ~8.5h)

### Phone off-LAN (ongoing, updated 2026-12-17 ~10:00Z)
- Watcher: relaxed to every 2h (loop be855b22; 30m loop 9a501332
  cancelled). Phone dropped off LAN ~02:00Z: no ping, no ARP at .152,
  old lease .173 also dead — device left the network entirely (likely
  Wi-Fi sleep/suspend; wakelock was on). 8 consecutive unreachable
  cycles. Last verified build state: pip mistral-vibe RUNNING.
- On reconnect: watcher tightens itself back to 30m (prompt instructs
  cron update). tur PR still blocked on owner fork; patch ready at
  ~/mistral-vibe-tur-package.patch.

## Previous marker: 2026-12-17T01:15:00Z (REA first real target)

### REA: /bin/ls VERIFIED (2026-12-17 ~01:15Z)
- First real-target analysis beyond /bin/true. Exit 0, evidence SEEN:
  18,632 functions, 302 imports, language x86:LE:64:default, cached at
  ~/tools/re-output/f84e76ea4da1e0c4.json. Runtime: well beyond 900s —
  required GHIDRA_HARNESS_TIMEOUT=2400 managed background run.
- HARNESS BUG #1 FIXED same day (found by use): timeout left child JVM
  orphaned; now GHIDRA_HARNESS_TIMEOUT (default 900) + process-group
  kill via start_new_session. Verified: orphan reaped, RAM recovered
  2.7GB avail; one more lesson: pgrep/pkill -f match their own wrapper
  cmdline (self-kill footgun; verify kills via ps aux | grep -v grep).
- Lessons banked in docs/REA-BLUEPRINT.md (commit 0cbb9a8).

### Phone build watcher note (2026-12-17 ~01:15Z)
- Phone SSH UNREACHABLE two consecutive checks (connect timeout). Last
  verified state stands: pip mistral-vibe build RUNNING (wakelock on).
  Watcher loop (9a501332) continues per protocol: note once, no retry
  storm. If still unreachable next sessions: check DHCP lease / sshd
  (read-only) before assuming phone fault.

## Previous marker: 2026-12-17T04:00:00Z (mistral-vibe termux package)

### Termux packaging of mistral-vibe (2026-12-17 ~04:00Z, owner order: "complete and publish")
- Owner ruled path: package for Termux via termux-user-repository (tur).
- Facts on record: mistral-vibe 3.2.4 (Apache-2.0, github mistralai/
  mistral-vibe) is a MATURIN/pyo3 hybrid — wheel contains a compiled
  Rust harness extension; sdist builds fine but takes >45min on the
  phone. No existing tur/termux-packages package or PR (searched).
  Termux rust 1.100.1 > upstream pin 1.97.1 (rustup-only file, OK).
- DELIVERED: build.sh modeled on packages/python-rpds-py (maturin
  pattern), committed on branch add-mistral-vibe of a desk clone of tur
  (/tmp/tur, commit d4da6682) and banked in this repo as
  docs/termux/mistral-vibe-tur-package.patch + build.sh copy
  (commit 128276d pushed).
- UNVERIFIED / BLOCKED: PR not opened — GitHub connector cannot fork or
  create repos (403), no token on desk, owner chose "give me the patch".
  Build.sh UNVERIFIED by termux CI. On-device evidence: phone pip build
  of the full pinned dep tree + wheel compiles under Termux aarch64
  python 3.13 (still running at 04:00Z, >45 min — Rust compile).
- To finish when owner forks tur: git apply patch in a fork clone,
  push branch add-mistral-vibe, PR to termux-user-repository/tur master.

## Previous marker: 2026-12-17T03:37:00Z (empty scan)

### Arrival scan (03:37Z, 2026-12-17)
- Scan 03:30Z->03:37Z: session ed8fce0e (bumped 03:31Z, end-of-boot-
  persistence session) — all tail work already banked in the 03:30Z
  entry. Session e9d4c882 = empty stub of the live session. Nothing
  unconsolidated.

### Boot persistence WIRED (2026-12-17 03:30Z, owner word: "yes")
- systemd USER units created + enabled + verified: ollama.service
  (0.40.21 answering on 11434) and mesh-heartbeat.service (active,
  beats logging). Linger=yes for fox, so both start at WSL boot with
  NO session and NO agent online. Restart=on-failure on both.
- Session-scoped managed ollama + heartbeat processes retired —
  systemd owns them now. Desk server remains OWNER-run (see sweep
  #4): heartbeat logs REFUSED for :3000 until owner starts it —
  correct fail-soft, not a fault.
- DESK IS NOW SELF-BREATHING: server = owner, ollama + pulse =
  systemd, knowledge = files, receipts = repo. Agent presence no
  longer required for any of it.
- Ops cheat-sheet: systemctl --user status ollama mesh-heartbeat ·
  journalctl --user -u ollama · units live in
  ~/.config/systemd/user/.

## Previous marker: 2026-12-17T00:05:00Z (scheduled sweep #4)

### Sweep #4 (00:05Z, 2026-12-17)
- Log scan 17:05Z->00:05Z: only the live session + one stray auth probe
  (`vibe -p "reply with exactly: alive"`, the OIDC health check that
  proved desk model-path works). Nothing unconsolidated.
- DECISION (owner word: "i own it"): desk server ownership handed to
  OWNER. Managed mirror instance stopped; ports 3000+9000 verified
  free. Owner runs `npm start` himself. Standing rule: agent verifies
  server liveness on request but NEVER starts/restarts the desk
  server without owner's word. Ollama + mesh heartbeat remain agent-
  managed background processes.
- Phone pip: mistral-vibe wheel was still building at last check
  (~23:55Z). Unverified — check next session.
- Ghidra e2e verified, REA live, peer-manager fail-soft, history
  rewritten + bundle DESTROYED: all banked earlier today, see above.

## Previous marker: 2026-12-16T17:05:00Z (scheduled sweep #3)

### Sweep #3 (17:05Z)
- MATCHER BUGS FIXED (open item closed): root cause of "Moby Dick ->
  AI" was the 2-char keyword 'ai' substring-matching inside 'explain'
  (expl-ai-n), plus bidirectional substring keyword tests and
  insertion-order tie-breaks. knowledge.js now: whole-word/phrase
  matching only, deterministic tie-break by longest matched keyword,
  query filter >=2 chars (so 'what is ai' works). learning-engine
  teach_request now requires explicit 'teach me'/'explain to me' —
  bare 'explain X' flows to the answer pipeline (provider seam)
  instead of canned TEACHING hijack. Verified: 8/8 knowledge cases,
  3 teaching grammar cases, test:all GREEN, mirror restarted on new
  code (HTTP 200).
- SECURITY SCRUB (owner order, angry and right): LAN IPs were in 8
  tracked files incl. skills mirror + ztpk-brain.json — scrubbed to
  placeholders (FORTRESS-LAN/LAN-NODE-B/LAN-GATEWAY), pushed. No MACs
  found. HISTORY STILL CONTAMINATED — filter-repo + force-push offered,
  owner ruling pending. New convention: real addresses NEVER in repo;
  they live in gitignored ubuntu/mesh-nodes.local.json (heartbeat
  prefers it; canonical registry keeps placeholders). .gitignore
  rewritten from base64-era one-liner to plain text + local/watchword
  entries. node_modules (4114 files) still tracked — junk cleanup
  parked pending owner.
- FORTRESS BACK ONLINE at new DHCP lease (.152; .173 dead). sshd 8022
  + ZTPK server 3000 both live, verified; heartbeat probe HIT 94ms.
  Heartbeat loop restarted as managed process (post-reap park ended).
- PHONE VIBE DIAGNOSIS (read-only SSH): NO Vibe CLI on phone at all —
  no ~/.vibe, no binary, no uv/pip package, no Vibe app in this
  Android profile (work-profile invisible from Termux). The "vibe cli
  issues" were a missing install, not auth rot. Owner running
  pip install himself; desk monitoring. Desk-side Vibe auth verified
  healthy (OIDC fresh, model path proven end-to-end; boot-time
  AccountGatewayUnavailable is a cosmetic status-fetch race).
- REA HARNESS BUILT (owner order "use it like REA"): audited morluto/rea
  (cloned read-only ~/tools/reference/rea), pattern ported desk-native:
  ~/tools/ghidra-harness (Ghidra headless wrapper, JSON dumps, hash cache,
  fail-soft) + dump_all.py postScript + skill desk-reverse (SEEN/INFERRED/
  UNKNOWN evidence law, fortress read-only for binaries). Plumbing
  verified with shim; real-Ghidra end-to-end PENDING engine install
  (JDK 21 + Ghidra public release — needs owner go, ~1-1.5GB heap on 3GB
  box). Blueprint: docs/REA-BLUEPRINT.md. Owner's private ztpk-ghidra
  repo still uncloned (auth); harness independent of it.
- SUPERPOWERS PORTED (owner order): audited obra/superpowers (cloned
  read-only at ~/tools/reference/superpowers), blueprint in
  docs/SUPERPOWERS-BLUEPRINT.md, four desk skills live at user scope
  ~/.vibe/skills/ (desk-verification, desk-systematic-debugging,
  desk-subagent-tasks, desk-ground-arrival), mirrored in
  docs/skills-desk/. Commit 300553d pushed. Active this session only
  after /reload or next session start.
- OWNER AUTHORED DOCTRINE: owner pushed 82163b7 himself —
  ubuntu/BOUNDARY.md, "the boundary is the review — judgment was
  moved into the pipeline, not applied after generation." One-file
  manifesto covering capture spec, constrained edge models, the
  bridge, the ledger, and the operational guardrails (validate-then-
  swap SIGHUP, livewire kill-switch/SIGUSR2, per-boot watchword,
  fortress archive as timeline). Own words, own push. No agent action
  needed — it is doctrine, appended to ground permanently.
- Rebase+push CONFIRMED: local commits rebased cleanly onto
  82163b7; origin/main now at 946c5cc (async test:ai fix + sweep #2
  GROUND update + BOUNDARY.md, all stacked). Working tree clean.
- Runtime verified alive at sweep time: mirror HTTP 200 :3000,
  ollama process alive. Heartbeat loop still not restarted (owner
  request / next session).
- Log scan 04:30Z→17:05Z: one stray session (37cdcb3b, "cd /dev"
  probe only, no work performed). Nothing else to consolidate.

## Previous marker: 2026-12-16T04:30:00Z (scheduled sweep #2)

### Sweep #2 (04:30Z)
- Runtime reaped by app-server restart (mirror + ollama + heartbeat
  loop all orphaned) — restacked as managed processes: mirror
  process-218cded3fa66-f5c9b5d726c1ef48fba75267, ollama
  process-218cded3fa66-2983403d90d074f23049f220. HTTP 200 verified.
- OWNER RAN test:all — test:ai failed: one-liner predates the async
  engine seam. FIXED in package.json (await + exit code). Suite green:
  Crypto PASS, Ledger PASS, AI PASS. Lesson on record: package.json
  test scripts must survive async generateResponse.
- Heartbeat loop NOT yet restarted post-reap (runs 300s beats;
  restart on owner request or next session).

### Sweep #1 findings (03:55Z — only the live session moved since 03:10Z)
- PROVIDER SEAM BUILT, NOT FULLY VERIFIED: src/core/provider.js
  (Ollama local-first, fail-soft, env-configured) wired into
  ai-engine generateResponse at step 2.5 (after patterns, BEFORE
  lexicon/knowledge — those over-accept and drown the engine).
  Standalone engine ANSWERS (ENGINE-ALIVE via wrapper); seam
  end-to-end STILL INTERCEPTED in tests — open debug, first in line
  next session.
- ~/tools/local-task — light-use delegation wrapper, VERIFIED:
  per-task ollama serve up/down, model chain fallback, EXIT:0.
  KNOWN BUG: its cleanup pkill is indiscriminate (kills ANY serve,
  including ones started by others).
- Engine facts: dolphin-phi load takes MINUTES on this HDD → provider
  timeout raised 20s→120s; bash tool reaps nohup children — ollama
  serve must run as managed process (now running:
  process-218cded3fa66-2917cacef977be3ee363036f).
- Interception bugs on the books (seam blockers): knowledge.getAnswer
  never misses (Moby Dick -> MATHEMATICS); teaching detector
  over-matches "Explain how..." inputs.
- Owner Q&A on record: no hidden commercial restraints behind
  failures — visible meters only (session tokens, 402 walls); HDD
  physics + matcher bugs are the real blockers.


### First-sweep findings (2026-12-16, ground-sweeper subagent)
- ztpk-brain.js (361 lines) is BENCH-ONLY — the brain file the owner
  keeps naming is not in any repo. HIGHEST-PRIORITY salvage candidate.
- ~/soc-v4/ (rebuilt SOC V4 server + client + binding test) is outside
  every repo. Unversioned.
- ~/.local/bin/voice2text + whisper.cpp build: whisper source in /tmp
  (volatile); binary + model unversioned.
- ~/return-fire-for-kimi.txt unversioned; Kimi rebuttal never confirmed.
- context.md GHOST: owner believes a context.md exists on the box; it
  does not. His memory outlives the filesystem — treat owner-stated
  state as a lead, verify against disk.
- Bench ztpk-brain.json / chat-server.js / ztpk-brain.vibe.json differ
  from restore copies — canonicality unresolved (owner ruling).
- Untracked junk in canonical repo (heredoc/ANSI debris: '033[0m033[1',
  'PYEOF', 'for', 'if', 'import', 'license ') — cleanup candidate,
  read-first rule applies.
- demo-runner subagent (mesh roll-call + ledger forgery test) was
  CANCELLED mid-run on 12-11 — never delivered.
- Two prior sessions built network servers and were shut down hard by
  owner (security-first doctrine). Now codified; do not relitigate.
- Platform instability (WSL, auth, clipboard) cost whole days; the
  clipboard workaround = giant pastes as transport.

## GROUND SNAPSHOT (cumulative state of the build)

### Infrastructure live right now
- Desk mirror (ZTPK agent): restore/ztpk-framework, port 3000, SOC
  SOC-MXLGWWBB-01, process-218cded3fa66-d44e5b12af3360838e92c256.
- Nyx Gen-2 mesh: /api/mesh/handshake (SOC-signed, read-only),
  registry ubuntu/mesh-nodes.json, heartbeat
  ubuntu/mesh-heartbeat.mjs (loop process-218cded3fa66-435953445d6fcd3b717955a4,
  every 300s — DIES WITH THIS SESSION unless persisted).
- Brain→agent nerve: ubuntu/brain-facts.json + syncFacts in
  brain-bridge.js; 12 facts live in learning store. SIGHUP re-syncs.
- Continuity protocol: AGENTS.md + JOURNAL.md + this file.

### Doctrine (canonical docs)
- docs/TWO-AGENT-ARCHITECTURE.md — severed-nerve fault class;
  diagnose channel first, components second, engine last.
- ubuntu/DISCOVERY-RECEIPTS.txt — dated receipts incl. harness-moat
  discovery + independent corroboration (firefight review, code
  withheld from public repo per owner).
- dev-bench/README.md — Gen-1 bench salvage; vibe-link.js bridge is
  the desk-fortress transport when fortress listener is ruled in.

### Decisions (owner-ruled)
- Standing rule: auto-commit+push verified desk work; destructive ops
  flagged only.
- Fortress = READ/COPY/BACKUP ONLY. Listener requires ruling.
- Ledger chain FORKED at entry 58 — rebuild ruling STILL PENDING.
  Mesh/heartbeat events go to mesh-heartbeat.log, NOT the ledger.
- Firefight transcript memos public, code private (~/tools/).
- Repo state: dev bench (~/dev/ztpk-framework) divergent state files
  NOT merged — owner ruling pending.

### Still open (dated)
- Fortress listener (the second neuron) — owner ruling required.
- Ledger federation + fork rebuild — owner ruling required.
- src/core/provider.js — WIRED AND VERIFIED 2026-12-16 04:00Z: engine answers
  through the one door (SOURCE: engine, memory woven, scrub+ledger
  apply). Mirror restarted with ZTPK_PROVIDER=ollama. Remaining: keep
  serve alive (managed process); knowledge/teaching matcher bugs
  (over-accept) still on the books.
- OLD-SEAM-NOTE (resolved):
  knowledge, reasoning ceiling still deterministic core.
- subjectKey() from recall-fix.js → candidate improvement to
  searchLearned() — deliberate future edit.
- Heartbeat persistence beyond session (systemd unit / cron) — owner
  call.
- Vibe CLI intermittent auth failures — unresolved.
- Owner password shared in chat earlier — rotation suggested, not done.
- Gen-3 tool: CIDR sweep + fingerprint + mesh discovery → ledger.

### HISTORY REWRITE (2026-12-16, owner-ordered "fix the git")
- git-filter-repo replace-text across ALL history: .173->FORTRESS-LAN,
  .169->FORTRESS-LAN-OLD (lived in gossip-tcp-2.js AND the committed
  ledger chain), .170/.163/.158->LAN-NODE-B/C/D, .1->LAN-GATEWAY.
- VERIFIED: working tree, full local history, AND a fresh GitHub clone
  all grep clean for our LAN IPs. main force-pushed (261f361->7a46fb6);
  backup-before-sync branch + tags pushed. All 48 commits preserved.
- PRE-REWRITE BACKUP: ~/fortress-archive-20261212/
  ztpk-framework-PRE-REWRITE.bundle (contains the old history WITH the
  IPs — kept as evidence copy, owner's call to keep or DESTROY).
- LEDGER NOTE: the repo COPY of ztpk-ledger.chain had its IP bytes
  rewritten, so its internal hash chain no longer verifies. Expected;
  canonical evidence remains the owner's fortress tars. Fork/rebuild
  ruling still pending.
- ACTION FOR ALL OTHER CLONES (phone, bench, any laptop): re-clone or
  fetch+reset --hard onto new origin/main — old clones hold the leak.

### DESTRUCTION RECORD (2026-12-16, owner word: DESTROY)
- ztpk-framework-PRE-REWRITE.bundle shredded (-u) and swept: no
  *PRE-REWRITE* artifacts remain on the desk. The last copy of the
  pre-rewrite history (with LAN IPs) is GONE from this box. /tmp
  replacement maps removed with it. Remaining leak holders: any stale
  clones outside the desk (phone ~/ztpk-framework, bench ~/dev) until
  re-cloned.

### REA HARNESS: FULL E2E VERIFIED (2026-12-16 late)
- Ghidra headless ENGINE VERIFIED END-TO-END on the desk. Three root
  causes found and fixed in sequence: (1) Ghidra 12.2 requires JDK 25
  (application.java.min=25) — JDK 21 caused the interactive-jdk prompt
  hangs masquerading as timeouts; Temurin 25.0.5.1 installed at
  ~/jdk-25.0.5.1+2, seeded in ~/.ghidra/.ghidra_12.2_PUBLIC/java_home.save.
  (2) Ghidra 12.2 dropped Jython — dump script ported from Python to
  Java GhidraScript (DumpAll.java). (3) three Java compile errors fixed
  (symbol import, getLanguageID, String/Iterator for-each).
- RESULT on /bin/true: import+analysis OK, 82/82 functions decompiled
  to C, 38 imports, JSON dump valid, cached by hash, decompile
  command serves real SEEN-tagged C from cache. The desk REA is LIVE.
- PeerManager fail-soft fix: EADDRINUSE on the optional p2p port no
  longer kills the server (owner hit this with manual npm start;
  desk mirror + phone old instance both own 3000/9000 — one-server-
  one-owner rule explained; port override ZTPK_P2P_PORT).
