# Pending learning guide

## Source-reading order

1. Read `protocol.ts` before reading UI code. List every untrusted input condition rejected by `validateEvent`.
2. Trace `RoomConnection.receive` through self-suppression, duplicate suppression, typing removal, and the message callback.
3. Read `dispose` and its fake-timer/listener tests. Identify exactly which component owns each resource.
4. Follow the composer from a key event through immutable history, publication, and the screen-reader log.
5. Study the real two-tab Playwright checks and contrast them with mocked component tests.
6. Inspect CSS at 375, 768, and 1440 pixels, then reproduce the keyboard path.

## Prediction exercises

- Open a tab after another tab has already received ten messages. Which messages appear in the new tab, and why?
- Replay a message ID immediately. Then replay it after more than 500 distinct incoming IDs. Explain the different outcome.
- Close a typing tab without a stop event. When should the other tab stop displaying its indicator?
- Switch fictional identity while a draft exists. Which typing identity is stopped, and which sender will the next message use?
- Why is arrival order more honest than sorting by sender wall-clock timestamps?
- How does `<img src=x onerror=...>` appear in the log, and which layer makes that behavior safe?

## Debugging exercises

On a separate learning branch, remove one listener cleanup, disable the expiry interval, or bypass duplicate suppression. Predict which unit and two-tab checks fail. Restore each deliberate fault after tracing its cause.

Use browser tools to make BroadcastChannel unavailable. Verify the visible limitation and local-only behavior. Explain why a successful `postMessage` call is not a remote acknowledgment.

## Interview questions

- How does runtime validation complement strict TypeScript?
- How do same-origin and browser-partition rules shape BroadcastChannel's scope?
- What are the memory and correctness trade-offs of bounded deduplication?
- Why must timers and event listeners be cleaned up in React effects?
- What would authentication, internet delivery, reconnection, and message persistence require beyond this demo?

## Reserved independent challenge — unimplemented

Add bounded history synchronization for late joiners using request/response events and deduplication. Define limits, request IDs, timeout behavior, simultaneous responders, ordering, duplicate elimination, and malformed-event handling. Ensure no unbounded replay loop or response amplification. Provide focused tests across two and three tabs.

Documentation review, personal walkthrough, and independently implemented change remain pending. Implementation and passing tests do not establish personal mastery.
