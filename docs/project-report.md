# Project 029 — Real-Time Chat Interface

**PASS — Implemented. Personal learning remains pending; this is not Completed.**

Verification date: 2026-12-02.

## Published application evidence

- Public repository: [029-real-time-chat-interface](https://github.com/davidkairu1999/029-real-time-chat-interface).
- Verified application commit: [`58717bba86cd2462055fddd625574da4217804ba`](https://github.com/davidkairu1999/029-real-time-chat-interface/commit/58717bba86cd2462055fddd625574da4217804ba).
- Matching successful validation/deployment: [GitHub Actions run 46926020526](https://github.com/davidkairu1999/029-real-time-chat-interface/actions/runs/46926020526).
- Verified live HTTPS demonstration: [Real-Time Chat Interface](https://davidkairu1999.github.io/029-real-time-chat-interface/).
- The full 8-test browser suite passed against this live site on 2026-12-02, including project-specific functionality and responsive accessibility.

The application commit above identifies the tested implementation. Later documentation-only checkpoints do not change that implementation. The consolidated batch release ledger records each final published HEAD and its matching workflow, plus the separate portfolio and master-index release SHAs.

## Implemented scope

A same-browser, same-origin multi-tab chat with fictional identities, runtime-validated events, bounded history and duplicate suppression, and expiring typing indicators. Communication uses BroadcastChannel; personal learning remains pending.

Technologies: React 19, Strict TypeScript, Vite, CSS, Vitest, React Testing Library, Playwright, axe-core, ESLint, GitHub Actions, BroadcastChannel.

## Architecture

A canonical protocol validator separates unknown received events from typed application data. A connection owns the channel, listeners, expiry interval, and bounded duplicate/typing collections. React keeps memory-only arrival-ordered history and renders message bodies as text.

## Engineering challenges

- Validating untrusted browser events while suppressing self-originating and duplicate messages within an explicit bounded window.
- Keeping typing indicators useful across multiple sessions without retaining stale state or leaking listeners and timers.
- Demonstrating real bidirectional delivery while clearly communicating same-origin scope, unsupported-browser fallback, and absent history replay.

## Technical decisions

- Use a project-specific versioned BroadcastChannel and fictional identities without an external messaging service.
- Bound history at 100 messages, received-ID memory at 500, and typing at 20 sessions with receiver-clock expiry.
- Keep history volatile and late joiners limited to future events; reserve bounded history synchronization for independent practice.

## Verification evidence

- 30 unit/component tests in 3 files and 8 production Chromium tests passed.
- V8 coverage: 96.96% statements, 90.32% branches, 90% functions, and 97.95% lines; protocol validation reached 100% measured coverage.
- Bidirectional two-tab delivery, duplicate/malformed events, text-only rendering, typing expiry, cleanup, history bounds, and keyboard sending verified; zero axe violations at 375/768/1440px.
- Clean install, lint, strict typecheck, production build, and audit passed with zero reported dependency vulnerabilities.

All required local commands ran: `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e`, `npm audit`. Coverage is measured unit/component coverage within each documented source scope; browser-only behavior is additional evidence. Automated accessibility checks do not establish full WCAG compliance.

Actual functioning-application screenshots: [375px](screenshots/chat-375.png) · [768px](screenshots/chat-768.png) · [1440px](screenshots/chat-1440.png).

## Documentation

[Setup](../README.md), [architecture](architecture.md), [verification and production asset sizes](verification.md), [demo](demo.md), [learning guide](learning-guide.md), [release checkpoint](release.md).

## Limitations

BroadcastChannel communicates only between same-origin tabs in the same browser/profile. This is not internet messaging or a WebSocket server. Late joiners do not receive earlier history. Messages are bounded, transient and fictional.

## Reserved independent challenge

Add bounded cross-tab history synchronization for late joiners using request/response events and deduplication. **Unimplemented and reserved for the learner.**

- Pending personal review: runtime event validation, bounded deduplication, arrival order, and browser communication scope.
- Pending personal walkthrough: listener/timer ownership, typing expiry, keyboard sending, and actual multi-tab testing.
- Pending independent practice: bounded request/response history synchronization for late joiners with deduplication.

Documentation review: **pending**. Personal code walkthrough: **pending**. Independently implemented change: **pending**. No personal mastery or real commercial impact is claimed.

## Evidence-based draft résumé bullet

Built real-time chat interface using React and strict TypeScript; a canonical protocol validator separates unknown received events from typed application data. A connection owns the channel, listeners, expiry interval, and bounded duplicate/typing collections. React keeps memory-only arrival-ordered history and renders message bodies as text. Verified with 30 unit/component tests, 8 production-browser tests, responsive accessibility scans and a successful GitHub Pages deployment. This draft describes engineering evidence, not completed personal study.
