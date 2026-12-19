package hotswap;

import java.nio.file.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.zip.ZipFile;
import com.google.gson.JsonParser;
import com.mojang.blaze3d.platform.NativeImage;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.texture.DynamicTexture;
import net.minecraft.resources.Identifier;

final class Artwork {
    record Entry(String title,String version,Identifier icon){}
    static final Map<Path,Entry> cache=new ConcurrentHashMap<>();
    static final ExecutorService jobs=Executors.newFixedThreadPool(2,Thread.ofVirtual().factory());
    static Entry get(Path file){
        return cache.computeIfAbsent(file,p->{
            jobs.submit(()->read(p));
            return new Entry(p.getFileName().toString(),"",null);
        });
    }
    static void read(Path file){
        String name=file.getFileName().toString(),version="",icon="pack.png";
        byte[] bytes=null;
        try(var zip=new ZipFile(file.toFile())){
            var meta=zip.getEntry("fabric.mod.json");
            if(meta!=null&&meta.getSize()<262144){
                try(var input=zip.getInputStream(meta)){
                    var obj=JsonParser.parseString(new String(input.readNBytes(262144),java.nio.charset.StandardCharsets.UTF_8)).getAsJsonObject();
                    if(obj.has("name"))name=obj.get("name").getAsString();
                    version=Converter.str(obj,"version");
                    if(obj.has("icon"))icon=obj.get("icon").getAsString();
                }
            }
            var entry=zip.getEntry(icon);
            if(entry!=null&&entry.getSize()<1048576)try(var in=zip.getInputStream(entry)){bytes=in.readNBytes(1048576);}
        }catch(Exception ignored){}
        cache.put(file,new Entry(name,version,null));
        try{
            if(bytes==null&&Files.size(file)<134217728){
                var src=Converter.json("version_file/"+Converter.hash(Files.readAllBytes(file))+"?algorithm=sha512").getAsJsonObject();
                var info=Converter.json("project/"+Converter.str(src,"project_id")).getAsJsonObject();
                name=Converter.str(info,"title");version=Converter.str(src,"version_number");
                String url=Converter.str(info,"icon_url");
                if(url.startsWith("https://cdn.modrinth.com/"))bytes=Converter.request(url);
            }
            if(bytes==null||bytes.length<24||bytes.length>1048576)return;
            var head=java.nio.ByteBuffer.wrap(bytes);
            if(head.getInt()!=0x89504e47||head.getInt(16)<=0||head.getInt(20)<=0||head.getInt(16)>1024||head.getInt(20)>1024)return;
            var image=NativeImage.read(bytes);
            var id=Identifier.fromNamespaceAndPath("hotswap","icon/"+UUID.randomUUID());
            Entry result=new Entry(name,version,id);
            Minecraft.getInstance().execute(()->{
                Minecraft.getInstance().getTextureManager().register(id,new DynamicTexture(()->"HotSwap",image));
                cache.put(file,result);
            });
        }catch(Exception ignored){}
    }
}
