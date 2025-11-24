import WebApp from "@twa-dev/sdk";

export function ready() {
  try { WebApp.ready(); } catch {}
}

export function getInitData() {
  try { return WebApp.initData || ""; } catch { return ""; }
}

export function readTelegramUser() {
  try { return WebApp.initDataUnsafe?.user; } catch { return null; }
}
