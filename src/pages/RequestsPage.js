import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getStrings, getLang } from "../lib/i18n";
import { useToast } from "../app/providers/toast/ToastProvider";
import Avatar from "../components/ui/Avatar";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import { getProfileById } from "../api/profileApi";
import { listConversations } from "../api/conversationApi";
import { useAuth } from "../state/authProvider";
import api from "../services/api/client";

const USE_API = process.env.REACT_APP_USE_API === "1";

const STORAGE_KEY = "onpark_messages";

function normalizeConversation(c) {
  if (!c) return null;
  const messages = Array.isArray(c.messages) ? c.messages : [];
  return {
    id: String(c.id || c.conversationId || ""),
    name: String(c.name || c.receiverId || c.senderId || ""),
    senderId: String(c.senderId || c.sender_id || ""),
    receiverId: String(c.receiverId || c.receiver_id || c.id || ""),
    createdAt: Number(c.createdAt || c.created_at || Date.now()),
    senderStatus: c.senderStatus || c.sender_status,
    receiverStatus: c.receiverStatus || c.receiver_status,
    unread: Number(c.unread || 0),
    isNew: Boolean(c.isNew || c.is_new || false),
    messages: messages.map((m) => ({
      id: String(m.id || Math.random().toString(36).slice(2)),
      from: m.from === "me" || m.from === "them" || m.from === "system" ? m.from : "them",
      text: String(m.text || ""),
      ts: Number(m.ts || m.timestamp || Date.now()),
      isRequest: Boolean(m.isRequest || m.is_request || false),
    })),
  };
}

function seedData() {
  return {
    conversations: [],
    selectedId: null,
  };
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...parsed,
        conversations: Array.isArray(parsed.conversations)
          ? parsed.conversations.map(normalizeConversation).filter(Boolean)
          : [],
      };
    }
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
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [profileCache, setProfileCache] = useState({}); // userId -> profile
  const scrollRef = useRef(null);
  const toast = useToast();
  const [lang, setLang] = useState(() => getLang());
  const { user: authUser } = useAuth();
  const navigate = useNavigate();
  const L = getStrings(lang);
  const profileLoadingRef = useRef(new Set());
  useEffect(() => {
    const onChange = () => setLang(getLang());
    window.addEventListener("storage", onChange);
    window.addEventListener("i18n:change", onChange);
    return () => {
      window.removeEventListener("storage", onChange);
      window.removeEventListener("i18n:change", onChange);
    };
  }, []);
  const currentUserId = authUser?.id || authUser?.Id || "";

  const getOtherUserId = (conv) => {
    if (!conv) return "";
    if (conv.senderId && conv.senderId === currentUserId) return conv.receiverId || "";
    if (conv.receiverId && conv.receiverId === currentUserId) return conv.senderId || "";
    return conv.receiverId || conv.senderId || "";
  };
  const photoFor = (conv) => {
    const id = getOtherUserId(conv) || conv.receiverId || conv.id;
    const cached = id ? profileCache[id] : null;
    if (cached?.photoUrl || cached?.photo) return cached.photoUrl || cached.photo;
    if (selectedProfile?.photoUrl || selectedProfile?.photo) return selectedProfile.photoUrl || selectedProfile.photo;
    
    return `https://i.pravatar.cc/64?u=${encodeURIComponent(String(id))}`;
  };
  const goProfile = (conv) => {
    const userId = getOtherUserId(conv) || conv.receiverId || conv.id;
    navigate(`/profile?user=${encodeURIComponent(userId)}&from=messages`);
  };

  useEffect(() => {
    if (!USE_API) save(state);
  }, [state]);

  const conversations = state.conversations;
  const selected = useMemo(
    () => conversations.find((c) => c.id === state.selectedId) || conversations[0],
    [conversations, state.selectedId]
  );

  // Fetch other participant profile when selection changes
  useEffect(() => {
    const otherId = getOtherUserId(selected);
    if (!otherId) {
      setSelectedProfile(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        if (profileCache[otherId]) {
          setSelectedProfile(profileCache[otherId]);
          return;
        }
        const res = await getProfileById(otherId);
        if (!cancelled) {
          setSelectedProfile(res.data || null);
          setProfileCache((c) => ({ ...c, [otherId]: res.data || null }));
        }
      } catch (err) {
        if (!cancelled) setSelectedProfile(null);
      }
    })();
    return () => { cancelled = true; };
  }, [selected, currentUserId, profileCache]);

  // Prefetch profile photos for conversation list
  useEffect(() => {
    const missing = [];
    state.conversations.forEach((c) => {
      const otherId = getOtherUserId(c);
      if (!otherId) return;
      if (profileCache[otherId]) return;
      if (profileLoadingRef.current.has(otherId)) return;
      missing.push(otherId);
      profileLoadingRef.current.add(otherId);
    });
    if (!missing.length) return;
    (async () => {
      for (const id of missing) {
        try {
          const res = await getProfileById(id);
          setProfileCache((c) => ({ ...c, [id]: res.data || null }));
        } catch {}
      }
    })();
  }, [state.conversations, profileCache]);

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
        const res = await api.sendMessage(selected.id || selected.receiverId, text);
        toast.remove(tid);
        const convPayload = res?.conversation ? normalizeConversation(res.conversation) : null;
        const newConvId = convPayload?.id || res?.conversationId || selected.id;

        setState((s) => {
          let conversations = [...s.conversations];
          if (convPayload) {
            const hasMsg = (convPayload.messages || []).some((m) => m.text === text && m.from === "me");
            const mergedMessages = hasMsg ? convPayload.messages : [...(convPayload.messages || []), msg];
            const updated = { ...convPayload, messages: mergedMessages, isNew: false, unread: convPayload.unread || 0 };
            const idx = conversations.findIndex((c) => c.id === updated.id);
            if (idx >= 0) conversations[idx] = updated; else conversations.push(updated);
            return { ...s, conversations, selectedId: updated.id };
          }
          conversations = conversations.map((c) =>
            c.id === selected.id ? { ...c, messages: [...c.messages, msg] } : c
          );
          return { ...s, conversations, selectedId: newConvId || s.selectedId };
        });
        setInput("");
        return;
      } catch {
        toast.add({ message: "Failed to send", type: "error" });
        return;
      }
    }

    // Local only path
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
  // useEffect(() => {
  //   if (!USE_API) return;
  //   let alive = true;
  //   (async () => {
  //     try {
  //       const tid = toast.add({ message: "Loading conversations…", duration: 0 });
  //       const convs = await api.listConversations();
  //       if (!alive || !convs) return;
  //       const normalized = Array.isArray(convs) ? convs.map(normalizeConversation).filter(Boolean) : [];
  //       setState((s) => ({ ...s, conversations: normalized, selectedId: normalized[0]?.id || s.selectedId }));
  //       toast.remove(tid);
  //     } catch {
  //       toast.add({ message: "Failed to load conversations", type: "error" });
  //     }
  //   })();
  //   return () => { alive = false; };
  // }, []);

  // Initial load from API when enabled
  useEffect(() => {
    if (!USE_API) return;
    let alive = true;
    (async () => {
      try {
        const tid = toast.add({ message: "Loading conversations…", duration: 0 });
        const convsRaw = await listConversations();

        if (!alive || !convsRaw) return;

        // 👇 Try common shapes
        const list =
          Array.isArray(convsRaw)
            ? convsRaw
            : Array.isArray(convsRaw.conversations)
            ? convsRaw.conversations
            : Array.isArray(convsRaw.data)
            ? convsRaw.data
            : Array.isArray(convsRaw.items)
            ? convsRaw.items
            : [];

        const normalized = list.map(normalizeConversation).filter(Boolean);
        console.log("listConversations result:", convsRaw);

        setState((s) => ({
          ...s,
          conversations: normalized,
          selectedId: normalized[0]?.id || s.selectedId,
        }));

        toast.remove(tid);
        
      } catch (err) {
        console.error("Failed to load conversations", err);
        toast.add({ message: "Failed to load conversations", type: "error" });
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Keep a receiverId -> conversationId map for other parts of the app (e.g., Map)
  useEffect(() => {
    if (!USE_API) return;
    const map = {};
    state.conversations.forEach((c) => {
      const otherId = getOtherUserId(c);
      if (otherId) map[otherId] = c.id;
    });
    try { localStorage.setItem("onpark_conversation_map", JSON.stringify(map)); } catch {}
  }, [state.conversations]);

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
                <Avatar src={photoFor(c)} alt={c.name} title={L.messages.viewProfile} onClick={(e) => { e.stopPropagation(); goProfile(c); }} />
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
          <Avatar src={photoFor(selected)} alt={selected.name} title={L.messages.viewProfile} onClick={() => goProfile(selected)} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span>{selectedProfile?.name || selected.name}</span>
            {selectedProfile?.username && <span style={{ color: "#666", fontSize: 12 }}>@{selectedProfile.username}</span>}
            <span style={{ fontSize: 12, color: "#666" }}>
              Started: {new Date(selected.createdAt || Date.now()).toLocaleDateString()} • {L.status[selected.senderStatus] || selected.senderStatus || ""} / {L.status[selected.receiverStatus] || selected.receiverStatus || ""}
            </span>
          </div>
        </div>
      <Button onClick={() => goProfile(selected)} title={L.messages.viewProfile} size="sm">{L.messages.viewProfile}</Button>
      </div>
          <div className="messages" id="scrollable" ref={scrollRef}>
            {selected.messages.map((m) => {
              const isMine = m.from === currentUserId || m.from === "me";
              const bubbleClass = `bubble ${m.from === "system" ? "system" : isMine ? "me" : "them"}${m.isRequest ? " request" : ""}`;
              return (
                <div
                  key={m.id}
                  className={bubbleClass}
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
              );
            })}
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
