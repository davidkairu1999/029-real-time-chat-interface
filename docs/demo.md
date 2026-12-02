# Two-tab demonstration

Run `npm ci`, `npm run build`, and `npm run preview`. Open the repository-specific path `/029-real-time-chat-interface/`.

1. The first tab defaults to fictional Maya Chen. Choose a different fictional identity if desired.
2. Activate **Open a second tab**. The link selects another fictional identity with the `as` query parameter.
3. Wait for Local channel ready in each tab. Send a short synthetic message from Maya; confirm it appears in Leo's tab.
4. Reply from Leo; confirm Maya sees the reply. These are actual BroadcastChannel events between browser tabs.
5. Start a draft in one tab and watch the other tab's typing indicator. Stop or close the drafting tab and observe expiry.
6. Use Shift+Enter for a newline, Enter to send, and Tab through the labelled controls. Empty drafts cannot be sent.
7. Open a third tab after messages exist. It starts empty and receives future messages only. Reload any tab to clear its local history.
8. Inspect room details: there is no server, internet messaging, real contact list, or persistent private conversation.

Actual screenshots captured after sending messages in both directions: [mobile 375 px](screenshots/chat-375.png), [tablet 768 px](screenshots/chat-768.png), [desktop 1440 px](screenshots/chat-1440.png).

The automated suite additionally injects invalid/duplicate/oversized events, verifies text-only rendering, exercises 100-message retention, simulates unavailable BroadcastChannel, and checks typing expiry without a stop event.

Tabs must use the same origin and browser partition. Different browsers/profiles/devices are outside the demonstration. The coordinating release step records the actual live HTTPS URL and matching published SHA/CI evidence; this local guide does not invent a verified deployment.

## Verified release checkpoint

The public repository, tested application SHA, successful workflow and verified live demonstration are recorded in [the release checkpoint](release.md). Application status is **Implemented**; personal learning remains pending.
