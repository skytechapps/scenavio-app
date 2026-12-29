import { Directory, Paths } from "expo-file-system";
import { clearVideoCacheAsync } from "expo-video";
import { clearOfflineAssets } from "@/media/offlineRegistry";
import { clearStorage } from "./storage";
import { usePlayer } from "./store";

export async function deleteAllLocalData() {
  try {
    const offline = new Directory(Paths.document, "offline");
    if (offline.exists) offline.delete();
  } catch {
    // Individual downloads may already be absent or temporarily in use.
  }
  clearOfflineAssets();
  try {
    await clearVideoCacheAsync();
  } catch {
    // Clearing the streaming cache is best effort.
  }
  clearStorage();
  usePlayer.getState().reset();
  // Persist writes the clean defaults; remove that snapshot as well so no old
  // or newly written learner state remains before the next interaction.
  clearStorage();
}
