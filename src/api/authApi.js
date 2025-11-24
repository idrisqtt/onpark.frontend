import client from "./client";

export function loginWithTelegram(initData) {
  return client.post("/auth/telegram", { initData });
}