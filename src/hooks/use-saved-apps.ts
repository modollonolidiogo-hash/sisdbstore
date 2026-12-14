import { useSyncExternalStore } from "react";

const STORAGE_KEY = "sisdb-store:saved-apps";
let savedIds: string[] = [];
let initialized = false;
const listeners = new Set<() => void>();

function readSaved(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === "string"))] : [];
  } catch {
    return [];
  }
}

function getSnapshot(): string[] {
  if (!initialized && typeof window !== "undefined") {
    savedIds = readSaved();
    initialized = true;
  }
  return savedIds;
}

function notify() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      savedIds = readSaved();
      initialized = true;
      notify();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function toggleSavedApp(appId: string): boolean {
  const current = getSnapshot();
  const exists = current.includes(appId);
  savedIds = exists ? current.filter((id) => id !== appId) : [...current, appId];
  initialized = true;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedIds));
  } catch {
    // Keep the in-memory list working if browser storage is unavailable.
  }
  notify();
  return !exists;
}

export function useSavedApps() {
  const ids = useSyncExternalStore(subscribe, getSnapshot, () => []);
  return { ids, isSaved: (id: string) => ids.includes(id) };
}
