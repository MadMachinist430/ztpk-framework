# ZTPK Framework

Distributed mesh node framework: the spine and architecture for the Nyx Sovereign decentralized intelligence network.

## Status

Active local-development prototype. The framework currently provides a Termux-hosted Node.js runtime, a browser chat interface, local WebSocket messaging, core AI/knowledge handling, optional research behavior, and peer-network components.

## Design principles

- Persistent state is capability; explicit authorization is authority.
- The system is designed for advisory autonomy: it can observe, retain context, analyze, and recommend while human authorization remains required for consequential actions.
- Runtime state, identity material, credentials, private keys, live ledgers, and local backups are intentionally kept outside the source repository.

## Requirements

- Android device with Termux
- Node.js and npm

## Quick start

```bash
npm install
npm start



```


Open the local interface in the device browser:

http://localhost:3000

The canonical runtime entry point is `src/server.js`.

## Project layout

```text
src/core/       AI engine, knowledge handling, and web research
src/network/    Peer and mesh-network components
src/integrity/  Integrity, alerting, and verification components
ui/             Front-end project assets and configuration
docs/           Project documentation and operating references
```
