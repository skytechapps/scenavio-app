"""Generate ignored registries for the all-episode R2-only Android build.

Lesson manifests remain bundled so catalog, branching and timing metadata work
without a catalog request. Media values become zero and are resolved by the
remote asset helpers at runtime.
"""
from pathlib import Path
import json
import os
import re

ROOT = Path(__file__).resolve().parents[1]
content = ROOT / "src" / "content"
installed = (content / "installed.ts").read_text()

excluded = {value.strip() for value in os.environ.get("SCENAVIO_EXCLUDE_EPISODES", "").split(",") if value.strip()}
breakfast_id = json.loads((content / "breakfast.json").read_text())["episode"]["id"]
if breakfast_id in excluded:
    raise SystemExit(f"{breakfast_id} is a required built-in episode and cannot be excluded")
episode_ids = {breakfast_id}
imports = []
for item in re.findall(r'require\("(\./imports/[^"]+\.json)"\)', installed):
    episode_id = json.loads((content / item).read_text())["episode"]["id"]
    if episode_id not in excluded:
        imports.append(item)
        episode_ids.add(episode_id)
if not imports:
    raise SystemExit("No installed episode manifests found")

learning = json.loads((content / "learning-metadata.json").read_text())
learning["episodes"] = {key: value for key, value in learning["episodes"].items() if key in episode_ids}
(content / "learning-metadata-remote.json").write_text(json.dumps(learning, ensure_ascii=False, indent=2) + "\n")

remote_lines = [
    "// Generated for SCENAVIO_REMOTE_ONLY=1. Media is served from versioned R2 packs.",
    'import type { AnimationAsset, AudioAsset, Episode } from "../story/schema";',
    'export type StudioBundle = { episode: Episode; audio: AudioAsset[]; animations: AnimationAsset[] };',
    "export const installed: StudioBundle[] = [",
]
for item in imports:
    remote_lines.append(f'  require("{item}"),')
remote_lines.extend([
    "];",
    "export const studioImages = (): Record<string, number> => ({});",
    "export const studioSounds = (): Record<string, number> => ({});",
    "export const studioClips = (): Record<string, number> => ({});",
    "",
])
(content / "installed-remote.ts").write_text("\n".join(remote_lines))

breakfast = (content / "breakfastAssets.ts").read_text()
keys = re.findall(r'^\s+"([^"]+)": require\(', breakfast, re.MULTILINE)
if not keys:
    raise SystemExit("No breakfast asset keys found")
(content / "breakfastAssets-remote.ts").write_text(
    "// Generated for SCENAVIO_REMOTE_ONLY=1. Breakfast media is served from R2.\n"
    "export const breakfastAssets: Record<string, number> = {\n"
    + "".join(f'  "{key}": 0,\n' for key in keys)
    + "};\n"
)
print(f"Prepared remote-only registries: {len(imports)} manifests, {len(learning['episodes'])} learning topics, {len(keys)} breakfast media keys.")
