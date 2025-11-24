import client from "./client";

export function getProfile() {
  return client.get("/profile");
}

export function updateProfile(payload) {
  return client.put("/profile", payload);
}