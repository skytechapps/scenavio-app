"""Prepare an ignored Metro registry for a one-episode streaming test build."""
import json
import os
import re
from pathlib import Path
from urllib.parse import urljoin, urlparse

root = Path(__file__).resolve().parents[1]
content = root / "src/content"
episode = os.environ.get("EXPO_PUBLIC_REEL_PILOT_EPISODE", "")
manifest_url = os.environ.get("EXPO_PUBLIC_MANIFEST_PILOT_URL", "")
reel_url = os.environ.get("EXPO_PUBLIC_REEL_PILOT_URL", "")
if not re.fullmatch(r"[A-Za-z][\w-]*", episode, re.ASCII):
    raise SystemExit("Set EXPO_PUBLIC_REEL_PILOT_EPISODE to an installed episode ID.")
for value in (manifest_url, reel_url):
    parsed = urlparse(value)
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
        raise SystemExit("Pilot manifest and reel must be HTTPS URLs without credentials.")
matches = list((content / "imports").glob(f"{episode}-*.json"))
registry = (content / "installed.ts").read_text()
registered = [p for p in matches if f'require("./imports/{p.name}")' in registry]
if len(registered) != 1:
    raise SystemExit("Expected exactly one installed episode manifest.")
bundle = json.loads(registered[0].read_text())
ep = bundle["episode"]
if ep["id"] != episode or not ep.get("conversation"):
    raise SystemExit("Invalid installed conversation.")
video_id = ep["conversation"]["video"]
reels = [a["path"] for a in bundle["animations"] if a["id"] == video_id]
if len(reels) != 1 or not re.fullmatch(r"clips/[\w-]+\.mp4", reels[0], re.ASCII):
    raise SystemExit("The installed manifest must contain exactly one valid reel.")
if (not urlparse(manifest_url).path.endswith(f"/packs/{episode}/v1/manifest.json")
        or urljoin(manifest_url, reels[0]) != reel_url):
    raise SystemExit("Pilot URLs must point to the matching versioned manifest and installed reel.")
keys = {ep["image"], *(a["portrait"] for a in ep["conversation"]["cast"])}
keys.update(a["id"] for a in bundle["audio"])
keys.update(a["id"] for a in bundle["animations"])
lines = registry.splitlines()
removed = set()
for i, line in enumerate(lines):
    match = re.fullmatch(r'  "([^"]+)": require\("\.\./\.\./assets/[^"]+"\),', line)
    if match and match.group(1) in keys:
        removed.add(match.group(1))
        lines[i] = f'  "{match.group(1)}": 0, // Remote pilot asset'
if removed != keys:
    raise SystemExit(f"Registry mismatch; missing {sorted(keys - removed)}.")
output = content / "installed-pilot.ts"
output.write_text(f"// Streaming pilot: {episode}\n" + "\n".join(lines) + "\n")
print(f"Prepared remote pilot registry for {episode}: {len(removed)} media references excluded.")
