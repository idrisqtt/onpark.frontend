import { useEffect, useMemo, useRef, useState } from "react";
import { getStrings, getLang } from "../lib/i18n";
import { useToast } from "../app/providers/toast/ToastProvider";
import Avatar from "../components/ui/Avatar";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import api from "../services/api/client";

const USE_API = process.env.REACT_APP_USE_API === "1";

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
  const toast = useToast();
  const [lang, setLang] = useState(() => getLang());
  const L = getStrings(lang);
  useEffect(() => {
    const onChange = () => setLang(getLang());
    window.addEventListener("storage", onChange);
    window.addEventListener("i18n:change", onChange);
    return () => {
      window.removeEventListener("storage", onChange);
      window.removeEventListener("i18n:change", onChange);
    };
  }, []);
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
    if (!USE_API) save(state);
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

  const send = async () => {
    const text = input.trim();
    if (!text || !selected) return;
    const msg = { id: String(Math.random()).slice(2), from: "me", text, ts: Date.now() };
    if (USE_API) {
      try {
        const tid = toast.add({ message: "Sending…", duration: 0 });
        await api.sendMessage(selected.id, text);
        toast.remove(tid);
      } catch {
        toast.add({ message: "Failed to send", type: "error" });
      }
    }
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
          text: L.messages.accepted,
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
          text: L.messages.declined,
          ts: Date.now(),
        });
        return { ...c, isNew: false, unread: 0, messages };
      }),
    }));
  };

  // Initial load from API when enabled
  useEffect(() => {
    if (!USE_API) return;
    let alive = true;
    (async () => {
      try {
        const tid = toast.add({ message: "Loading conversations…", duration: 0 });
        const convs = await api.listConversations();
        if (!alive || !convs) return;
        setState((s) => ({ ...s, conversations: convs, selectedId: convs[0]?.id || s.selectedId }));
        toast.remove(tid);
      } catch {
        toast.add({ message: "Failed to load conversations", type: "error" });
      }
    })();
    return () => { alive = false; };
  }, []);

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
                <Avatar src={photoFor(c.id)} alt={c.name} title={L.messages.viewProfile} onClick={(e) => { e.stopPropagation(); goProfile(c.id); }} />
                <div className="conv-name" style={{ flex: 1 }}>{c.name}</div>
                <div className="conv-time">{last ? timeShort(last.ts) : ""}</div>
              </div>
              <div className="conv-preview">
                {last ? last.text : L.messages.noMessages}
              </div>
              {c.unread > 0 && <Badge variant="count">{c.unread}</Badge>}
              {c.isNew && <Badge variant="new">{L.messages.new}</Badge>}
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
                <Avatar src={photoFor(selected.id)} alt={selected.name} title={L.messages.viewProfile} onClick={() => goProfile(selected.id)} />
                <span>{selected.name}</span>
              </div>
            <Button onClick={() => goProfile(selected.id)} title={L.messages.viewProfile} size="sm">{L.messages.viewProfile}</Button>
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
                    <Button variant="primary" size="sm" onClick={() => acceptRequest(m.id)}>{L.messages.accept}</Button>
                    <Button variant="outline" size="sm" onClick={() => declineRequest(m.id)}>{L.messages.decline}</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="composer">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={L.messages.messagePlaceholder}
              onKeyDown={(e) => {
                if (e.key === "Enter") send();
              }}
            />
            <Button variant="primary" onClick={send}>{L.messages.send}</Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default RequestsPage;
