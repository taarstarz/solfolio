// Simple localStorage-backed cache with TTL support.

const ENTRY_KEY = 'expiresAt';
const VALUE_KEY = 'value';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

function isCacheEntry<T>(parsed: unknown): parsed is CacheEntry<T> {
  return (
    typeof parsed === 'object' &&
    parsed !== null &&
    VALUE_KEY in parsed &&
    ENTRY_KEY in parsed &&
    typeof (parsed as Record<string, unknown>)[ENTRY_KEY] === 'number'
  );
}

function readEntry<T>(key: string): CacheEntry<T> | null {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isCacheEntry<T>(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getCached<T>(key: string): T | null {
  try {
    const entry = readEntry<T>(key);
    if (entry === null) return null;
    if (Date.now() >= entry.expiresAt) {
      clearCached(key);
      return null;
    }
    return entry.value;
  } catch {
    return null;
  }
}

export function setCached<T>(key: string, value: T, ttlMs: number): void {
  try {
    const entry: CacheEntry<T> = {
      value,
      expiresAt: Date.now() + ttlMs,
    };
    localStorage.setItem(key, JSON.stringify(entry));
  } catch {
    // Silently ignore: localStorage unavailable or quota exceeded.
  }
}

export function clearCached(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Silently ignore.
  }
}

export const TTL_PRICE_MS = 60_000;
export const TTL_TRENDING_MS = 10 * 60_000;
