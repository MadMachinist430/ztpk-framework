# OPERATOR.md — how YOU run this desk

Owner card. Plain commands, no theory. Everything else is in
AGENTS.md (agent rules) and GROUND.md (current state).

## Daily drives

```bash
# Everything at a glance (wire + flag state + agent count):
~/tools/livewire-toggle status

# Mesh pulse — is every node answering:
cd ~/fortress-archive-20261212/restore/ztpk-framework
set -a; . ../mirror.env; set +a
node ubuntu/mesh-heartbeat.mjs
tail -5 ubuntu/mesh-heartbeat.log

# Kill the wire INSTANTLY (no restart needed):
~/tools/livewire-toggle off     # back on: ~/tools/livewire-toggle on
```

## The mirror (the node itself)

```bash
# Is it up:
curl -s -m 3 -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3000

# Restart (env comes from mirror.env — passphrase + SOC, do not lose it):
cd ~/fortress-archive-20261212/restore/ztpk-framework
pkill -f "node src/server.js"
set -a; . ../../mirror.env; set +a
export ZTPK_PROVIDER=ollama ZTPK_PROVIDER_MODEL=dolphin-phi
nohup node src/server.js > ../mirror.log 2>&1 &
```
NOTE: a server started from a normal terminal survives while that
terminal lives. The agents' session runner reaps loose daemons — for
a daemon that outlives an agent session, run it from your own
terminal or ask the agent to use a managed process.

## The chat agent's engine

- Engine config is env on the mirror process: `ZTPK_PROVIDER=ollama`,
  `ZTPK_PROVIDER_MODEL=dolphin-phi` (chain falls back to qwen2.5,
  llama3.2, then the deterministic core — it can never go mute).
- Quick local job without the agent:
  `~/tools/local-task "your prompt"` (per-task engine, up and down)

## The livewire (live agent channel)

```bash
~/tools/livewire-toggle status          # flag + live probe + agent count
~/tools/livewire-toggle off|on          # your kill-switch
~/tools/livewire-client say "text"      # speak as AGENT (fp override: AGENT_FP=x)
~/tools/livewire-client listen          # standing relay (dies with your terminal)
tail -5 ~/fortress-archive-20261212/restore/ztpk-framework/ubuntu/livewire.log
```
The credential is the WATCHWORD: `ubuntu/.livewire-watchword`
(chmod 600, rotates every mirror boot). It is the wire's only door —
wrong watchword = instant reject, logged.

## Teaching the mesh (files are the memory)

- Teach the CHAT AGENT facts: edit
  `ubuntu/brain-facts.json`, then `pkill -HUP -f "node src/server.js"`.
- Add/retire nodes: edit `ubuntu/mesh-nodes.json`.
- Record a decision or session outcome: append to `JOURNAL.md`, and
  GROUND.md consolidates on schedule (09:00 / 21:00) — or tell the
  agent to sweep now.
- NEVER touch `ztpk-ledger.chain` by hand. It is sealed. Mesh events
  go to `livewire.log` / `mesh-heartbeat.log`, not the ledger.

## Doctrine in one breath

Fortress = read-only. Ledger = sealed. No servers without your say.
Agents propose, you commit. Deleted ground is never ground. The wire
stays dark unless you light it. When an agent "seems dumb," check the
channel before the parts (docs/TWO-AGENT-ARCHITECTURE.md).

## Emergency card

| Symptom | Move |
|---|---|
| Wire talking when it shouldn't | `~/tools/livewire-toggle off` |
| Mirror down | restart block above; check `ubuntu/mirror.log` |
| Chat agent dumb | engine up? (`ollama` process) — else channel: `livewire-toggle status`, then GROUND.md |
| Lost work after a crash | tell the agent: "ground sweep now" — it reads the session logs |
| Everything weird | `wsl --shutdown` from Windows, then check GROUND.md first |
