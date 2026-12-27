import test from "node:test";
import assert from "node:assert/strict";
import { useDownloadProgress } from "../src/media/downloadProgress";

test("download progress is shared, monotonic, and remains below complete until verified", () => {
  const state = useDownloadProgress.getState;
  assert.equal(state().begin("one"), true);
  assert.equal(state().begin("two"), false);
  state().update("one", 0.4);
  state().update("one", 0.2);
  assert.deepEqual(state().episodes.one, { status: "downloading", progress: 0.4 });
  state().update("one", 1);
  assert.deepEqual(state().episodes.one, { status: "downloading", progress: 0.99 });
  state().finish("one");
  assert.equal(state().episodes.one, undefined);
  assert.equal(state().active, undefined);
  assert.equal(state().begin("two"), true);
  state().fail("two");
  assert.deepEqual(state().episodes.two, { status: "failed" });
  assert.equal(state().active, undefined);
});
