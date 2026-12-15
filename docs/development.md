# Development

The root `index.html` is the GitHub Pages entry point. Serve this directory locally with `python -m http.server 8000 --bind 127.0.0.1` and visit http://127.0.0.1:8000/.

| Path | Responsibility |
| --- | --- |
| `web/app.js` | UI, instances, Modrinth requests, archive handling and reports |
| `web/matching.js` | Category definitions and release selection shared with Node |
| `web/styles.css`, `web/logo.svg`, `web/fonts/` | Themes, original logo and licensed font |
| `python/hotswap.py`, `node/hotswap.cjs` | Standalone CLI entry points |
| `tests/` | Offline tests with simulated Modrinth responses |
| `scripts/package.py` | Build per-edition ZIPs and SHA-256 checksums |

Run from the repository root.

```sh
python -m unittest discover -s tests
node --test tests/matching.test.cjs
node --check web/app.js
python scripts/package.py
```

Inspect the assets in `dist/`. Test the web ZIP after extracting the entire folder. Keep the Node build's `web/matching.js` next to its sibling `node/` directory. To verify downloads, compare the SHA-256 of each ZIP with its entry in `SHA256SUMS.txt` using `Get-FileHash` in PowerShell or `sha256sum` on Linux.
