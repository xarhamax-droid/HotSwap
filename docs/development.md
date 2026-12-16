# Development

Hotswap is a static browser app. Serve the repository root over localhost or HTTPS. The release ZIP embeds both SVG sprites for direct file access. No build step is needed.

| Path | Responsibility |
| --- | --- |
| `index.html` | Page, browser logic, matching, Modrinth requests and ZIP handling |
| `web/styles/` | Base, components, themes, animations and responsive rules |
| `web/icons/` | Pixel and Lucide SVG sprites |
| `web/panorama.svg` | Original landscape for Mod Menu and Custom |
| `web/logo.svg` | Original logo and favicon |
| `web/fonts/` | Monocraft, Nunito and their licenses |
| `.github/workflows/release.yml` | Web ZIP and SHA-256 checksum |

## Before releasing

- Check the logo, font and all four themes on desktop and mobile.
- Switch between mods, shaders and resource packs. Verify that each shows its own compatibility options.
- Select files, filter the list and remove an item. Test a folder and a ZIP separately.
- Convert a known compatible file. Confirm that the downloaded ZIP contains the expected file and a conversion report.
- Update `VERSION` and `CHANGELOG.md`. A VERSION change on main triggers packaging. The workflow can also be started manually for an unpublished version.

Compare a downloaded ZIP with its entry in `SHA256SUMS.txt` using `Get-FileHash` in PowerShell or `sha256sum` on Linux.
