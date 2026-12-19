<p align="center"><img src="web/logo.svg" width="80" alt=""></p>

# Hotswap

**Switch versions. Keep playing.**

Find compatible Modrinth releases for Minecraft Java Edition mods, resource packs and shaders in your browser.

[Open Hotswap](https://xarhamax-droid.github.io/HotSwap/) · [Download the web app](https://github.com/xarhamax-droid/HotSwap/releases/latest) · [Release notes](CHANGELOG.md)

[Fabric 26.3 beta and setup instructions](mod/README.md) · Runs directly in Minecraft with OneConfig. Every conversion saves files and a report together in a new folder.

## Convert a pack

1. Choose the pack type, target Minecraft version and applicable loader or shader platform.
2. Drop files or a folder into the upload area, or use the file and folder buttons.
3. Review the selection and choose **Convert files**.
4. Check unmatched items in the report. Download the ZIP and test it in a separate instance before replacing your current pack.

Hotswap matches existing releases. It cannot port source code, resolve every dependency or create versions that authors have never published.

## Run locally

Extract the entire web ZIP and open `index.html` in a modern browser. Keep the `web/` folder alongside it. The browser needs JavaScript enabled and internet access for Modrinth and JSZip.

## Privacy and credits

When a visible JAR has no readable embedded icon, Hotswap checks Modrinth using its file hash and, if needed, its declared mod ID. This can happen before you press Convert. Matching sends file hashes, project identifiers and target versions to Modrinth. Fallback searches may include filename or metadata hints. The browser reads original files locally.

Hotswap is an independent community project. Thanks to [Modrinth](https://modrinth.com/), [JSZip](https://stuk.github.io/jszip/) and [Monocraft](https://github.com/IdreesInc/Monocraft) by Idrees Hassan ([font license](web/fonts/OFL.txt)).

See [development and packaging](docs/development.md) for the source layout and checks.

## Settings

Open **Settings → Themes**. Use the sun or moon beside **Settings** to switch between light and dark mode in any theme.

- **Default** uses a Hotwire-inspired sidebar, pink and violet outlines, pixel controls and Monocraft type. Instance tabs use the available header width. Search stays with the selected files.
- **OneConfig** uses a charcoal workspace in dark mode, blue category cards, a desktop sidebar, [Nunito](https://github.com/googlefonts/nunito) ([license](web/fonts/Nunito-OFL.txt)) and [Lucide](https://lucide.dev/) icons ([license](web/LUCIDE-LICENSE.txt)).
- **Mod Menu** uses embossed gray controls over an original, slowly moving block landscape.
- **Custom** lets you mix controls, font, icons, cursor, background and motion. Pick starting colors or set primary, accent and background tint with color controls or hex values. Save theme keeps the design in this browser. Choose Edit custom to revise it.

The Experience section can disable themed cursors and animations across all designs. System reduced motion takes priority. The designs are independent interpretations and do not imply affiliation.

Sound effects are optional. Enable them, adjust the volume and use **Test** to preview the completion chime. Enable **Auto-download ZIP** to start a download when conversion finds compatible files. You still choose when to convert. If your browser blocks the download, use the download button on the results page.

Settings are saved in this browser. **Reset settings** restores Default in dark mode with sound and automatic downloads off.

## Conversion and reports

All four themes show mod icons, names, versions and filenames in two columns when space allows. Select a mod row to remove it or focus it and press Delete. Hotswap prefers embedded artwork and uses a placeholder when neither source has a matching icon. The on-screen report includes artwork and searchable names. The text report includes names and filenames.

During conversion, the preview cycles through the full selection before repeating. It shows the Minecraft target until a release match is available. The final report lists verified results. Scroll inside the report or choose **Expand** for a larger view. Use Escape or **Collapse** to return.

## Working with larger packs

Each instance has a separate selection for each pack type. Use the three dots to rename or close it. Clear all supports Undo. Identical inputs are skipped during matching. A batch accepts up to 1,200 files and 600 MB of extracted bundle contents.

In **Settings → Conversion**, choose stable releases only (default), allow beta, or allow beta and alpha. Stable matches are preferred. If you change this setting, retry unresolved items to apply the new preference to them. Ready files stay in the result. Cancel returns to the previous screen.

Download estimates use available release metadata. Dependency warnings use required project or version IDs declared by matched releases. Check those requirements manually before launching Minecraft.

**History** stores up to 20 summaries in this browser, including date, category, version and counts. Clear history erases them. Files remain in memory for the current tab. New instances remember the last selected version and loader.

Use Ctrl (Command on Mac) with O to add files, Enter to convert, Z to undo Clear all, or comma to open settings. Escape cancels a running conversion.
