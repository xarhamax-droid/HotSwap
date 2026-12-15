<p align="center"><img src="web/logo.svg" width="80" alt=""></p>

# Hotswap

**Switch versions. Keep playing.**

Find compatible Modrinth releases for Minecraft Java Edition mods, resource packs and shaders in your browser.

[Open Hotswap](https://xarhamax-droid.github.io/mc_updator/) · [Download the web app](https://github.com/xarhamax-droid/mc_updator/releases/latest) · [Release notes](CHANGELOG.md)

## Convert a pack

1. Choose the pack type, target Minecraft version and applicable loader or shader platform.
2. Drop files or a folder into the upload area, or use the file and folder buttons.
3. Review the selection and choose **Convert files**.
4. Check unmatched items in the report. Download the ZIP and test it in a separate instance before replacing your current pack.

Hotswap matches existing releases. It cannot port source code, resolve every dependency or create versions that authors have never published.

## Run locally

Extract the entire web ZIP and open `index.html` in a modern browser. Keep the `web/` folder alongside it. The browser needs JavaScript enabled and internet access for Modrinth and JSZip.

## Privacy and credits

Matching sends file hashes, project identifiers and target versions to Modrinth. Fallback searches may include filename or metadata hints. The browser reads original files locally.

Hotswap is an independent community project. Thanks to [Modrinth](https://modrinth.com/), [JSZip](https://stuk.github.io/jszip/) and [Monocraft](https://github.com/IdreesInc/Monocraft) by Idrees Hassan ([font license](web/fonts/OFL.txt)).

See [development and packaging](docs/development.md) for the source layout and checks.

## Themes and Programming mode

Use the gear beside the light/dark toggle to choose Classic, Forest, Ocean, Ember or Programming. Hotswap remembers your choice in this browser.

Programming mode offers a PowerShell-style guided form. Enter a Minecraft version, choose what to convert, and select the loader or shader platform when prompted. Use **Back** to revise an answer. Selecting or dropping files at the final prompt starts conversion immediately. If at least one file matches, the browser attempts to download a ZIP with the conversion report. Use **Download converted ZIP** if your browser blocks the download. The prompts accept listed answers only and do not run shell commands.
