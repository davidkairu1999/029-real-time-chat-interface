import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RoomConnection, type ChannelPort } from "./connection";
import { MAX_SEEN_IDS, TYPING_TTL_MS, type ChatMessage } from "./protocol";
const local = "00000000-0000-4000-8000-000000000001";
const remote = "00000000-0000-4000-8000-000000000002";
const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const message: ChatMessage = {
  version: 1,
  kind: "message",
  session: remote,
  id: id(42),
  sender: "leo",
  text: "Demo message",
  sentAt: "2026-12-02T12:00:00.000Z",
};
class FakePort implements ChannelPort {
  listeners = new Map<string, Set<(event: MessageEvent<unknown>) => void>>();
  postMessage = vi.fn();
  close = vi.fn();
  addEventListener(
    type: string,
    listener: (event: MessageEvent<unknown>) => void,
  ) {
    const set = this.listeners.get(type) ?? new Set();
    set.add(listener);
    this.listeners.set(type, set);
  }
  removeEventListener(
    type: string,
    listener: (event: MessageEvent<unknown>) => void,
  ) {
    this.listeners.get(type)?.delete(listener);
  }
  emit(data: unknown, type = "message") {
    for (const listener of this.listeners.get(type) ?? [])
      listener(new MessageEvent(type, { data }));
  }
}
const rooms: RoomConnection[] = [];
function setup() {
  const port = new FakePort();
  const callbacks = { onMessage: vi.fn(), onTyping: vi.fn(), onError: vi.fn() };
  const room = new RoomConnection(local, callbacks, () => port);
  rooms.push(room);
  return { port, callbacks, room };
}
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  rooms.forEach((room) => room.dispose());
  rooms.length = 0;
  vi.useRealTimers();
});
describe("bounded local-channel connection", () => {
  it("delivers valid messages once and ignores invalid/self events", () => {
    const { port, callbacks } = setup();
    port.emit(message);
    port.emit(message);
    port.emit({ ...message, text: "" });
    port.emit({ ...message, session: local, id: id(43) });
    expect(callbacks.onMessage).toHaveBeenCalledTimes(1);
    expect(callbacks.onMessage).toHaveBeenCalledWith(message);
  });
  it("deduplicates within the documented bounded 500-ID window", () => {
    const { port, callbacks } = setup();
    for (let i = 0; i <= MAX_SEEN_IDS; i++)
      port.emit({ ...message, id: id(i + 100) });
    port.emit({ ...message, id: id(MAX_SEEN_IDS + 100) });
    expect(callbacks.onMessage).toHaveBeenCalledTimes(MAX_SEEN_IDS + 1);
    port.emit({ ...message, id: id(100) });
    expect(callbacks.onMessage).toHaveBeenCalledTimes(MAX_SEEN_IDS + 2);
  });
  it("expires abandoned typing and refreshes it on continued activity", () => {
    const { port, callbacks } = setup();
    const typing = { ...message, kind: "typing", active: true };
    port.emit(typing);
    expect(callbacks.onTyping).toHaveBeenLastCalledWith(["leo"]);
    vi.advanceTimersByTime(2000);
    port.emit(typing);
    vi.advanceTimersByTime(2000);
    expect(callbacks.onTyping).toHaveBeenLastCalledWith(["leo"]);
    vi.advanceTimersByTime(TYPING_TTL_MS - 2000);
    expect(callbacks.onTyping).toHaveBeenLastCalledWith([]);
  });
  it("clears typing on explicit stop and message receipt", () => {
    const { port, callbacks } = setup();
    port.emit({ ...message, kind: "typing", active: true });
    port.emit({ ...message, kind: "typing", active: false });
    expect(callbacks.onTyping).toHaveBeenLastCalledWith([]);
    port.emit({ ...message, kind: "typing", active: true });
    port.emit(message);
    expect(callbacks.onTyping).toHaveBeenLastCalledWith([]);
  });
  it("bounds typing sessions to twenty without evicting active sessions", () => {
    const { port, callbacks } = setup();
    for (let i = 0; i < 20; i++)
      port.emit({
        ...message,
        session: id(100 + i),
        kind: "typing",
        active: true,
        sender: "maya",
      });
    port.emit({
      ...message,
      session: id(200),
      kind: "typing",
      active: true,
      sender: "sam",
    });
    expect(callbacks.onTyping).toHaveBeenLastCalledWith(["maya"]);
    vi.advanceTimersByTime(TYPING_TTL_MS);
    port.emit({
      ...message,
      session: id(200),
      kind: "typing",
      active: true,
      sender: "sam",
    });
    expect(callbacks.onTyping).toHaveBeenLastCalledWith(["sam"]);
  });
  it("publishes typed events and reports failures without pretending delivery", () => {
    const { port, callbacks, room } = setup();
    expect(room.connected).toBe(true);
    expect(room.publish(message)).toBe(true);
    room.typingStatus("maya", true);
    expect(port.postMessage).toHaveBeenLastCalledWith(
      expect.objectContaining({ kind: "typing", session: local, active: true }),
    );
    port.postMessage.mockImplementation(() => {
      throw new Error("Denied");
    });
    expect(room.publish(message)).toBe(false);
    expect(callbacks.onError).toHaveBeenCalledWith(
      expect.stringContaining("could not be published"),
    );
    port.emit({}, "messageerror");
    expect(callbacks.onError).toHaveBeenLastCalledWith(
      expect.stringContaining("could not be decoded"),
    );
  });
  it("owns and cleans listeners, interval, channel and repeated disposal", () => {
    const { port, callbacks, room } = setup();
    expect(vi.getTimerCount()).toBe(1);
    room.dispose();
    room.dispose();
    expect(vi.getTimerCount()).toBe(0);
    expect(port.close).toHaveBeenCalledTimes(1);
    expect([...port.listeners.values()].every((set) => set.size === 0)).toBe(
      true,
    );
    port.emit(message);
    expect(callbacks.onMessage).not.toHaveBeenCalled();
    expect(room.connected).toBe(false);
    expect(room.publish(message)).toBe(false);
  });
  it("handles unsupported channel creation", () => {
    const onError = vi.fn();
    const room = new RoomConnection(
      local,
      { onMessage: vi.fn(), onTyping: vi.fn(), onError },
      () => {
        throw new Error("Unsupported");
      },
    );
    rooms.push(room);
    expect(room.connected).toBe(false);
    expect(onError).toHaveBeenCalledWith(
      expect.stringContaining("unavailable"),
    );
    expect(vi.getTimerCount()).toBe(0);
  });
});
