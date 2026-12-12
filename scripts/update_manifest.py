"""Aggiunge una versione al manifest.json letto da Jellyfin (repository dei plugin)."""
import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

GUID = "ec0cbbdf-34b0-4f5f-a488-0f284dc0752e"
TARGET_ABI = "12.0.0.0"

parser = argparse.ArgumentParser()
parser.add_argument("--version", required=True)
parser.add_argument("--changelog", default="")
parser.add_argument("--url", required=True)
parser.add_argument("--checksum", required=True)
parser.add_argument("--image-url", default="")
parser.add_argument("--manifest", default="manifest.json")
args = parser.parse_args()

path = Path(args.manifest)
manifest = json.loads(path.read_text(encoding="utf-8"))
plugin = next(p for p in manifest if p["guid"] == GUID)

if args.image_url:
    plugin["imageUrl"] = args.image_url

plugin["versions"] = [v for v in plugin["versions"] if v["version"] != args.version]
plugin["versions"].insert(0, {
    "version": args.version,
    "changelog": args.changelog,
    "targetAbi": TARGET_ABI,
    "sourceUrl": args.url,
    "checksum": args.checksum,
    "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
})

path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"manifest.json aggiornato alla versione {args.version}")
