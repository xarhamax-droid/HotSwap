# Hotswap for Fabric 26.3

[Download the beta JAR](https://github.com/xarhamax-droid/HotSwap/raw/main/mod/Hotswap-26.3-fabric-beta1.jar)

Use Java 25, Fabric Loader 0.19.5 or newer, and [OneConfig 1.12.1 for 26.3](https://modrinth.com/mod/oneconfig) with Fabric API, Fabric Language Kotlin and PolyCompose. Put the JAR in mods and launch Minecraft.

Open OneConfig with Right Shift, select Hotswap and click **Open Hotswap**. The bundled converter opens in your default browser. Keep Minecraft running. Pick a category and click **Import installed** or choose files manually. Import reads top-level JARs in mods and ZIPs in resourcepacks or shaderpacks. Use smaller manual batches above 600 MB or 1,200 files. Download the converted ZIP and test it in a separate instance.

The interface uses Default with light and dark modes. The server listens on loopback until Minecraft exits. Keep the launch URL private because it authorizes pack imports. Matching uses the web edition’s Modrinth requests. Original files are never replaced.

Beta testing covered compilation and the local browser interface. In-game startup and installed imports still need verification.

## Build

From the repository root with JDK 25 and Node installed, extract META-INF/jars from OneConfig 1.12.1 for Fabric 26.3. Start with an empty mod/out directory. On Windows use a semicolon as the classpath separator.

```sh
javac -proc:none -cp 'META-INF/jars/*:fabric-loader.jar' -d mod/out mod/*.java
curl -fsSL https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js -o jszip.min.js
node mod/build.cjs jszip.min.js
jar cf Hotswap.jar -C mod/out .
```

Includes [JSZip 3.10.1](https://github.com/Stuk/jszip/blob/v3.10.1/LICENSE.markdown) under the MIT license. Font and icon licenses are bundled.
