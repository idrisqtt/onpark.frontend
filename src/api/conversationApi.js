import client from "./client";

/**
 * Fetch all conversations.
 * Returns raw server payload so callers can map fields as needed
 * (id, senderId, receiverId, createdAt, senderStatus, receiverStatus, unread, isNew, messages[]).
 */
export async function listConversations() {
  try {
    const res = await client.get("/conversations/mine");
    return res.data || [];
  } catch (err) {
    if (err?.response?.status === 404) {
      const fallback = await client.get("/conversations");
      return Array.isArray(fallback.data) ? fallback.data : [];
    }
    if (err?.response?.status === 401) return [];
    throw err;
  }
}

/**
 * Send a message to an existing conversation or start a new one.
 * @param {string} targetId conversationId if existing, or receiverId to initiate
 * @param {string} text message body
 * @returns {Promise<{ created: boolean, conversationId: string, conversation: any | null }>}
 */
export async function sendMessage(targetId, text) {
  const res = await client.post(`/conversations/${encodeURIComponent(targetId)}/messages`, { text });

  // 201: new conversation created and returned; 204: appended to existing
  if (res.status === 201) {
    const conv = res.data || null;
    return { created: true, conversationId: conv?.id || targetId, conversation: conv };
  }

  // Some backends may still return JSON on 200/204
  const conv = res.data || null;
  return { created: false, conversationId: conv?.id || targetId, conversation: conv };
}

/**
 * Accept a request message.
 * @param {string} conversationId
 * @param {string} messageId
 */
export async function acceptRequest(conversationId, messageId) {
  await client.post(`/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}/accept`);
}

/**
 * Decline a request message.
 * @param {string} conversationId
 * @param {string} messageId
 */
export async function declineRequest(conversationId, messageId) {
  await client.post(`/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}/decline`);
}

/**
 * Mark conversation as read.
 * @param {string} conversationId
 */
export async function markAsRead(conversationId) {
  await client.post(`/conversations/${encodeURIComponent(conversationId)}/read`);
}
