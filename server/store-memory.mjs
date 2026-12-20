// A shelf that lives in memory: local development and tests only.

/** @returns {import('./boxes.mjs').Store} */
export function createMemoryStore() {
  /** @type {Map<string, { body: Buffer, label: import('./boxes.mjs').Label }>} */
  const boxes = new Map();
  return {
    count: async () => boxes.size,
    put: async (key, body, label) => {
      if (boxes.has(key)) return false;
      boxes.set(key, { body, label });
      return true;
    },
    head: async (key) => boxes.get(key)?.label ?? null,
    get: async (key) => boxes.get(key)?.body ?? null,
    remove: async (key) => void boxes.delete(key)
  };
}
