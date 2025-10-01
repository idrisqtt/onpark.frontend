import { useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEY = "onpark_messages";

function seedData() {
  const now = Date.now();
  return {
    conversations: [
      {
        id: "anna",
        name: "Anna",
        isNew: true,
        unread: 1,
        messages: [
          {
            id: "m1",
            from: "them",
            text: "Hi! Want to grab coffee?",
            ts: now - 1000 * 60 * 60,
            isRequest: true,
          },
        ],
      },
      {
        id: "john",
        name: "John",
        isNew: false,
        unread: 0,
        messages: [
          { id: "m2", from: "them", text: "Yo!", ts: now - 1000 * 60 * 30 },
          { id: "m3", from: "me", text: "Hey John ✌️", ts: now - 1000 * 60 * 28 },
        ],
      },
    ],
    selectedId: "anna",
  };
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const seeded = seedData();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
  } catch {}
  return seeded;
}

function save(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {}
}

function timeShort(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function RequestsPage() {
  const [state, setState] = useState(() => load());
  const [input, setInput] = useState("");
  const scrollRef = useRef(null);
  const photoFor = (id) => {
    if (id === "anna") return "https://i.pravatar.cc/64?img=32";
    if (id === "john") return "https://i.pravatar.cc/64?img=15";
    return `https://i.pravatar.cc/64?u=${encodeURIComponent(String(id))}`;
  };
  const goProfile = (id) => {
    try { window.location.href = `/profile?user=${encodeURIComponent(id)}`; }
    catch { window.location.href = "/profile"; }
  };

  useEffect(() => {
    save(state);
  }, [state]);

  const conversations = state.conversations;
  const selected = useMemo(
    () => conversations.find((c) => c.id === state.selectedId) || conversations[0],
    [conversations, state.selectedId]
  );

  const openConversation = (id) => {
    setState((s) => ({
      ...s,
      selectedId: id,
      conversations: s.conversations.map((c) =>
        c.id === id ? { ...c, isNew: false, unread: 0 } : c
      ),
    }));
  };

  const send = () => {
    const text = input.trim();
    if (!text || !selected) return;
    const msg = { id: String(Math.random()).slice(2), from: "me", text, ts: Date.now() };
    setState((s) => ({
      ...s,
      conversations: s.conversations.map((c) =>
        c.id === selected.id ? { ...c, messages: [...c.messages, msg] } : c
      ),
    }));
    setInput("");
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [selected?.messages?.length]);

  const acceptRequest = (msgId) => {
    setState((s) => ({
      ...s,
      conversations: s.conversations.map((c) => {
        if (c.id !== selected.id) return c;
        const messages = c.messages.map((m) =>
          m.id === msgId ? { ...m, isRequest: false } : m
        );
        messages.push({
          id: String(Math.random()).slice(2),
          from: "system",
          text: "Request accepted",
          ts: Date.now(),
        });
        return { ...c, isNew: false, unread: 0, messages };
      }),
    }));
  };

  const declineRequest = (msgId) => {
    setState((s) => ({
      ...s,
      conversations: s.conversations.map((c) => {
        if (c.id !== selected.id) return c;
        const messages = c.messages.map((m) =>
          m.id === msgId ? { ...m, isRequest: false } : m
        );
        messages.push({
          id: String(Math.random()).slice(2),
          from: "system",
          text: "Request declined",
          ts: Date.now(),
        });
        return { ...c, isNew: false, unread: 0, messages };
      }),
    }));
  };

  return (
    <div className="messages-page">
      {/* Conversation panel (vertical list) */}
      <aside className="conv-panel">
        <div className="conv-list">
        {conversations.map((c) => {
          const last = c.messages[c.messages.length - 1];
          return (
            <button
              key={c.id}
              className={`conv-item${state.selectedId === c.id ? " active" : ""}`}
              onClick={() => openConversation(c.id)}
            >
              <div className="conv-row" style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <img
                  src={photoFor(c.id)}
                  alt={c.name}
                  title="View profile"
                  onClick={(e) => { e.stopPropagation(); goProfile(c.id); }}
                  style={{ width: 28, height: 28, borderRadius: "50%", objectFit: "cover", border: "1px solid #e5e7eb", cursor: "pointer" }}
                />
                <div className="conv-name" style={{ flex: 1 }}>{c.name}</div>
                <div className="conv-time">{last ? timeShort(last.ts) : ""}</div>
              </div>
              <div className="conv-preview">
                {last ? last.text : "No messages yet"}
              </div>
              {c.unread > 0 && <span className="badge count">{c.unread}</span>}
              {c.isNew && <span className="badge new">NEW</span>}
            </button>
          );
        })}
        </div>
      </aside>

      {/* Chat view */}
      {selected && (
        <div className="chat">
          <div className="chat-header" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <img
                src={photoFor(selected.id)}
                alt={selected.name}
                title="View profile"
                onClick={() => goProfile(selected.id)}
                style={{ width: 28, height: 28, borderRadius: "50%", objectFit: "cover", border: "1px solid #e5e7eb", cursor: "pointer" }}
              />
              <span>{selected.name}</span>
            </div>
            <button
              onClick={() => goProfile(selected.id)}
              title="View profile"
              style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #ddd", background: "#fff", cursor: "pointer", fontSize: 12 }}
            >
              View Profile
            </button>
          </div>
          <div className="messages" id="scrollable" ref={scrollRef}>
            {selected.messages.map((m) => (
              <div
                key={m.id}
                className={`bubble ${m.from === "me" ? "me" : m.from === "system" ? "system" : "them"}${m.isRequest ? " request" : ""}`}
                title={new Date(m.ts).toLocaleString()}
              >
                {m.text}
                {m.isRequest && (
                  <div className="actions">
                    <button className="accept" onClick={() => acceptRequest(m.id)}>Accept</button>
                    <button className="decline" onClick={() => declineRequest(m.id)}>Decline</button>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="composer">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Message"
              onKeyDown={(e) => {
                if (e.key === "Enter") send();
              }}
            />
            <button onClick={send}>Send</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default RequestsPage;
