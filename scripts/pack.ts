import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pack } from "../src/content/pack";
import { validate } from "../src/story/engine";

validate(pack);
const root = `dist/packs/starter/v${pack.version}`;
const artwork = [
  ...new Set([
    ...pack.worlds.map((w) => w.cover),
    ...pack.episodes.flatMap((ep) => [
      ep.image,
      ep.character.portrait,
      ...(ep.conversation?.cast.map((c) => c.portrait) ?? []),
    ]),
  ]),
];
const art = artwork.map((id) => ({ id, path: `art/${id}.${id === "driver" ? "png" : "jpg"}` }));
for (const { path } of [...art, ...pack.animations, ...pack.audio]) {
  const dest = join(root, path);
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(join("assets", path.replace(/^art\//, "")), dest);
}
writeFileSync(join(root, "manifest.json"), JSON.stringify({ ...pack, art }));
console.log(`Validated and staged ${pack.episodes.length} episodes in ${root}`);
