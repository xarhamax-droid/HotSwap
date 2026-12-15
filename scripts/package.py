"""Build install-free Hotswap editions with reproducible ZIP entry timestamps."""
import hashlib
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
version = (root / "VERSION").read_text().strip()
if not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", version):
    raise ValueError("Expected a numeric major.minor.patch version")
dist = root / "dist"
dist.mkdir(exist_ok=True)
editions = {
    "web": ["index.html", "web/app.js", "web/styles.css", "web/matching.js",
            "web/logo.svg", "web/fonts/Monocraft.ttf", "web/fonts/OFL.txt"],
    "python": ["python/hotswap.py"],
    "node": ["node/hotswap.cjs", "web/matching.js"],
}
sums = []
for name, paths in editions.items():
    archive = dist / f"Hotswap-{version}-{name}.zip"
    with ZipFile(archive, "w") as bundle:
        for path in ["VERSION", "README.md", "CHANGELOG.md"] + paths:
            data = (root / path).read_bytes()
            if path != "web/fonts/Monocraft.ttf":
                data = data.replace(b"\r\n", b"\n")
            if path == "README.md":
                data = data.replace(b'<img src="web/logo.svg"', b'<img src="https://xarhamax-droid.github.io/mc_updator/web/logo.svg"')
                for link in ["python/hotswap.py", "node/hotswap.cjs", "docs/development.md", "web/fonts/OFL.txt"]:
                    if link not in paths:
                        data = data.replace(f"({link})".encode(), f"(https://github.com/xarhamax-droid/mc_updator/blob/v{version}/{link})".encode())
            info = ZipInfo(path)
            info.create_system = 3
            bundle.writestr(info, data, compress_type=ZIP_DEFLATED)
    with ZipFile(archive) as bundle:
        if bundle.testzip():
            raise ValueError("Corrupt archive")
    sums.append(f"{hashlib.sha256(archive.read_bytes()).hexdigest()}  {archive.name}")
(dist / "SHA256SUMS.txt").write_text("\n".join(sums) + "\n", newline="\n")
