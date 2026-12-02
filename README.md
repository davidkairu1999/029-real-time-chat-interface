# Relay — Real-Time Chat Interface

Project 029 of Project 100. A responsive local multi-tab chat interface built with React, strict TypeScript, and the browser's BroadcastChannel API. **This is same-origin, same-browser communication, not internet messaging or a WebSocket server.** All participant identities are fictional.

![A real two-tab demonstration conversation](docs/screenshots/chat-1440.png)

## Reproduce locally

Use Node **24.22.3** (`.nvmrc`) and npm.

```sh
npm ci
npm run dev
```

Open `/029-real-time-chat-interface/`, choose a fictional identity, and use **Open a second tab**. Type in one tab and reply from the other. Both tabs must use the same origin and browser storage partition.

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm audit
```

Playwright starts a production preview and tests actual two-tab communication. `CAPTURE_SCREENSHOTS=1 npm run test:e2e` refreshes screenshots of a functioning conversation. `npm run preview` starts a manual production walkthrough. Unit/component coverage is written to `coverage/`.

The exact `playwright-core` override keeps axe and Playwright Test on compatible types and runtime versions. Dependencies are locked and no global installation is needed.

## Implemented

- Three fictional identities; labelled composer with Enter-to-send, Shift+Enter newline, and IME-aware handling.
- Stable UUID message/session IDs, timestamps, sender indicators, and text-only rendering.
- Real cross-tab BroadcastChannel messages using **`project100:029:chat:v1`**.
- Runtime incoming-event validation, duplicate suppression, bounded message history, typing indicators with expiry, and cleanup of owned listeners/timers/channels.
- Accessible live message log and statuses, visible focus, responsive layouts, reduced-motion support, empty and unsupported-browser states.

## Explicit behavior

Each tab retains its latest **100 messages in memory**, in arrival order. Reloading clears that history. Late-joining tabs receive **future messages only**; there is no history replay. Incoming duplicate IDs are remembered within a bounded **500-ID window**. Typing expires after three seconds without a refresh, checked every half-second. A local idle timer also sends an early stop.

Messages are limited to **1,000 UTF-16 code units**, matching native textarea length behavior. Text is never interpreted as HTML. The namespace separates this demo from the other Project 100 apps. There is no localStorage, database, remote synchronization, encryption, authentication, real contacts, or private-message service. A successful publish means an event was posted to the local channel, not that another tab acknowledged receipt.

[Architecture](docs/architecture.md) · [Learning guide](docs/learning-guide.md) · [Verification](docs/verification.md) · [Demo](docs/demo.md) · [Project report](docs/project-report.md)

**Reserved independent challenge, unimplemented:** bounded history synchronization for late joiners using request/response events and deduplication. All personal learning steps remain pending. This project is not marked Completed.

## Verified release checkpoint

The public repository, tested application SHA, successful workflow and verified live demonstration are recorded in [the release checkpoint](docs/release.md). Application status is **Implemented**; personal learning remains pending.
