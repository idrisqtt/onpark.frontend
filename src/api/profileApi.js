import client from "./client";

export function getProfile() {
  return client.get("/profile");
}

export function updateProfile(payload) {
  return client.put("/profile", payload);
}

// Fetch another user's profile by id
export function getProfileById(userId) {
  return client.get(`/profile/${encodeURIComponent(userId)}`);
}
