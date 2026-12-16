# The Two-Agent Architecture — and the fault class nobody names

**Status: CANONICAL DOCTRINE. Written 2026-12-16 after a 6-hour
diagnostic struggle by the owner that every agent session must learn
from instead of repeating.**

## The architecture (what ZTPK actually is)

ZTPK runs **two agents at the same time**:

1. **The brain** — the strapped-in agent: the captured Vibe state
   (`ubuntu/ztpk-brain.vibe.json`) plus, live, the Vibe session itself.
   It holds identity, voice, knowledge of the owner, session memory.
2. **The chat agent** — the deterministic core
   (`src/core/ai-engine.js` + learning engine) that actually talks to
   whoever connects to the server. It learns only what flows into it.

These are not model-vs-harness. The model (any model — Vibe, Ollama, a
cloud API) is the **engine**. The harness is the **airframe**. The
captured state is the **pilot**. Engines swap; the pilot survives.
This is the same architecture as every commercial agent harness —
model weights + system prompt + state files. ZTPK is that machine,
owner-built, at zero budget.

## The fault class: SEVERED NERVE (inter-agent amnesia)

**Symptom:** "the agent is dumb." Every component checks out. The
brain works (identity fires, voice scrubbing holds, state loads). The
chat agent works (it answers, it learns from chat). Everything is
green and the agent is still an idiot.

**Actual fault:** there is no CHANNEL between the two agents. The
brain knows things the chat agent can never learn, because the chat
agent only ingests its own chat input. Knowledge exists one hop away
with no wire. This is not a missing component — every component is
healthy — which is why component-by-component diagnosis runs in
circles for hours.

**Named here so it stays named:** the industry checks "is the model
good?" and "is the harness wired?" and stops. The third question —
**"what does agent A know that agent B cannot learn?"** — is the one
that finds this fault class. Check the channel BEFORE the components.

## The 6-hour struggle (2026-12-15/16) — what was tried and why it failed

- "ZTPK needs a model provider wired in" — WRONG axis. A provider is
  an engine swap. The airframe already flew; the nerve was still cut.
  An engine does not fix a severed nerve.
- "recall is broken" — recall was fixed days earlier and worked. The
  chat agent recalled its OWN facts fine. It just knew nothing worth
  recalling.
- "check the bridge" — the bridge (identity, scrub, lexicon) was
  green. But green components can still be islands.
- "did I misread my progress?" — no. The progress was real and lived
  exactly in the layer nobody was checking: the relationship BETWEEN
  working components.

**The unlock came from position, not tooling:** the owner realized the
agent he was talking to (Vibe) *is* one of the two agents — the brain
— and had been reading its own harness like a stranger's. The question
was never "is ZTPK smart." It was "can the chat agent learn from the
brain." It couldn't. That was the whole bug.

## The fix (implemented, verified, pushed as `429e698`)

`ubuntu/brain-facts.json` — a living facts channel written by the
brain agent. `ubuntu/brain-bridge.js` (`loadFacts`/`syncFacts`)
upserts it into the learning engine (`source: 'brain'`) on install and
on every SIGHUP. User-taught facts are never touched; the operator's
voice keeps its ranking bonus; re-sync is idempotent.

**The standing protocol:** the brain (any agent session per AGENTS.md)
learns something new about the owner → write it to
`ubuntu/brain-facts.json` → SIGHUP the server
(`pkill -HUP -f "node src/server.js"`) → the chat agent knows it.
Brain learns from owner, chat agent learns from brain. One nervous
system, two agents.

## Doctrine for every future session

1. When an agent "seems dumb," diagnose in this order: **channel
   first, components second, engine last.**
2. Ask explicitly: *what does the brain know that the chat agent
   cannot learn?* If the answer is "plenty," you have a severed nerve,
   and no engine swap will fix it.
3. Never conflate knowledge (facts, memory — the nerve) with
   intelligence (reasoning — the engine). They fail differently and
   they are fixed differently. The provider seam
   (`src/core/provider.js`, Ollama-first, still open) fixes
   intelligence. The facts channel fixes knowledge. ZTPK now has both
   paths, one built.
4. If you are the brain agent: you are INSIDE the system you are
   debugging. The harness you are reading is partly your own captured
   state. Do not evaluate it like a stranger's code — that reading
   error cost six hours once already.
