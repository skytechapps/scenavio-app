"""Create a reviewed metadata-only release snapshot; never uploads production objects."""
import argparse
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "src/content/learning-metadata.json"
REGISTRY = ROOT / "src/content/installed.ts"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--exclude", action="append", default=[],
                        help="Episode ID to omit (repeat for each unpublished draft)")
    parser.add_argument("--revision", required=True, help="Immutable release revision")
    parser.add_argument("--write", type=Path, help="Write the snapshot to this new local file")
    args = parser.parse_args()
    if not re.fullmatch(r"[a-zA-Z0-9._-]{1,100}", args.revision):
        parser.error("Invalid revision")
    data = json.loads(SOURCE.read_text())
    refs = re.findall(r'require\("\./(imports/[^"]+\.json)"\)', REGISTRY.read_text())
    episodes = [json.loads((ROOT / "src/content" / ref).read_text())["episode"] for ref in refs]
    episodes.append(json.loads((ROOT / "src/content/breakfast.json").read_text())["episode"])
    excluded = set(args.exclude)
    def learning(ep):
        return data["episodes"].get(ep["id"]) or ep.get("learning")

    missing = [ep["id"] for ep in episodes if ep["id"] not in excluded and
               (not isinstance(learning(ep), dict) or not isinstance(learning(ep).get("topic"), str) or
                not learning(ep)["topic"].strip())]
    if missing:
        raise SystemExit("Missing reviewed topics: " + ", ".join(missing))
    result = {"version": 1, "revision": args.revision, "episodes": {
        ep["id"]: learning(ep) for ep in episodes if ep["id"] not in excluded
    }}
    raw = (json.dumps(result, ensure_ascii=False, indent=2) + "\n").encode()
    for ep in episodes:
        if ep["id"] not in excluded:
            print(f'{ep["id"]}\t{ep["title"]}\t{result["episodes"][ep["id"]]["topic"]}')
    print(f"\n{len(result['episodes'])} episodes, {len(raw)} bytes, SHA-256 {hashlib.sha256(raw).hexdigest()}")
    print(f"Planned R2 objects: metadata/learning/snapshots/{args.revision}.json and metadata/learning/current.json")
    print("No media files will be uploaded. No changes have been made to R2.")
    if args.write:
        args.write.parent.mkdir(parents=True, exist_ok=True)
        with args.write.open("xb") as file:
            file.write(raw)
        print(f"Wrote {args.write}")


if __name__ == "__main__":
    main()
