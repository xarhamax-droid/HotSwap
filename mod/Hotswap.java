package hotswap;

import net.fabricmc.api.ClientModInitializer;
import org.polyfrost.oneconfig.api.config.v1.Config;
import org.polyfrost.oneconfig.api.config.v1.annotations.Button;

public final class Hotswap implements ClientModInitializer {
    private Settings settings;
    public void onInitializeClient() { settings = new Settings(); }

    public static final class Settings extends Config {
        public Settings() { super("hotswap.json", "Hotswap", Category.UTILITY); }

        @Button(title="Switch versions", description="Open the local converter in your browser and import installed files.", text="Open Hotswap")
        public void open() {
            try {
                String url = Bridge.start();
                String os = System.getProperty("os.name");
                if (os.startsWith("Windows"))
                    new ProcessBuilder("rundll32.exe","url.dll,FileProtocolHandler",url).start();
                else new ProcessBuilder(os.startsWith("Mac")?"open":"xdg-open",url).start();
            } catch (Exception e) {
                System.err.println("Hotswap could not open the converter: "+e.getMessage());
            }
        }
    }
}
