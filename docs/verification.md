# Verification evidence

Date: **2026-12-02**. Existing Node **v24.22.3**, macOS arm64, Playwright Chromium **159.0.8154.6**, production Vite preview.

| Check | Actual result |
| --- | --- |
| `npm ci` | PASS — 206 packages installed from lockfile |
| `npm run lint` | PASS |
| `npm run typecheck` | PASS — strict TypeScript including browser tests |
| `npm test` | PASS — **30 tests**, 3 files |
| `npm run build` | PASS — 18 modules transformed |
| `npm run test:e2e` | PASS — **8 Chromium tests** |
| `npm audit` | PASS — **0 vulnerabilities**, 207 packages audited |

## Measured unit/component coverage

V8 results: **96.96% statements** (160/165), **90.32% branches** (112/124), **90% functions** (36/40), **97.95% lines** (144/147). Protocol validation has 100% measured coverage. The connection module has 100% measured lines/functions, 98.5% statements, and 94.11% branches. Bootstrap and test setup are excluded. Browser checks are separate evidence and are not added to these percentages.

## Verified behavior

- Real messages sent **in both directions between two browser tabs** in the same context/origin.
- New tabs do not receive prior messages; reload clears the current tab's history.
- Malformed, unknown-sender, oversized, duplicate, and self-originating events are rejected/suppressed by the relevant unit/browser checks.
- Canonical event reconstruction discards extra properties. Message text containing HTML-like markup is rendered as text, not an image or executable DOM.
- History is bounded at 100 messages, in arrival order. Received-ID deduplication is explicitly bounded at 500 entries and tested at its eviction boundary.
- Typing is visible across tabs, stops on message receipt, and expires without a stop event. Fake-timer tests cover refresh, expiry, the 20-session bound, and owned interval cleanup.
- Listener removal, channel close, and idempotent disposal are verified with a fake channel; the real browser suite verifies actual delivery rather than relying solely on the fake.
- Enter sends, Shift+Enter creates a newline, empty drafts are blocked, IME composition is respected, and the 1,000-code-unit input limit is enforced.
- An unavailable BroadcastChannel reports the limitation and retains local-only messages honestly.
- Axe WCAG 2 A/AA and 2.1 AA checks found **zero violations** in actual conversation views at **375, 768, and 1440 pixels**.
- Those three layouts have no page-level horizontal overflow. Actual screenshots were captured after bidirectional exchanges and visually inspected.
- Successful browser runs recorded no console errors, uncaught page errors, or HTTP 400+ responses. Production assets load under the repository-specific base path.

A second agent performed a read-only review of runtime validation, deduplication, typing expiry, history bounds, and resource cleanup, finding no substantive boundary defect. This review and automated axe checks do not establish complete security or WCAG compliance.

## Production artifacts

Vite reported **232.85 kB JavaScript / 72.79 kB gzip**, **14.74 kB CSS / 4.30 kB gzip**, and **0.53 kB HTML**. These are actual local artifact sizes, not throughput, latency, or internet-scale performance claims.

## Verification limits

Only Chromium was executed. Background-tab timer throttling can delay expiry beyond the foreground sweep interval. Same-origin browser code can impersonate a fictional sender; there is no authentication. A successful channel publish does not acknowledge receipt. No history synchronization, cross-device messaging, persistent storage, or encryption is implemented.

## Release evidence boundary

The coordinating release step records the exact published SHA, public repository visibility, successful matching Actions run, actual live HTTPS behavior, portfolio release, and master-index synchronization. This document alone verifies local implementation. Personal documentation review, walkthrough, and independent change remain pending.

## Verified release checkpoint

The public repository, tested application SHA, successful workflow and verified live demonstration are recorded in [the release checkpoint](release.md). Application status is **Implemented**; personal learning remains pending.
