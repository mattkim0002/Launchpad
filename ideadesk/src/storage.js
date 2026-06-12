/* ------------------------------------------------------------------ */
/*  storage — localStorage-backed shim mirroring the original           */
/*  artifact's `window.storage` async API. Values are stored as-is      */
/*  (the caller passes pre-serialized JSON strings).                    */
/* ------------------------------------------------------------------ */

export const storage = {
  async get(key) {
    try {
      const value = localStorage.getItem(key);
      return value == null ? null : { value };
    } catch {
      return null;
    }
  },
  async set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.error("storage.set failed", e);
    }
  },
};
