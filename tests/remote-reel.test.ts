import test from "node:test";
import assert from "node:assert/strict";
import { installedReelSource, reelSource } from "../src/media/remoteReel";

test("remote reel pilot is explicit, episode-specific and HTTPS-only outside local development", () => {
  const local = 42;
  const url = "https://example.test/packs/sample/v1/clips/reel.mp4";
  assert.equal(reelSource("sample", local, undefined, url), local);
  assert.equal(reelSource("other", local, "sample", url), local);
  assert.equal(reelSource("sample", local, "sample", url), url);
  assert.equal(reelSource("sample", local, "sample", "http://example.test/reel.mp4"), local);
  assert.equal(reelSource("sample", local, "sample", "http://127.0.0.1:9999/reel.mp4", true), "http://127.0.0.1:9999/reel.mp4");
  assert.equal(reelSource("sample", local, "sample", "https://user:pass@example.test/reel.mp4"), local);
  assert.equal(reelSource("sample", local, "sample", "not a URL"), local);
});

test("installed reel URLs use validated immutable pack paths and fall back when unconfigured", () => {
  assert.equal(installedReelSource("sample", "clips/sample.mp4", 42, undefined), 42);
  assert.equal(installedReelSource("sample", "clips/sample.mp4", 42, "https://example.test"),
    "https://example.test/packs/sample/v1/clips/sample.mp4");
  assert.equal(installedReelSource("../other", "clips/sample.mp4", 42, "https://example.test"), 42);
  assert.equal(installedReelSource("sample", "../secret.mp4", 42, "https://example.test"), 42);
  assert.equal(installedReelSource("sample", "clips/sample.mp4", 42, "http://example.test"), 42);
});
