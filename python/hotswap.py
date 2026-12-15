"""Hotswap CLI. Resolve local files by exact Modrinth hashes."""
import argparse
import hashlib
import json
import re
import sys
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import quote, urlencode, urlparse
from urllib.request import Request, urlopen

API = "https://api.modrinth.com/v2"
AGENT = "xarhamax-droid/Hotswap/1.0.0 (github.com/xarhamax-droid/mc_updator)"
TYPES = {"mods": "mod", "shaders": "shader", "resourcepacks": "resourcepack"}
LOADERS = {"mods": ("fabric", "forge", "neoforge", "quilt"),
           "shaders": ("any", "iris", "optifine"), "resourcepacks": ("any",)}


def fetch(url):
    with urlopen(Request(url, headers={"User-Agent": AGENT}), timeout=60) as response:
        return response.read()


def api(path):
    return json.loads(fetch(API + path))


def choose(versions, target, loader, suffix):
    choices = []
    for version in versions:
        if target not in version["game_versions"]:
            continue
        if loader != "any" and loader not in version["loaders"]:
            continue
        files = [f for f in version["files"] if f["filename"].lower().endswith(suffix)]
        if files:
            choices.append((version, max(files, key=lambda f: bool(f.get("primary")))))
    if not choices:
        raise ValueError("no compatible release")
    rank = {"release": 3, "beta": 2, "alpha": 1}
    return max(choices, key=lambda v: (rank.get(v[0]["version_type"], 0), v[0]["date_published"]))[1]


def resolve(path, category, target, loader):
    with path.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha1").hexdigest()
    match = api("/version_file/" + digest + "?algorithm=sha1")
    project = "/project/" + quote(match["project_id"], safe="")
    if api(project)["project_type"] != TYPES[category]:
        raise ValueError("different project category")
    query = urlencode({"game_versions": json.dumps([target])})
    return choose(api(project + "/version?" + query), target, loader, path.suffix.lower())


def save(file, folder):
    name = file["filename"]
    if re.search(r'[\\/:*?"<>|\x00-\x1f]', name) or name in ("", ".", ".."):
        raise ValueError("invalid filename")
    url = urlparse(file["url"])
    if url.scheme != "https" or url.hostname != "cdn.modrinth.com":
        raise ValueError("unexpected download host")
    data = fetch(file["url"])
    if hashlib.sha512(data).hexdigest() != file["hashes"].get("sha512"):
        raise ValueError("missing or mismatched SHA-512")
    folder.mkdir(parents=True, exist_ok=True)
    with (folder / name).open("xb") as output:
        output.write(data)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("target", help="Minecraft version")
    parser.add_argument("category", choices=TYPES)
    parser.add_argument("loader", help="use any for resource packs")
    parser.add_argument("--out", type=Path, help="download to this directory (default: preview)")
    args = parser.parse_args()
    if not args.folder.is_dir() or args.loader not in LOADERS[args.category]:
        parser.error("invalid folder or loader for category")
    if args.out and args.out.resolve() == args.folder.resolve():
        parser.error("choose a separate output folder")
    suffix = ".jar" if args.category == "mods" else ".zip"
    inputs = sorted(p for p in args.folder.iterdir() if p.is_file() and p.suffix.lower() == suffix)
    if not inputs:
        parser.error("no matching " + suffix + " files")
    failed = False
    for path in inputs:
        try:
            file = resolve(path, args.category, args.target, args.loader)
            if args.out:
                save(file, args.out)
            print(path.name, "->", file["filename"])
        except (OSError, ValueError, KeyError) as error:
            failed = True
            reason = "no exact match" if isinstance(error, HTTPError) and error.code == 404 else str(error)
            print(path.name, "-", reason, file=sys.stderr)
    return int(failed)


if __name__ == "__main__":
    sys.exit(main())
