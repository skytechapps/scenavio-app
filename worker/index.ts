import { Hono } from "hono";
import { cors } from "hono/cors";
import { byteRange } from "./range";

const app = new Hono<{ Bindings: { CONTENT: R2Bucket } }>();
app.use("/packs/*", cors({
  allowMethods: ["GET", "HEAD"],
  allowHeaders: ["Range", "If-Range", "If-None-Match"],
  exposeHeaders: ["Accept-Ranges", "Content-Range", "Content-Length", "ETag"],
}));
app.on(["GET", "HEAD"], "/packs/*", async (c) => {
  const path = c.req.path.slice(1);
  if (
    !/^packs\/[\w-]+\/v[1-9]\d*\/(?:manifest\.json|(?:voice|clips|art)\/[\w-]+\.(?:mp3|m4a|wav|mp4|jpg|png|webp))$/.test(
      path,
    )
  )
    return c.notFound();
  const metadata = await c.env.CONTENT.head(path);
  if (!metadata) return c.notFound();
  const headers = new Headers();
  metadata.writeHttpMetadata(headers);
  if (!headers.has("content-type")) {
    const extension = path.split(".").pop();
    const types: Record<string, string> = {
      json: "application/json", mp4: "video/mp4", mp3: "audio/mpeg",
      m4a: "audio/mp4", wav: "audio/wav", jpg: "image/jpeg",
      png: "image/png", webp: "image/webp",
    };
    if (extension && types[extension]) headers.set("content-type", types[extension]);
  }
  headers.set("etag", metadata.httpEtag);
  headers.set("cache-control", "public, max-age=31536000, immutable");
  headers.set("accept-ranges", "bytes");
  if (c.req.header("If-None-Match")?.split(",").some((tag) => tag.trim() === metadata.httpEtag || tag.trim() === "*"))
    return new Response(null, { status: 304, headers });
  const ifRange = c.req.header("If-Range");
  const range = c.req.method === "GET" && (!ifRange || ifRange === metadata.httpEtag)
    ? byteRange(c.req.header("Range"), metadata.size) : undefined;
  if (range === null) {
    headers.set("content-range", `bytes */${metadata.size}`);
    return new Response(null, { status: 416, headers });
  }
  if (c.req.method === "HEAD") {
    headers.set("content-length", String(metadata.size));
    return new Response(null, { headers });
  }
  const object = await c.env.CONTENT.get(path, range ? { range } : undefined);
  if (!object) return c.notFound();
  if (range) {
    headers.set("content-range", `bytes ${range.offset}-${range.offset + range.length - 1}/${metadata.size}`);
    headers.set("content-length", String(range.length));
  } else headers.set("content-length", String(metadata.size));
  return new Response(object.body, { status: range ? 206 : 200, headers });
});
export default app;
