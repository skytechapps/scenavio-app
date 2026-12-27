// Web and other platforms without Google Mobile Ads.
export function Sponsored() {
  return null;
}
export function Bonus() {
  return null;
}
export function PrivacyOptions() {
  return null;
}
export function betweenEpisodes(next: () => void) {
  next();
}

export async function watchOfflineAdSlot(): Promise<boolean> {
  return false;
}
