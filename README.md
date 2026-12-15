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

## Settings

Open the gear to switch between **Pixel** and **Immersive**. Each style remembers its own palette. Choose Classic, Forest, Ocean, Ember, Sleek or Aurora, then toggle **Dark mode** to change brightness. The cursor matches your style and palette on desktop.

Choose **Custom** to preview a primary color, accent and background tint. Use the color swatches or enter six-digit hex values. Leave **Apply to both styles** checked to share the palette, or uncheck it to change only the active style. **Save theme** stores your choices in this browser. Cancel discards the preview.

Immersive uses [Nunito](https://github.com/googlefonts/nunito) ([font license](web/fonts/Nunito-OFL.txt)), drifting gradients, floating lights and animated [Lucide](https://lucide.dev/) icons ([license](web/LUCIDE-LICENSE.txt)). Turn off animations for a static layout. Device reduced-motion preferences take priority.

Sound effects are optional. Enable them, adjust the volume and use **Test** to preview the completion chime. Enable **Auto-download ZIP** to start a download when conversion finds compatible files. You still choose when to convert. If your browser blocks the download, use the download button on the results page.

Settings are saved in this browser. **Reset settings** restores Classic in dark mode with sound and automatic downloads off.
