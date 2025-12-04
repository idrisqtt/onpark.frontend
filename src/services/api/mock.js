// In-memory mock API for local development and as a stub before backend.
import { conversationFromWire, profileFromWire, spotFromWire } from "./adapters";

let profile = {
  id: "me",
  name: "You",
  age: "26",
  gender: "anon",
  interests: ["coffee", "walk"],
  photo: "",
};

let spots = [];

let messages = {
  conversations: [],
};

export async function mockGetProfile() {
  await sleep(150);
  return profileFromWire(profile);
}

export async function mockUpdateProfile(p) {
  await sleep(150);
  profile = { ...profile, ...p };
  return profileFromWire(profile);
}

export async function mockListNearbySpots() {
  await sleep(150);
  return spots.map(spotFromWire);
}

export async function mockCreateSpot(s) {
  await sleep(150);
  const id = `spot_${Math.random().toString(36).slice(2)}`;
  const wire = { id, user_id: "me", status: s.status, message: s.message, lat: s.position.lat, lng: s.position.lng, created_at: Date.now() };
  spots.push(wire);
  return spotFromWire(wire);
}

export async function mockListConversations() {
  await sleep(100);
  return messages.conversations.map(conversationFromWire);
}

export async function mockSendMessage(convId, text) {
  await sleep(120);
  let conv = messages.conversations.find((c) => c.id === convId || c.receiver_id === convId);
  const now = Date.now();
  const msg = { id: Math.random().toString(36).slice(2), from: "me", text, ts: now };
  if (!conv) {
    conv = {
      id: `conv_${Math.random().toString(36).slice(2)}`,
      sender_id: "me",
      receiver_id: String(convId),
      created_at: now,
      sender_status: "coffee",
      receiver_status: "walk",
      name: String(convId),
      unread: 0,
      is_new: true,
      messages: [msg],
    };
    messages.conversations.push(conv);
    return { created: true, conversationId: conv.id, conversation: conversationFromWire(conv) };
  }
  conv.messages.push(msg);
  return { created: false, conversationId: conv.id, conversation: conversationFromWire(conv) };
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
