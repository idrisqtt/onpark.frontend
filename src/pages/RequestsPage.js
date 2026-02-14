import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getStrings, getLang } from "../lib/i18n";
import { useToast } from "../app/providers/toast/ToastProvider";
import Avatar from "../components/ui/Avatar";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import { getProfileById } from "../api/profileApi";
import { listConversations, sendMessage, acceptRequest as apiAcceptRequest, declineRequest as apiDeclineRequest, markAsRead } from "../api/conversationApi";
import { useAuth } from "../state/authProvider";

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
      from: String(m.from || ""),
      text: String(m.text || ""),
      ts: Number(m.ts || m.timestamp || Date.now()),
      isRequest: Boolean(m.isRequest || m.is_request || false),
    })),
  };
}

function timeShort(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function RequestsPage() {
  const [state, setState] = useState(() => ({
    conversations: [],
    selectedId: null,
  }));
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
    const meta = document.querySelector('meta[name="viewport"]');
    if (!meta) return;
    const previous = meta.getAttribute("content");
    meta.setAttribute("content", "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no");
    return () => {
      if (previous) meta.setAttribute("content", previous);
    };
  }, []);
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
    const id = getOtherUserId(conv) || conv?.receiverId || conv?.id;
    const cached = id ? profileCache[id] : null;
    if (cached?.photoUrl || cached?.photo) return cached.photoUrl || cached.photo;
    return `https://i.pravatar.cc/64?u=${encodeURIComponent(String(id))}`;
  };
  const goProfile = (conv) => {
    const userId = getOtherUserId(conv) || conv.receiverId || conv.id;
    navigate(`/profile?user=${encodeURIComponent(userId)}&from=messages`);
  };

  const conversations = state.conversations;
  const selected = useMemo(
    () => conversations.find((c) => c.id === state.selectedId) || conversations[0],
    [conversations, state.selectedId]
  );
  const selectedPhoto = selectedProfile?.photoUrl || selectedProfile?.photo || (selected ? photoFor(selected) : "");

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
  // eslint-disable-next-line react-hooks/exhaustive-deps -- getOtherUserId stable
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
  // eslint-disable-next-line react-hooks/exhaustive-deps -- getOtherUserId stable
  }, [state.conversations, profileCache]);

  const openConversation = (id) => {
    setState((s) => ({
      ...s,
      selectedId: id,
      conversations: s.conversations.map((c) =>
        c.id === id ? { ...c, isNew: false, unread: 0 } : c
      ),
    }));
    markAsRead(id).then(() => window.dispatchEvent(new CustomEvent("onpark:refresh-messages"))).catch(() => {});
  };

  const send = async () => {
    const text = input.trim();
    if (!text || !selected) return;
    const msg = { id: String(Math.random()).slice(2), from: String(currentUserId), text, ts: Date.now() };
    try {
      const tid = toast.add({ message: "Sending…", duration: 0 });
      const res = await sendMessage(selected.id || selected.receiverId, text);
      toast.remove(tid);
      const convPayload = res?.conversation ? normalizeConversation(res.conversation) : null;
      const newConvId = convPayload?.id || res?.conversationId || selected.id;

      setState((s) => {
        let conversations = [...s.conversations];
        if (convPayload) {
          const hasMsg = (convPayload.messages || []).some((m) => m.text === text && m.from === String(currentUserId));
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
    } catch {
      toast.add({ message: "Failed to send", type: "error" });
    }
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.messages?.length]);

  const acceptRequest = async (msgId) => {
    try {
      await apiAcceptRequest(selected.id, msgId);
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
    } catch {
      toast.add({ message: "Failed to accept request", type: "error" });
    }
  };

  const declineRequest = async (msgId) => {
    try {
      await apiDeclineRequest(selected.id, msgId);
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
    } catch {
      toast.add({ message: "Failed to decline request", type: "error" });
    }
  };

  // Initial load from API
  useEffect(() => {
    let alive = true;
    const toastRef = { id: null };
    (async () => {
      try {
        toastRef.id = toast.add({ message: "Loading conversations…", duration: 0 });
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

        setState((s) => ({
          ...s,
          conversations: normalized,
          selectedId: normalized[0]?.id || s.selectedId,
        }));

        if (toastRef.id) toast.remove(toastRef.id);
      } catch (err) {
        console.error("Failed to load conversations", err);
        if (err?.response?.status !== 401) {
          toast.add({ message: "Failed to load conversations", type: "error" });
        }
      } finally {
        if (toastRef.id) toast.remove(toastRef.id);
      }
    })();
    return () => {
      alive = false;
      if (toastRef.id) toast.remove(toastRef.id);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- initial load only
  }, []);

  // Keep a receiverId -> conversationId map for other parts of the app (e.g., Map)
  useEffect(() => {
    const map = {};
    state.conversations.forEach((c) => {
      const otherId = getOtherUserId(c);
      if (otherId) map[otherId] = c.id;
    });
    try { localStorage.setItem("onpark_conversation_map", JSON.stringify(map)); } catch {}
  // eslint-disable-next-line react-hooks/exhaustive-deps -- getOtherUserId stable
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
          <Avatar src={selectedPhoto} alt={selected.name} title={L.messages.viewProfile} onClick={() => goProfile(selected)} />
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
              const isMine = String(m.from) === String(currentUserId);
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
