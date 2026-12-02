# Architecture and protocol

## Responsibilities

- `protocol.ts`: fictional identities, constants, typed events, runtime validation, UUID creation, message bounds, history reducer, and timestamp formatting.
- `connection.ts`: one channel, two event listeners, one expiry interval, bounded received-ID/typing collections, posting, errors, and disposal.
- `App.tsx`: current identity, draft, message history, typing/status UI, per-tab session, and connection lifecycle.
- `styles.css`: plum visual system, responsive room layout, focus styles, text wrapping, and reduced motion.

```text
composer → createMessage() → appendMessage() → React log
                          └→ publish() → BroadcastChannel
                                             ↓
other tab → validateEvent() → deduplicate → appendMessage() → React log
                     └→ typing event → expiring session map → status
```

## Event schema

Every event carries version `1`, a UUID v4 session ID, a known fictional sender key, and a canonical ISO timestamp. Message events add kind `message`, a UUID v4 message ID, and nonblank text no longer than 1,000 UTF-16 code units. Typing events add kind `typing` and boolean `active`.

`validateEvent(unknown)` rejects wrong shapes, unsupported versions, invalid IDs, unknown identities, invalid dates, nonboolean typing states, blank text, and oversized messages. It constructs a canonical new value, dropping unexpected properties. Validation establishes shape, not authentication: other same-origin code can create compatible events. React renders message content as text; it never uses executable HTML.

## Ordering and bounds

- History stores the latest 100 messages in local arrival order. Unsynchronized tab clocks cannot establish a universal order; timestamps are display metadata.
- Received IDs are remembered in insertion order, at most 500. Duplicates within that window are ignored. A replay older than that window can be accepted again; this limitation is explicit rather than claiming unbounded exactly-once delivery.
- At most 20 remote sessions hold typing state. Multiple tabs using one identity are condensed into one display name.
- Receiver time governs typing expiry: three seconds since receipt, swept every 500 ms. An explicit inactive event or a subsequent message also removes typing state. The sender stops after 1.8 seconds of inactivity.
- New tabs receive future events only. No storage, history request, replay, or peer-discovery protocol is implemented.

## Lifecycle and failure handling

One effect creates a `RoomConnection` per mounted tab and stores it in a ref. Cleanup removes both `message` and `messageerror` listeners, clears the interval, closes the channel, and clears bounded collections. App cleanup clears its owned inactivity timeout. Disposal is idempotent. Development StrictMode may construct/clean/reconstruct connections; cleanup prevents leaked listeners or duplicate deliveries.

If BroadcastChannel is unavailable, the UI reports that messages remain in this tab. Posting failures are visible and do not pretend delivery. Local text is still retained in the current tab. No acknowledgment protocol exists, so published does not mean delivered to a peer.

## UI and accessibility

The composer is labelled and described. Enter sends only when Shift is not held and an IME composition is not active; Shift+Enter inserts a line break. The send button is disabled for an empty draft. The message region uses `role="log"`, polite live additions, and keyboard scrolling. Status text announces typing and local publication state. A skip link, native identity select, visible focus, and reduced-motion rules support keyboard use. Tabs are opened only through an explicit visible link; no unsolicited external messaging occurs.

## Scope and limitations

The channel is named `project100:029:chat:v1`, isolating it from the other project demos on the shared Pages origin. Tabs must share the same origin and browser storage partition; different browsers, profiles, incognito sessions, origins, or devices are not connected. There is no backend, authentication, encryption, history persistence, real presence tracking, real contact list, remote delivery, offline installation, or WebSocket service. The fictional identity list is not an online-user list. History clears on reload; incoming additions scroll the view to the latest message.

Vite's repository-specific base and the Pages workflow keep this deployment separate from the root portfolio. The workflow validates locked install, lint, types, tests, production output, browser checks, and dependency audit before deploying.
