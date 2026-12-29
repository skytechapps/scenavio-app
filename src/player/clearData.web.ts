import { clearStorage } from "./storage";
import { usePlayer } from "./store";

export async function deleteAllLocalData() {
  if (typeof window !== "undefined") {
    try {
      if ("caches" in window) {
        for (const key of await caches.keys()) await caches.delete(key);
      }
    } catch {
      // Browser caches may be unavailable in private or restricted contexts.
    }
    try {
      if ("serviceWorker" in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((registration) => registration.unregister()));
      }
    } catch {
      // Service workers are not required after local data has been cleared.
    }
  }
  clearStorage();
  usePlayer.getState().reset();
  clearStorage();
}
