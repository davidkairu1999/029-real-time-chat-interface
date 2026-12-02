# Project 029 — Real-Time Chat Interface

**Date:** 2026-12-02  
**Local status:** PASS  
**Publication/integration:** Pending coordinating release verification  
**Learning status:** Pending; not Completed

## Implemented

Built **Relay**, a browser-local multi-tab chat with fictional identities, message composition, UUIDs, timestamps, sender indicators, actual cross-tab delivery, runtime event validation, bounded duplicate suppression/history, expiring typing indicators, accessible announcements, keyboard-friendly sending, and explicit resource cleanup. The responsive interface explains the same-browser/same-origin scope and unsupported-browser fallback.

## Architecture and decisions

Strict TypeScript separates canonical protocol validation, bounded connection resources, pure history updates, and React UI state. The isolated channel is `project100:029:chat:v1`. History uses local arrival order and retains 100 messages; received-ID deduplication retains 500 IDs. Receiver time governs typing expiry, with at most 20 typing sessions. Message bodies render as text. Local history is memory-only; late joiners receive future events only. No backend, WebSocket server, private contacts, authentication, or internet messaging is claimed.

## Verified evidence

- Locked install, ESLint, strict typecheck, tests, production build, E2E, and audit all passed.
- **30 unit/component tests**, **8 production Chromium tests**.
- Unit coverage: statements **96.96%**, branches **90.32%**, functions **90%**, lines **97.95%**.
- Actual two-tab messages verified in both directions; additional checks cover malformed/duplicate/oversized events, text-only rendering, history bounds, typing expiry, cleanup, keyboard sending, and unavailable BroadcastChannel.
- Axe found **zero violations** in tested live-conversation views at 375/768/1440 px; no blanket WCAG-conformance claim.
- Dependency audit: **0 vulnerabilities**, 207 packages audited.
- Production JS **232.85 kB raw / 72.79 kB gzip**; CSS **14.74 kB raw / 4.30 kB gzip**.
- Real visually inspected screenshots: [desktop](screenshots/chat-1440.png), [tablet](screenshots/chat-768.png), [mobile](screenshots/chat-375.png).
- Independent read-only boundary review found no substantive defect in validation, deduplication, expiry, or cleanup.

## Publication fields

Authorized intended repository: `davidkairu1999/029-real-time-chat-interface`. Exact final SHA, successful matching workflow, actual public visibility, verified live demo, portfolio release, and index synchronization are completed from coordinating release evidence. This report does not invent a published commit or live URL.

## Documentation

[README](../README.md), [architecture](architecture.md), [verification](verification.md), [demo](demo.md), [learning guide](learning-guide.md).

## Evidence-based résumé draft

“Implemented a React and TypeScript multi-tab chat using BroadcastChannel, with runtime event validation, bounded deduplication/history, expiring typing indicators, explicit listener/timer cleanup, and 30 unit/component plus 8 production-browser tests verifying bidirectional delivery.”

This draft describes implementation evidence, not personal mastery or a production internet messaging service.

## Limitations and reserved challenge

Same-browser/origin/partition only; no authentication, encryption, backend, delivery acknowledgment, real online-presence list, persistence, or historical replay. A replay older than the 500-ID deduplication window can be accepted again. Browser verification covers Chromium; background timer throttling can delay typing expiry.

**Reserved independent challenge (unimplemented):** bounded request/response history synchronization for late joiners with deduplication. Documentation review, personal walkthrough, and independent change remain pending.
