// Thin API client with fetch wrapper, DTOs, adapters, and mock fallback.
import { profileFromWire, profileToWire, spotFromWire, spotToWire, conversationFromWire } from "./adapters";
import { mockCreateSpot, mockGetProfile, mockListConversations, mockListNearbySpots, mockSendMessage, mockUpdateProfile } from "./mock";

//const DEFAULT_BASE = "https://onpark-api.azurewebsites.net";
const DEFAULT_BASE = "https://localhost:7088";
const envBase = process.env.REACT_APP_API_BASE;
const resolvedBase =
  envBase === undefined ? (process.env.NODE_ENV === "production" ? DEFAULT_BASE : "") : envBase;
const BASE = resolvedBase ? resolvedBase.replace(/\/$/, "") : "";
const USE_MOCK = process.env.REACT_APP_API_MOCK === "1" || !BASE;
const AUTH_STORAGE_KEY = "onpark_auth_token";

let authToken = "";
try {
  authToken = localStorage.getItem(AUTH_STORAGE_KEY) || "";
} catch {}

function setAuthToken(token) {
  authToken = token || "";
  try { localStorage.setItem(AUTH_STORAGE_KEY, authToken); } catch {}
}

async function apiFetch(path, { method = "GET", body, headers } = {}) {
  if (!BASE) throw new Error("API base URL is not configured");
  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 10000);
  try {
    const res = await fetch(BASE + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...(headers || {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`API ${res.status}`);
    const data = await res.json().catch(() => ({}));
    return data;
  } finally {
    clearTimeout(timeout);
  }
}

class ApiClient {
  async authorizeTelegram(initData) {
    if (USE_MOCK) {
      const mock = { token: "mock-token", userId: "me" };
      setAuthToken(mock.token);
      return mock;
    }
    const data = await apiFetch("/auth/telegram", { method: "POST", body: { initData } });
    if (data?.token) setAuthToken(data.token);
    return data;
  }

  /** @returns {Promise<import('./dtos').UserProfile>} */
  async getProfile() {
    if (USE_MOCK) return mockGetProfile();
    const data = await apiFetch("/profile", {});
    return profileFromWire(data);
  }

  /** @param {import('./dtos').UserProfile} profile */
  async updateProfile(profile) {
    if (USE_MOCK) return mockUpdateProfile(profile);
    const data = await apiFetch("/profile", { method: "PUT", body: profileToWire(profile) });
    return profileFromWire(data);
  }

  /** @returns {Promise<import('./dtos').Spot[]>} */
  async listNearbySpots() {
    if (USE_MOCK) return mockListNearbySpots();
    const data = await apiFetch("/spots", {});
    return Array.isArray(data) ? data.map(spotFromWire) : [];
  }

  /** @param {{ status: import('./dtos').Status, message?: string, position: import('./dtos').LatLng }} input */
  async createSpot(input) {
    if (USE_MOCK) return mockCreateSpot(input);
    const data = await apiFetch("/spots", { method: "POST", body: spotToWire({ ...input, id: "", userId: "me", createdAt: Date.now() }) });
    return spotFromWire(data);
  }

  /** @returns {Promise<import('./dtos').Conversation[]>} */
  async listConversations() {
    if (USE_MOCK) return mockListConversations();
    const data = await apiFetch("/conversations", {});
    return Array.isArray(data) ? data.map(conversationFromWire) : [];
  }

  async sendMessage(conversationId, text) {
    if (USE_MOCK) return mockSendMessage(conversationId, text);

    if (!BASE) throw new Error("API base URL is not configured");
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 10000);
    const path = `/conversations/${encodeURIComponent(conversationId)}/messages`;
    try {
      const res = await fetch(BASE + path, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({ text }),
        signal: ctrl.signal,
      });

      // 201 => new conversation created and returned; 204 => appended to existing
      if (res.status === 201) {
        const data = await res.json().catch(() => ({}));
        const conv = conversationFromWire(data);
        return { created: true, conversationId: conv?.id || conversationId, conversation: conv };
      }
      if (res.status === 204) {
        return { created: false, conversationId, conversation: null };
      }
      if (!res.ok) throw new Error(`API ${res.status}`);
      const data = await res.json().catch(() => ({}));
      const conv = conversationFromWire(data);
      return { created: false, conversationId: conv?.id || conversationId, conversation: conv };
    } finally {
      clearTimeout(timeout);
    }
  }
}

export const api = new ApiClient();
api.setAuthToken = setAuthToken;
api.getAuthToken = () => authToken;
export default api;
