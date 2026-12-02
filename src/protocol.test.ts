import { describe, expect, it } from "vitest";
import {
  appendMessage,
  createMessage,
  initialPerson,
  MAX_HISTORY,
  MAX_MESSAGE_LENGTH,
  timeLabel,
  validateEvent,
  type ChatMessage,
} from "./protocol";
const session = "00000000-0000-4000-8000-000000000001";
const id = "00000000-0000-4000-8000-000000000002";
export const message: ChatMessage = {
  version: 1,
  kind: "message",
  id,
  session,
  sender: "maya",
  text: "A synthetic hello",
  sentAt: "2026-12-02T12:00:00.000Z",
};
describe("runtime protocol validation", () => {
  it("accepts a canonical message and discards unknown properties", () =>
    expect(validateEvent({ ...message, extra: "not forwarded" })).toEqual(
      message,
    ));
  it.each([
    null,
    [],
    {},
    { ...message, version: 2 },
    { ...message, kind: "script" },
    { ...message, id: "fake" },
    { ...message, session: "fake" },
    { ...message, sender: "unknown" },
    { ...message, sentAt: "2026-02-30T12:00:00.000Z" },
    { ...message, text: "" },
    { ...message, text: "   " },
    { ...message, text: "x".repeat(MAX_MESSAGE_LENGTH + 1) },
    { ...message, text: 12 },
  ])("rejects malformed event %#", (value) =>
    expect(validateEvent(value)).toBeNull(),
  );
  it("accepts bounded text including angle brackets without interpreting it", () => {
    expect(
      validateEvent({ ...message, text: "<img src=x onerror=alert(1)>" })?.kind,
    ).toBe("message");
    expect(
      validateEvent({ ...message, text: "x".repeat(MAX_MESSAGE_LENGTH) }),
    ).not.toBeNull();
  });
  it("validates boolean typing state", () => {
    const typing = {
      version: 1,
      kind: "typing",
      session,
      sender: "leo",
      sentAt: message.sentAt,
      active: true,
    };
    expect(validateEvent(typing)).toEqual(typing);
    expect(validateEvent({ ...typing, active: "yes" })).toBeNull();
  });
  it("creates unique IDs, trims message edges and rejects empty/oversized drafts", () => {
    const a = createMessage(session, "maya", "  hello  ");
    const b = createMessage(session, "maya", "hello");
    expect(a?.text).toBe("hello");
    expect(a?.id).not.toBe(b?.id);
    expect(validateEvent(a)).toEqual(a);
    expect(createMessage(session, "maya", "  ")).toBeNull();
    expect(createMessage(session, "maya", "x".repeat(1001))).toBeNull();
  });
  it("keeps arrival order, deduplicates and bounds history without mutation", () => {
    const initial = [message];
    expect(appendMessage(initial, message)).toEqual(initial);
    let history: ChatMessage[] = [];
    for (let i = 0; i < MAX_HISTORY + 5; i++)
      history = appendMessage(history, {
        ...message,
        id: String(i),
        text: String(i),
      });
    expect(history).toHaveLength(MAX_HISTORY);
    expect(history[0].text).toBe("5");
    expect(history.at(-1)?.text).toBe("104");
    expect(initial).toEqual([message]);
  });
  it("selects only fictional identities and formats timestamps", () => {
    expect(initialPerson("?as=leo")).toBe("leo");
    expect(initialPerson("?as=unknown")).toBe("maya");
    expect(initialPerson("")).toBe("maya");
    expect(timeLabel(message.sentAt)).toMatch(/\d+:\d{2}/);
  });
});
