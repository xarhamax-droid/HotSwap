<p align="center"><img src="web/logo.svg" width="80" alt=""></p>

# Hotswap

**Switch versions. Keep playing.**

Find compatible Modrinth releases for Minecraft Java mods, resource packs and shaders. Hotswap matches your existing files to published versions. It cannot port source code or create a release that a project author has never published.

[Open Hotswap](https://xarhamax-droid.github.io/mc_updator/) · [Download a release](https://github.com/xarhamax-droid/mc_updator/releases/latest) · [Release notes](CHANGELOG.md)

## Choose an edition

| Edition | Best for | Requirements |
| --- | --- | --- |
| [Web](https://xarhamax-droid.github.io/mc_updator/) | Drag and drop, ZIP bundles, multiple instances and conversion reports | Modern browser |
| [Python](python/hotswap.py) | Preview or download matches from a folder | Python 3.11+ |
| [Node.js](node/hotswap.cjs) | JavaScript scripts and batch jobs | Node.js 22+ |

All editions require internet access. The CLIs use only standard libraries. Extract your release ZIP before running commands from its root.

## Use the browser

1. Choose the pack type, Minecraft version and applicable loader or shader platform.
2. Drop files or a folder into the upload area. Review the selection and choose **Convert files**.
3. Check unmatched items in the report. Download the ZIP and test it in a separate Minecraft instance before replacing your current pack.

The web app checks file hashes first and can use project names and embedded metadata when an exact match is missing. Inspect suggested matches before installing. Hotswap does not resolve every dependency or guarantee that a whole pack works together.

## Run a CLI

Preview Fabric mods in a folder named `mods` for Minecraft 1.21.1 with either command.

```sh
python python/hotswap.py mods 1.21.1 mods fabric
node node/hotswap.cjs mods 1.21.1 mods fabric
```

Add `--out` to write verified files to a separate directory.

```sh
python python/hotswap.py mods 1.21.1 mods fabric --out converted
node node/hotswap.cjs resourcepacks 1.21.1 resourcepacks any --out converted-packs
```

| Category | Accepted files | Loader argument |
| --- | --- | --- |
| `mods` | JAR | `fabric`, `forge`, `neoforge`, `quilt` |
| `resourcepacks` | ZIP | `any` |
| `shaders` | ZIP | `iris`, `optifine`, `any` |

CLIs scan the top level of one folder. Extract collections first, leaving individual resource packs and shaders zipped. Both CLIs require an exact Modrinth hash match, prefer stable releases over beta and alpha builds, verify SHA-512, and refuse to overwrite existing files. A nonzero exit code means at least one error occurred. Successful downloads remain in the output directory.

## Privacy and credits

Matching sends hashes, project identifiers and target versions to Modrinth. Browser fallback searches can also send name or metadata hints. Original file contents are read locally. Downloads come from Modrinth. The browser loads JSZip from cdnjs.

Hotswap is an independent community project. Thanks to [Modrinth](https://modrinth.com/), [JSZip](https://stuk.github.io/jszip/) and [Monocraft](https://github.com/IdreesInc/Monocraft) by Idrees Hassan ([font license](web/fonts/OFL.txt)).

See [development and packaging](docs/development.md) for the project structure, tests and build commands.
