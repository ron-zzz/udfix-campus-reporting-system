// Thin wrapper around localStorage for SafeSumbong mock persistence.
const NS = 'safesumbong:';

export function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(NS + key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function saveJSON(key, value) {
  try {
    localStorage.setItem(NS + key, JSON.stringify(value));
  } catch {
    // storage full or unavailable — fail silently for mock app
  }
}

// Per-tab storage: survives reloads and moving between pages, cleared when the tab closes.
// Used for unfinished report drafts so they don't linger on shared computers.
export function loadSession(key, fallback) {
  try {
    const raw = sessionStorage.getItem(NS + key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function saveSession(key, value) {
  try {
    sessionStorage.setItem(NS + key, JSON.stringify(value));
  } catch {
    // storage full or unavailable; the draft just isn't kept
  }
}

export function removeSession(key) {
  try {
    sessionStorage.removeItem(NS + key);
  } catch {
    // storage unavailable
  }
}

export function clearAll() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(NS))
    .forEach((k) => localStorage.removeItem(k));
}
