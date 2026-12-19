package hotswap;

import net.fabricmc.api.ClientModInitializer;
import net.minecraft.client.Minecraft;
import org.polyfrost.oneconfig.api.config.v1.Config;
import org.polyfrost.oneconfig.api.config.v1.annotations.*;

public final class Hotswap implements ClientModInitializer {
    static Settings settings;
    public void onInitializeClient(){settings=new Settings();}
    public static final class Settings extends Config {
        public Settings(){super("hotswap.json","Hotswap",Category.UTILITY);}
        @Button(title="Switch versions",description="Convert installed files in Minecraft.",text="Open Hotswap")
        public void open(){
            var client=Minecraft.getInstance();
            client.execute(()->client.gui.setScreen(new SwapScreen(client.gui.screen())));
        }
        @Switch(title="Animated sparkles") public boolean motion=true;
        @Switch(title="Sound effects") public boolean sounds=true;
        @Slider(title="Volume",min=0,max=100) public float volume=35;
        @Switch(title="Light mode") public boolean light=false;
        @Switch(title="Include beta releases") public boolean beta=false;
        @Switch(title="Include alpha releases and betas") public boolean alpha=false;
    }
}
