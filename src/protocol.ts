export const CHANNEL_NAME = "project100:029:chat:v1";
export const MAX_MESSAGE_LENGTH = 1000;
export const MAX_HISTORY = 100;
export const MAX_SEEN_IDS = 500;
export const TYPING_TTL_MS = 3000;
export const PEOPLE = {
  maya: { name: "Maya Chen", initials: "MC", role: "Product designer" },
  leo: { name: "Leo Park", initials: "LP", role: "Frontend developer" },
  sam: { name: "Sam Rivera", initials: "SR", role: "Creative technologist" },
} as const;
export type Person = keyof typeof PEOPLE;
export type ChatMessage = Readonly<{
  version: 1;
  kind: "message";
  id: string;
  session: string;
  sender: Person;
  text: string;
  sentAt: string;
}>;
export type TypingEvent = Readonly<{
  version: 1;
  kind: "typing";
  session: string;
  sender: Person;
  active: boolean;
  sentAt: string;
}>;
export type ChatEvent = ChatMessage | TypingEvent;
export const isPerson = (value: unknown): value is Person =>
  typeof value === "string" && Object.hasOwn(PEOPLE, value);
const isUuid = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(
    value,
  );
const isTimestamp = (value: unknown): value is string =>
  typeof value === "string" &&
  value.length === 24 &&
  Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString() === value;
export function validateEvent(value: unknown): ChatEvent | null {
  if (
    typeof value !== "object" ||
    value === null ||
    !("version" in value) ||
    value.version !== 1 ||
    !("kind" in value) ||
    !("session" in value) ||
    !isUuid(value.session) ||
    !("sender" in value) ||
    !isPerson(value.sender) ||
    !("sentAt" in value) ||
    !isTimestamp(value.sentAt)
  )
    return null;
  const base = {
    version: 1 as const,
    session: value.session,
    sender: value.sender,
    sentAt: value.sentAt,
  };
  if (
    value.kind === "typing" &&
    "active" in value &&
    typeof value.active === "boolean"
  )
    return { ...base, kind: "typing", active: value.active };
  if (
    value.kind === "message" &&
    "id" in value &&
    isUuid(value.id) &&
    "text" in value &&
    typeof value.text === "string" &&
    value.text.trim().length > 0 &&
    value.text.length <= MAX_MESSAGE_LENGTH
  )
    return { ...base, kind: "message", id: value.id, text: value.text };
  return null;
}
export function createMessage(
  session: string,
  sender: Person,
  text: string,
): ChatMessage | null {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > MAX_MESSAGE_LENGTH) return null;
  return {
    version: 1,
    kind: "message",
    id: crypto.randomUUID(),
    session,
    sender,
    text: trimmed,
    sentAt: new Date().toISOString(),
  };
}
/** Arrival order is intentional: unsynchronized client clocks cannot establish a global order. */
export function appendMessage(
  history: readonly ChatMessage[],
  message: ChatMessage,
): ChatMessage[] {
  return history.some((item) => item.id === message.id)
    ? [...history]
    : [...history, message].slice(-MAX_HISTORY);
}
export function initialPerson(search: string): Person {
  const person = new URLSearchParams(search).get("as");
  return isPerson(person) ? person : "maya";
}
export const timeLabel = (timestamp: string) =>
  new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(timestamp));
