const KEY = "profile";

export function readProfileStorage() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function writeProfileStorage(profile) {
  try { localStorage.setItem(KEY, JSON.stringify(profile)); } catch {}
}
