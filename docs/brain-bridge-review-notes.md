**Architecture**
- `install(ai)` hooks the captured state (`ztpk-brain.vibe.json`, distilled 2026-12-12) into the ZTPK AIEngine without touching canonical source, except the one-line require in `src/server.js`.
- Wraps `ai._wrapAndRecord` so every emitted response passes through the voice scrubber before it's hashed into the ledger, so the ledger records what was actually said.
- Registers a `captured-identity` pattern so ZTPK answers "who are you" from the captured state file, data-driven, not an invented persona.


**Scrubber**
- Ports the boilerplate patterns from `ztpk-brain.js`: strips assistant-theater ("As an AI...", "Of course!", "I'd be happy to", disclaimers, apologies) in two passes, but never substance, warnings, or safety content.
- Honors the captured `voice.never` list, e.g. stripping openers like "Great!" if flattery is on it.
- Normalizes whitespace and punctuation spacing.


**Nice touches**
- Standalone smoke test via `node brain-bridge.js`: exercises identity, lexicon, and the scrubber end-to-end.
- Best-effort `state.v2.scrubbed` counter so you can see how often it intervenes.
- Provenance is documented in the header, pointing to the desk rules in `ubuntu/README.md`.


A couple of things I'd flag if you want a review pass:
1. The regexes look like they may have lost some escaping in rendering, but worth a quick check of the raw file: patterns like `/^as an ai[,.]?\s*/i` should be right; if the raw file literally has `[,.]` where `[,.]` was intended that's fine, but `/^(please note|note that)[,:]?\s*/i` etc. should be verified.
2. `scrub` runs twice but the `never`-list check only strips a praise opener once per pass; probably fine in practice.
3. The identity pattern regex `^(who are you|what are you|introduce yourself|brain status|your state)\b/i` means "who are you anyway" matches but "so who are you" won't.


Want me to dig deeper into anything, the raw regexes, the smoke test, or how it wires into `src/server.js`?All four caveats received — and #4 sent me to the receipts. Here's what I found, in order:

