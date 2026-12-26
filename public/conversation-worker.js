// Only serve assets explicitly downloaded in Learning settings. Navigation
// remains network-first so that new app releases can replace an old shell.
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate" && url.pathname !== "/play") return;
  event.respondWith(offline(request));
});

async function offline(request) {
  const navigation = request.mode === "navigate";
  if (navigation) {
    try {
      return await fetch(request);
    } catch {
      /* try a saved episode */
    }
  }
  for (const name of await caches.keys()) {
    if (!name.startsWith("scenavio-conversation-v1-")) continue;
    const cache = await caches.open(name);
    const hit = await cache.match(request.url);
    if (!hit) continue;
    const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get("Range") || "");
    if (!range) return hit;
    const body = await hit.blob();
    const first = Number(range[1]);
    const last = range[2] ? Math.min(body.size - 1, Number(range[2])) : body.size - 1;
    if (first > last)
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${body.size}` } });
    return new Response(body.slice(first, last + 1), {
      status: 206,
      headers: {
        "Content-Type": body.type,
        "Accept-Ranges": "bytes",
        "Content-Length": String(last - first + 1),
        "Content-Range": `bytes ${first}-${last}/${body.size}`,
      },
    });
  }
  return fetch(request);
}
