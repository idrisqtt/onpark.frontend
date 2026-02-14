import WebApp from "@twa-dev/sdk";

export function ready() {
  try {
    WebApp.ready();
    WebApp.expand();
    WebApp.enableClosingConfirmation(false);
  } catch {}
}

export function getInitData() {
  try { return WebApp.initData || ""; } catch { return ""; }
}

export function readTelegramUser() {
  try { return WebApp.initDataUnsafe?.user; } catch { return null; }
}
