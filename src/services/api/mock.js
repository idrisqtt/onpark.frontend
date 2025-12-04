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

let spots = [
  // Seed a couple of public spots around central London for demo
  { id: "s_anna", user_id: "anna", status: "coffee", message: "Coffee near here ☕", lat: 51.5057, lng: -0.089, created_at: Date.now() - 600000 },
  { id: "s_john", user_id: "john", status: "walk", message: "Walk in the park 🚶", lat: 51.509, lng: -0.094, created_at: Date.now() - 300000 },
];

let messages = {
  conversations: [
    {
      id: "conv_anna",
      sender_id: "me",
      receiver_id: "anna",
      created_at: Date.now() - 600000,
      sender_status: "coffee",
      receiver_status: "walk",
      name: "Anna",
      unread: 1,
      is_new: true,
      messages: [
        { id: "m1", from: "them", text: "Hi! Want to grab coffee?", ts: Date.now() - 600000, is_request: true },
      ],
    },
    {
      id: "conv_john",
      sender_id: "me",
      receiver_id: "john",
      created_at: Date.now() - 300000,
      sender_status: "coffee",
      receiver_status: "walk",
      name: "John",
      unread: 0,
      is_new: false,
      messages: [
        { id: "m2", from: "them", text: "Yo!", ts: Date.now() - 300000 },
        { id: "m3", from: "me", text: "Hey John ✌️", ts: Date.now() - 280000 },
      ],
    },
  ],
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
