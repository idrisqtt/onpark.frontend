// Adapters to convert between wire (snake_case) and app (camelCase) models.

/** @param {any} w */
export function profileFromWire(w) {
  if (!w) return null;
  return {
    id: String(w.id ?? ""),
    name: String(w.name ?? ""),
    firstName: String(w.firstName ?? ""),
    lastName: String(w.lastName ?? ""),
    age: String(w.age ?? ""),
    photo: w.photo || "",
    gender: (w.gender === "male" || w.gender === "female" ? w.gender : "anon"),
    interests: Array.isArray(w.interests) ? w.interests.map(String) : [],
  };
}

/** @param {import('./dtos').UserProfile} p */
export function profileToWire(p) {
  return {
    id: p.id,
    name: p.name,
    firstName: p.firstName,
    lastName: p.lastName,
    age: p.age,
    photo: p.photo || undefined,
    gender: p.gender,
    interests: p.interests || [],
  };
}

/** @param {any} w */
export function spotFromWire(w) {
  if (!w) return null;
  return {
    id: String(w.id ?? ""),
    userId: String(w.user_id ?? w.userId ?? ""),
    status: (w.status ?? "away"),
    message: w.message || undefined,
    position: { lat: Number(w.lat ?? w.position?.lat ?? 0), lng: Number(w.lng ?? w.position?.lng ?? 0) },
    createdAt: Number(w.created_at ?? w.createdAt ?? Date.now()),
  };
}

/** @param {import('./dtos').Spot} s */
export function spotToWire(s) {
  return {
    id: s.id,
    user_id: s.userId,
    status: s.status,
    message: s.message,
    lat: s.position.lat,
    lng: s.position.lng,
    created_at: s.createdAt,
  };
}

/** @param {any} w */
export function conversationFromWire(w) {
  if (!w) return null;
  const receiverId = String(w.receiver_id ?? w.receiverId ?? "");
  const senderId = String(w.sender_id ?? w.senderId ?? "");
  return {
    id: String(w.id ?? ""),
    // name: String(w.name ?? w.receiverName ?? receiverId || senderId || ""),
    senderId,
    receiverId,
    createdAt: Number(w.created_at ?? w.createdAt ?? Date.now()),
    senderStatus: w.sender_status ?? w.senderStatus,
    receiverStatus: w.receiver_status ?? w.receiverStatus,
    unread: Number(w.unread ?? 0),
    isNew: Boolean(w.is_new ?? w.isNew ?? false),
    messages: Array.isArray(w.messages) ? w.messages.map(messageFromWire) : [],
  };
}

/** @param {any} w */
export function messageFromWire(w) {
  if (!w) return null;
  return {
    id: String(w.id ?? ""),
    from: (w.from === "me" || w.from === "them" || w.from === "system") ? w.from : "system",
    text: String(w.text ?? ""),
    ts: Number(w.ts ?? w.timestamp ?? Date.now()),
    isRequest: Boolean(w.is_request ?? w.isRequest ?? false),
  };
}
