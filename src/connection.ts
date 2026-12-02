import {
  MAX_SEEN_IDS,
  TYPING_TTL_MS,
  validateEvent,
  type ChatEvent,
  type ChatMessage,
  type Person,
} from "./protocol";
export interface ChannelPort {
  postMessage(value: unknown): void;
  addEventListener(
    type: "message" | "messageerror",
    listener: (event: MessageEvent<unknown>) => void,
  ): void;
  removeEventListener(
    type: "message" | "messageerror",
    listener: (event: MessageEvent<unknown>) => void,
  ): void;
  close(): void;
}
export type Callbacks = {
  onMessage: (message: ChatMessage) => void;
  onTyping: (people: Person[]) => void;
  onError: (message: string) => void;
};
/** One connection per mounted tab; all listener/timer resources are explicitly owned. */
export class RoomConnection {
  private channel: ChannelPort | null = null;
  private readonly seen = new Set<string>();
  private readonly typing = new Map<
    string,
    { sender: Person; expires: number }
  >();
  private timer: ReturnType<typeof setInterval> | null = null;
  private disposed = false;
  constructor(
    private readonly session: string,
    private readonly callbacks: Callbacks,
    factory: () => ChannelPort,
  ) {
    try {
      this.channel = factory();
      this.channel.addEventListener("message", this.receive);
      this.channel.addEventListener("messageerror", this.messageError);
      this.timer = setInterval(this.expireTyping, 500);
    } catch {
      this.callbacks.onError(
        "Cross-tab messaging is unavailable in this browser. Messages remain in this tab only.",
      );
    }
  }
  get connected(): boolean {
    return this.channel !== null && !this.disposed;
  }
  private readonly messageError = () =>
    this.callbacks.onError(
      "A browser-channel event could not be decoded. It was ignored.",
    );
  private readonly receive = (event: MessageEvent<unknown>) => {
    if (this.disposed) return;
    const value = validateEvent(event.data);
    if (!value || value.session === this.session) return;
    if (value.kind === "message") {
      if (this.seen.has(value.id)) return;
      this.seen.add(value.id);
      if (this.seen.size > MAX_SEEN_IDS) {
        const first = this.seen.values().next().value;
        if (first) this.seen.delete(first);
      }
      if (this.typing.delete(value.session)) this.emitTyping();
      this.callbacks.onMessage(value);
    } else {
      if (value.active) {
        if (this.typing.size < 20 || this.typing.has(value.session))
          this.typing.set(value.session, {
            sender: value.sender,
            expires: Date.now() + TYPING_TTL_MS,
          });
      } else this.typing.delete(value.session);
      this.emitTyping();
    }
  };
  private emitTyping() {
    this.callbacks.onTyping([
      ...new Set([...this.typing.values()].map((item) => item.sender)),
    ]);
  }
  private readonly expireTyping = () => {
    let changed = false;
    for (const [session, item] of this.typing) {
      if (item.expires <= Date.now()) {
        this.typing.delete(session);
        changed = true;
      }
    }
    if (changed) this.emitTyping();
  };
  publish(event: ChatEvent): boolean {
    if (!this.connected) return false;
    try {
      this.channel?.postMessage(event);
      return true;
    } catch {
      this.callbacks.onError(
        "This message could not be published to other tabs. It is visible in this tab only.",
      );
      return false;
    }
  }
  typingStatus(sender: Person, active: boolean): void {
    this.publish({
      version: 1,
      kind: "typing",
      session: this.session,
      sender,
      active,
      sentAt: new Date().toISOString(),
    });
  }
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.timer !== null) clearInterval(this.timer);
    this.channel?.removeEventListener("message", this.receive);
    this.channel?.removeEventListener("messageerror", this.messageError);
    this.channel?.close();
    this.channel = null;
    this.typing.clear();
    this.seen.clear();
  }
}
