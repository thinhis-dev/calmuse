type Listener = (changes: Record<string, chrome.storage.StorageChange>, area: string) => void;

/** An in-memory stand-in for the parts of chrome.storage that Calmuse uses. */
export function installFakeChrome(initial: Record<string, unknown> = {}) {
  const data: Record<string, unknown> = structuredClone(initial);
  const listeners = new Set<Listener>();
  const sync = {
    async get(key: string) {
      return key in data ? { [key]: structuredClone(data[key]) } : {};
    },
    async set(items: Record<string, unknown>) {
      const changes: Record<string, chrome.storage.StorageChange> = {};
      for (const [k, v] of Object.entries(items)) {
        changes[k] = { oldValue: data[k], newValue: structuredClone(v) };
        data[k] = structuredClone(v);
      }
      for (const l of listeners) l(changes, 'sync');
    },
  };
  const fake = {
    storage: {
      sync,
      onChanged: {
        addListener: (l: Listener) => listeners.add(l),
        removeListener: (l: Listener) => listeners.delete(l),
      },
    },
  };
  (globalThis as unknown as { chrome: unknown }).chrome = fake;
  return { data, listeners, emit: (changes: Record<string, chrome.storage.StorageChange>, area = 'sync') => listeners.forEach((l) => l(changes, area)) };
}
