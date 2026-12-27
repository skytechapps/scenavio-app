import { clearVideoCacheAsync, setVideoCacheSizeAsync } from "expo-video";
import { storage } from "@/player/storage";

const CACHE_KEY = "scenavio-video-cache-start";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_BYTES = 256 * 1024 * 1024;

// Called before any video player mounts. Explicit offline downloads are separate.
export async function prepareVideoCache() {
  try {
    await setVideoCacheSizeAsync(MAX_BYTES);
    const started = Number(await storage.getItem(CACHE_KEY));
    const now = Date.now();
    if (!started) {
      await storage.setItem(CACHE_KEY, String(now));
    } else if (now - started >= MAX_AGE_MS || started > now) {
      await clearVideoCacheAsync();
      await storage.setItem(CACHE_KEY, String(now));
    }
  } catch {
    // Cache management must never prevent streaming or opening the app.
  }
}
