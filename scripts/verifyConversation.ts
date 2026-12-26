// The importer stages media only after the combined catalog passes the player's own validator.
import { readFileSync } from "node:fs";
import { installed, type StudioBundle } from "../src/content/installed";
import { pack } from "../src/content/pack";
import { validate } from "../src/story/engine";

const incoming: StudioBundle = JSON.parse(readFileSync(0, "utf8"));
const id = incoming.episode.id;
const prior = installed.find((b) => b.episode.id === id);
if (!prior && pack.episodes.some((ep) => ep.id === id)) throw Error(`Reserved starter episode: ${id}`);
const remove = new Set(prior?.audio.map((a) => a.id));
validate({
  ...pack,
  episodes: [...pack.episodes.filter((ep) => ep.id !== id), incoming.episode],
  audio: [...pack.audio.filter((a) => !remove.has(a.id)), ...incoming.audio],
  animations: [...pack.animations.filter((a) => !prior?.animations.some((p) => p.id === a.id)), ...incoming.animations],
});
const bundles = prior ? installed.map((b) => (b === prior ? incoming : b)) : [...installed, incoming];
process.stdout.write(JSON.stringify(bundles));
