import type { StateStorage } from "zustand/middleware";

export const storage: StateStorage = {
  getItem: (id) => (typeof window === "undefined" ? null : window.localStorage.getItem(id)),
  setItem: (id, value) => window.localStorage.setItem(id, value),
  removeItem: (id) => window.localStorage.removeItem(id),
};
