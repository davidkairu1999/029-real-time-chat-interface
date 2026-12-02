import { useEffect, useRef, useState, type FormEvent } from "react";
import { RoomConnection } from "./connection";
import {
  appendMessage,
  CHANNEL_NAME,
  createMessage,
  initialPerson,
  isPerson,
  MAX_HISTORY,
  MAX_MESSAGE_LENGTH,
  PEOPLE,
  timeLabel,
  type ChatMessage,
  type Person,
} from "./protocol";
function App() {
  const [session] = useState(() => crypto.randomUUID());
  const [person, setPerson] = useState<Person>(() =>
    initialPerson(location.search),
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [typing, setTyping] = useState<Person[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [sendStatus, setSendStatus] = useState("");
  const connection = useRef<RoomConnection | null>(null);
  const stopTyping = useRef<ReturnType<typeof setTimeout> | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const room = new RoomConnection(
      session,
      {
        onMessage: (message) =>
          setMessages((current) => appendMessage(current, message)),
        onTyping: setTyping,
        onError: setError,
      },
      () => new BroadcastChannel(CHANNEL_NAME),
    );
    connection.current = room;
    setReady(room.connected);
    return () => {
      room.dispose();
      connection.current = null;
      if (stopTyping.current !== null) clearTimeout(stopTyping.current);
    };
  }, [session]);
  useEffect(() => {
    const element = log.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages]);
  const updateDraft = (value: string) => {
    setDraft(value);
    setSendStatus("");
    connection.current?.typingStatus(person, value.trim().length > 0);
    if (stopTyping.current !== null) clearTimeout(stopTyping.current);
    stopTyping.current = setTimeout(
      () => connection.current?.typingStatus(person, false),
      1800,
    );
  };
  const send = (event?: FormEvent) => {
    event?.preventDefault();
    const message = createMessage(session, person, draft);
    if (!message) {
      setSendStatus(
        `Write a message between 1 and ${MAX_MESSAGE_LENGTH} characters.`,
      );
      return;
    }
    setMessages((current) => appendMessage(current, message));
    const published = connection.current?.publish(message) ?? false;
    connection.current?.typingStatus(person, false);
    if (stopTyping.current !== null) clearTimeout(stopTyping.current);
    setDraft("");
    setSendStatus(
      published
        ? "Published to the local browser channel."
        : "Message added in this tab only.",
    );
    composer.current?.focus();
  };
  const choosePerson = (next: string) => {
    if (isPerson(next)) {
      connection.current?.typingStatus(person, false);
      setPerson(next);
    }
  };
  const nextPerson = person === "maya" ? "leo" : "maya";
  return (
    <>
      <a href="#conversation" className="skip-link">
        Skip to conversation
      </a>
      <div className="app-frame">
        <aside className="sidebar" aria-label="Room and demo identity">
          <a className="brand" href="#conversation">
            <span className="brand-symbol" aria-hidden="true">
              r
            </span>
            relay<span className="brand-period">.</span>
          </a>
          <p className="workspace-label">THE STUDIO WORKSPACE</p>
          <div className="workspace-card">
            <span aria-hidden="true">S</span>
            <div>
              <strong>Studio collective</strong>
              <p>Fictional demo workspace</p>
            </div>
          </div>
          <div className="rooms">
            <h2>YOUR ROOM</h2>
            <a href="#conversation" aria-current="page">
              <span aria-hidden="true">#</span> studio-lounge{" "}
              <span className="room-tag">LOCAL</span>
            </a>
          </div>
          <section className="people">
            <h2>DEMO IDENTITIES</h2>
            {(Object.keys(PEOPLE) as Person[]).map((key) => (
              <div className="person-row" key={key}>
                <span className={`avatar avatar-${key}`} aria-hidden="true">
                  {PEOPLE[key].initials}
                </span>
                <div>
                  <strong>{PEOPLE[key].name}</strong>
                  <p>{PEOPLE[key].role}</p>
                </div>
                {person === key && <span className="you-tag">YOU</span>}
              </div>
            ))}
            <p className="people-note">
              Fictional identities, not an online-user list.
            </p>
          </section>
          <div className="sidebar-tip">
            <span aria-hidden="true">✳</span>
            <strong>Small room. Live ideas.</strong>
            <p>Open this demo in another tab to start a local conversation.</p>
            <a href={`?as=${nextPerson}`} target="_blank" rel="noopener">
              Open a second tab
            </a>
          </div>
          <div className="identity-control">
            <label htmlFor="identity">You are chatting as</label>
            <select
              id="identity"
              value={person}
              onChange={(event) => choosePerson(event.target.value)}
            >
              {(Object.keys(PEOPLE) as Person[]).map((key) => (
                <option value={key} key={key}>
                  {PEOPLE[key].name}
                </option>
              ))}
            </select>
          </div>
        </aside>
        <div className="main-column">
          <header className="topbar">
            <div>
              <span className="breadcrumb">Studio collective</span>
              <span aria-hidden="true">/</span>
              <span>Chat</span>
            </div>
            <span className="demo-badge">BROWSER-LOCAL DEMO</span>
          </header>
          <main id="conversation" tabIndex={-1}>
            <div className="room-header">
              <div className="room-title">
                <span className="room-icon" aria-hidden="true">
                  #
                </span>
                <div>
                  <h1>Studio lounge</h1>
                  <p>A little space for ideas to meet.</p>
                </div>
              </div>
              <span
                className={
                  ready ? "connection-state" : "connection-state unavailable"
                }
              >
                {ready ? "Local channel ready" : "This tab only"}
              </span>
            </div>
            <div className="room-banner">
              <span aria-hidden="true">◈</span>
              <p>
                <strong>Connected by your browser.</strong> Messages travel
                between open tabs on this same site. No internet messaging or
                server.
              </p>
            </div>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <div className="chat-layout">
              <section className="conversation-panel" aria-label="Conversation">
                <div className="conversation-date">
                  <span>THIS TAB’S SESSION</span>
                </div>
                <div
                  className="message-log"
                  ref={log}
                  role="log"
                  aria-label="Messages"
                  aria-live="polite"
                  aria-relevant="additions"
                  tabIndex={0}
                >
                  {messages.length === 0 ? (
                    <div className="empty-chat">
                      <div className="empty-art" aria-hidden="true">
                        <span>hello.</span>
                        <span>hey!</span>
                        <i>✧</i>
                      </div>
                      <p className="eyebrow">
                        GOOD CONVERSATIONS START SOMEWHERE
                      </p>
                      <h2>Say hello to the room.</h2>
                      <p>
                        Send a message here, then reply from another tab.
                        <br />A shared browser. A fresh conversation.
                      </p>
                      <a
                        className="start-link"
                        href={`?as=${nextPerson}`}
                        target="_blank"
                        rel="noopener"
                      >
                        Open another participant tab
                      </a>
                    </div>
                  ) : (
                    <ol>
                      {messages.map((message) => (
                        <li
                          className={
                            message.session === session
                              ? "message own"
                              : "message"
                          }
                          key={message.id}
                        >
                          <span
                            className={`avatar avatar-${message.sender}`}
                            aria-hidden="true"
                          >
                            {PEOPLE[message.sender].initials}
                          </span>
                          <article>
                            <div className="message-meta">
                              <strong>{PEOPLE[message.sender].name}</strong>
                              {message.session === session && (
                                <span className="message-you">you</span>
                              )}
                              <time dateTime={message.sentAt}>
                                {timeLabel(message.sentAt)}
                              </time>
                            </div>
                            <p className="message-body">{message.text}</p>
                          </article>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
                <div className="typing-status" role="status">
                  {typing.length > 0 ? (
                    <>
                      <span className="typing-dots" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                      </span>
                      {typing.map((key) => PEOPLE[key].name).join(", ")}{" "}
                      {typing.length === 1 ? "is" : "are"} typing…
                    </>
                  ) : (
                    <span>
                      {messages.length > 0
                        ? `${messages.length} of ${MAX_HISTORY} messages kept in this tab`
                        : "Messages appear here after you send or receive one."}
                    </span>
                  )}
                </div>
                <form className="composer" onSubmit={send}>
                  <label className="sr-only" htmlFor="message">
                    Message
                  </label>
                  <textarea
                    ref={composer}
                    id="message"
                    placeholder={`Message the room as ${PEOPLE[person].name.split(" ")[0]}…`}
                    value={draft}
                    maxLength={MAX_MESSAGE_LENGTH}
                    rows={3}
                    onChange={(event) => updateDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (
                        event.key === "Enter" &&
                        !event.shiftKey &&
                        !event.nativeEvent.isComposing
                      ) {
                        event.preventDefault();
                        send();
                      }
                    }}
                    aria-describedby="composer-help"
                  />
                  <div className="composer-toolbar">
                    <span id="composer-help">
                      Enter to send <span aria-hidden="true">·</span> Shift +
                      Enter for a new line
                    </span>
                    <div>
                      <span className="character-count">
                        {draft.length}/{MAX_MESSAGE_LENGTH}
                      </span>
                      <button
                        type="submit"
                        disabled={
                          !draft.trim() || draft.length > MAX_MESSAGE_LENGTH
                        }
                      >
                        Send message
                      </button>
                    </div>
                  </div>
                </form>
                <p className="send-status" role="status">
                  {sendStatus ||
                    "Fictional identities. Use demonstration text only."}
                </p>
              </section>
              <aside className="room-info" aria-label="About this room">
                <div className="info-heading">
                  <span aria-hidden="true">#</span>
                  <h2>Room details</h2>
                </div>
                <p className="info-description">
                  An open canvas for the studio’s next small idea.
                </p>
                <dl>
                  <div>
                    <dt>Connection</dt>
                    <dd>BroadcastChannel</dd>
                  </div>
                  <div>
                    <dt>Scope</dt>
                    <dd>Same browser & origin</dd>
                  </div>
                  <div>
                    <dt>History</dt>
                    <dd>Latest 100 / this tab</dd>
                  </div>
                </dl>
                <section className="how-to">
                  <h3>Try a two-tab conversation</h3>
                  <ol>
                    <li>Choose a fictional identity.</li>
                    <li>Open a second tab as someone else.</li>
                    <li>Send a message in each direction.</li>
                  </ol>
                  <a href={`?as=${nextPerson}`} target="_blank" rel="noopener">
                    Open a second tab
                  </a>
                </section>
                <div className="history-note">
                  <strong>A fresh start in each tab.</strong>
                  <p>
                    New tabs receive future messages only. History stays in
                    memory and clears on reload.
                  </p>
                </div>
                <p className="room-footnote">
                  Project 100 / 029
                  <br />
                  No server. No real contacts.
                  <br />
                  No stored private conversations.
                </p>
              </aside>
            </div>
            <details className="mobile-explainer">
              <summary>How this local chat works</summary>
              <p>
                Choose a fictional identity and open another tab on this same
                site. BroadcastChannel connects those tabs in the same browser.
                Each tab keeps its latest 100 messages in memory. New tabs only
                receive future messages; reloading clears history. Typing
                indicators expire. This is not internet messaging.
              </p>
              <a href={`?as=${nextPerson}`} target="_blank" rel="noopener">
                Open a second tab
              </a>
            </details>
          </main>
        </div>
      </div>
    </>
  );
}
export default App;
