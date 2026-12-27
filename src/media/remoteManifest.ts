import type { StudioBundle } from "../content/installed";

/** Load only a byte-equivalent installed version, preserving saved scene IDs and timing. */
export async function loadMatchingManifest(
  url: string,
  installed: StudioBundle,
  fetcher: typeof fetch = fetch,
): Promise<StudioBundle | null> {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.hash) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetcher(parsed.href, { signal: controller.signal });
    if (!response.ok || Number(response.headers.get("content-length") || 0) > 2_000_000) return null;
    const text = await response.text();
    if (text.length > 2_000_000) return null;
    const data: unknown = JSON.parse(text);
    return JSON.stringify(data) === JSON.stringify(installed) ? data as StudioBundle : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export function remoteManifestUrl(episodeId: string): string | undefined {
  const pilot = process.env.EXPO_PUBLIC_REEL_PILOT_EPISODE;
  const pilotManifest = process.env.EXPO_PUBLIC_MANIFEST_PILOT_URL;
  if (pilot && pilotManifest && pilot === episodeId) {
    try {
      const parsed = new URL(pilotManifest);
      if (parsed.protocol === "https:" && !parsed.username && !parsed.password && !parsed.search && !parsed.hash && parsed.pathname.endsWith("/manifest.json")) return parsed.href;
    } catch { return; }
    return;
  }
  const base = (process.env.EXPO_PUBLIC_CONTENT_BASE_URL || "").trim().replace(/\/+$/, "");
  if (!base || !/^[A-Za-z][\w-]*$/.test(episodeId)) return;
  try {
    const parsed = new URL(base);
    const devLocal = __DEV__ && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1");
    if ((parsed.protocol !== "https:" && !(devLocal && parsed.protocol === "http:")) || parsed.username || parsed.password || parsed.search || parsed.hash) return;
    return new URL(`${base}/packs/${episodeId}/v1/manifest.json`).href;
  } catch { return; }
}
