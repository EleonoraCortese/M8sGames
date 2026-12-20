export type StorageKey = 'settings' | 'history' | 'reported' | 'packs' | 'session' | 'contatto' | 'paroliere' | 'ncc';

const PREFIX = 'fg:v1:';

export function load<T>(key: StorageKey, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function save<T>(key: StorageKey, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // quota exceeded or unserializable value: persistence is best-effort
  }
}
