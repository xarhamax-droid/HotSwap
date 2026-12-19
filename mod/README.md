# Hotswap for Fabric 26.3

[Download the native beta](https://github.com/xarhamax-droid/HotSwap/raw/main/mod/Hotswap-26.3-fabric-beta3.jar)

Replace any earlier Hotswap build with this JAR in the instance's mods folder. Use Java 25, Fabric Loader 0.19.5 or newer, Fabric API, Fabric Language Kotlin, PolyCompose and OneConfig 1.11.3 or newer for 26.3.

Open OneConfig with Right Shift and choose Hotswap → Open Hotswap. Everything runs inside Minecraft. OneConfig controls light mode, motion, sound and allowed releases. Default is the only design.

1. Choose Mods, Packs or Shaders. Hotswap scans the instance's mods, resourcepacks or shaderpacks directory for top-level JARs or ZIPs. Scan refreshes the selection.
2. Click a file to exclude it. Use the search field to filter the view. Clear and Undo affect selection. Use the header tabs for independent selections. The three dots open all instances, rename and close controls. Plus creates an instance.
3. Choose a Minecraft release and cycle the loader or shader platform. Select Convert files or press Ctrl+Enter. Ctrl+Z restores a cleared selection. You can cancel or close the screen and return during a run.
4. Open folder shows the output in your file manager. History reads saved reports. Each run, including a retry, has its own directory. Copy the results into a separate compatible instance and check dependencies before launching.

Example output

    HotSwap/mods/26.2-fabric-20261219-212522-123456/
        fabric-api-...jar
        report.txt

No output ZIP is created. Resource packs and shaders retain their original ZIP format. Original files stay in place. Files over 256 MiB are skipped. Hotswap sends hashes and project identifiers to Modrinth for artwork and matching. It verifies downloaded files against Modrinth SHA-512 hashes. Releases must list the exact target and platform. An unknown Fabric mod can be matched by ID when the downloaded metadata also agrees.

## Build from source

Use JDK 25. Set CLASSPATH to the official 26.3 client, its runtime libraries, Fabric Loader and the extracted OneConfig META-INF/jars/* dependencies. From the repository root, use an empty mod/out directory and run

    javac -proc:none -d mod/out mod/Hotswap.java mod/SwapScreen.java mod/Converter.java mod/Artwork.java
    jar cf Hotswap.jar -C mod/out . -C mod fabric.mod.json -C mod assets

The JAR contains only Hotswap classes and Fabric metadata.
