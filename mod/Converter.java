package hotswap;

import com.google.gson.*;
import java.io.*;
import java.net.*;
import java.net.http.*;
import java.nio.file.*;
import java.security.*;
import java.time.*;
import java.time.format.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.function.*;
import java.util.zip.*;
import static java.nio.file.LinkOption.NOFOLLOW_LINKS;

final class Converter {
    static final HttpClient HTTP=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(12)).build();
    static final String API="https://api.modrinth.com/v2/";
    static final List<String> CHANNELS=List.of("release","beta","alpha");
    static volatile List<String> versions=List.of("26.3","26.2","26.1","1.21.11","1.21.1","1.20.1");
    static volatile long refreshed;
    static void refresh(){
        if(System.currentTimeMillis()-refreshed<300000)return;
        refreshed=System.currentTimeMillis();
        CompletableFuture.runAsync(()->{
            try{
                var list=new LinkedHashSet<String>();
                for(var e:json("tag/game_version").getAsJsonArray()){
                    var v=e.getAsJsonObject();
                    if(str(v,"version_type").equals("release")&&str(v,"version").matches("[0-9.]+"))list.add(str(v,"version"));
                }
                list.addAll(versions);
                versions=List.copyOf(list);
            }catch(Exception ignored){refreshed=0;}
        });
    }
    static String str(JsonObject o,String k){return o.has(k)&&!o.get(k).isJsonNull()?o.get(k).getAsString():"";}
    static byte[] request(String url)throws Exception{
        for(int i=0;;i++){
            var req=HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(60))
                .header("User-Agent","xarhamax-droid/HotSwap/1.0.0-beta.2 (github.com/xarhamax-droid/HotSwap)").build();
            var r=HTTP.send(req,HttpResponse.BodyHandlers.ofByteArray());
            if(r.statusCode()==200)return r.body();
            if(r.statusCode()==404)throw new FileNotFoundException("No Modrinth match");
            if(i>=2||r.statusCode()!=429&&r.statusCode()<500)throw new IOException("HTTP "+r.statusCode());
            Thread.sleep(1000L*Math.min(60,r.headers().firstValueAsLong("Retry-After").orElse(2+i)));
        }
    }
    static JsonElement json(String path)throws Exception{
        return JsonParser.parseString(new String(request(API+path),java.nio.charset.StandardCharsets.UTF_8));
    }
    static String hash(byte[] data)throws Exception{
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-512").digest(data));
    }
    static String modId(Path file){
        try(var zip=new ZipFile(file.toFile());var in=zip.getInputStream(zip.getEntry("fabric.mod.json"))){
            return str(JsonParser.parseReader(new InputStreamReader(in,java.nio.charset.StandardCharsets.UTF_8)).getAsJsonObject(),"id");
        }catch(Exception ignored){return "";}
    }
    record Target(String folder,String game,String loader,int channel){
        String ext(){return folder.equals("mods")?".jar":".zip";}
        boolean accepts(JsonObject v){
            int rank=CHANNELS.indexOf(str(v,"version_type"));
            return rank>=0&&rank<=channel&&v.getAsJsonArray("game_versions").contains(new JsonPrimitive(game))
                &&(loader.equals("any")||v.getAsJsonArray("loaders").contains(new JsonPrimitive(loader)));
        }
    }
    static JsonObject artifact(JsonObject v,String ext){
        JsonObject found=null;
        for(var e:v.getAsJsonArray("files")){
            var f=e.getAsJsonObject();
            if(!str(f,"filename").toLowerCase(Locale.ROOT).endsWith(ext))continue;
            found=f;
            if(f.get("primary").getAsBoolean())break;
        }
        return found;
    }
    static List<Path> scan(Path folder,String ext)throws IOException{
        if(!Files.isDirectory(folder,NOFOLLOW_LINKS))return List.of();
        try(var files=Files.list(folder)){
            return files.filter(p->Files.isRegularFile(p,NOFOLLOW_LINKS)&&p.getFileName().toString().toLowerCase(Locale.ROOT).endsWith(ext)).sorted().toList();
        }
    }
    static final class Run {
        final Target target;
        final List<Path> inputs;
        final List<String> rows=new CopyOnWriteArrayList<>();
        final List<Path> retry=new CopyOnWriteArrayList<>();
        final Set<String> projects=new HashSet<>(),ids=new HashSet<>(),seen=new HashSet<>();
        final List<JsonObject> required=new ArrayList<>();
        volatile String status="Starting";
        volatile boolean done,cancel;
        volatile Path dir;
        volatile Thread worker;
        int saved;
        Run(Target t,List<Path> files){target=t;inputs=List.copyOf(files);}
        void stop(){cancel=true;if(worker!=null)worker.interrupt();}
        void start(Path root){
            worker=Thread.ofVirtual().start(()->{
                try{
                    Path parent=root.resolve(target.folder);
                    Files.createDirectories(parent);
                    dir=Files.createTempDirectory(parent,target.game+"-"+target.loader+"-"+LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss"))+"-");
                    rows.add("HotSwap  |  "+target.game+" / "+target.loader+" / "+CHANNELS.get(target.channel));
                    int i=0;
                    for(Path p:inputs){
                        if(cancel)break;
                        status=(++i)+" / "+inputs.size()+"  "+p.getFileName();
                        try{convert(p);}catch(Exception ex){
                            retry.add(p);
                            rows.add(p.getFileName()+"  |  "+(cancel?"Cancelled":ex.getMessage()));
                        }
                    }
                    for(var dep:required){
                        String id=str(dep,"version_id"),project=str(dep,"project_id");
                        if(!id.isEmpty()?!ids.contains(id):!projects.contains(project))
                            rows.add("Check required dependency: "+project+" "+id);
                    }
                    status=(cancel?"Cancelled. ":"Finished. ")+saved+" saved, "+retry.size()+" unresolved";
                    rows.add(status);
                    Thread.interrupted();
                    Files.write(dir.resolve("report.txt"),rows,StandardOpenOption.CREATE_NEW);
                }catch(Exception ex){status="Could not save: "+ex.getMessage();rows.add(status);}
                finally{done=true;}
            });
        }
        void convert(Path p)throws Exception{
            if(!Files.isRegularFile(p,NOFOLLOW_LINKS)||Files.size(p)>268435456)throw new IOException("Missing or over 256 MiB");
            byte[] data=Files.readAllBytes(p);
            String digest=hash(data);
            if(!seen.add(digest)){rows.add("Duplicate: "+p.getFileName());return;}
            JsonObject source=null;
            String project,local="";
            try{
                source=json("version_file/"+digest+"?algorithm=sha512").getAsJsonObject();
                project=str(source,"project_id");
            }catch(FileNotFoundException missing){
                local=target.folder.equals("mods")?modId(p):"";
                if(local.equals("hotswap")){
                    if(target.game.equals("26.3")&&target.loader.equals("fabric")&&net.fabricmc.loader.api.FabricLoader.getInstance().getModContainer("hotswap").orElseThrow().getOrigin().getPaths().contains(p.toAbsolutePath().normalize())){
                        Files.write(dir.resolve(p.getFileName()),data,StandardOpenOption.CREATE_NEW);saved++;rows.add("Kept "+p.getFileName());return;
                    }
                    throw new IOException("No verified Hotswap build for this target");
                }
                if(!local.matches("[a-z0-9_-]+"))throw missing;
                project=local;
            }
            var info=json("project/"+project).getAsJsonObject();
            String type=switch(target.folder){case "mods"->"mod";case "shaderpacks"->"shader";default->"resourcepack";};
            if(!str(info,"project_type").equals(type))throw new IOException("Different project type");
            project=str(info,"id");
            if(projects.contains(project)){rows.add("Already included: "+p.getFileName());return;}
            String name=p.getFileName().toString();
            JsonObject chosen=source;
            boolean copy=source!=null&&target.accepts(source);
            if(!copy){
                var choices=new ArrayList<JsonObject>();
                for(var e:json("project/"+project+"/version").getAsJsonArray()){
                    var v=e.getAsJsonObject();
                    if(target.accepts(v)&&artifact(v,target.ext())!=null)choices.add(v);
                }
                choices.sort(Comparator.comparingInt((JsonObject v)->CHANNELS.indexOf(str(v,"version_type")))
                    .thenComparing(v->str(v,"date_published"),Comparator.reverseOrder()));
                if(choices.isEmpty())throw new IOException("No eligible "+target.game+" / "+target.loader+" release for "+str(info,"title"));
                chosen=choices.getFirst();
                var f=artifact(chosen,target.ext());
                name=str(f,"filename");
                URI uri=URI.create(str(f,"url"));
                if(!"https".equals(uri.getScheme())||!"cdn.modrinth.com".equals(uri.getHost())||name.contains("/")||name.contains("\\")||name.contains(":"))throw new IOException("Invalid release file");
                data=request(uri.toString());
                if(!hash(data).equalsIgnoreCase(str(f.getAsJsonObject("hashes"),"sha512")))throw new IOException("Checksum mismatch");
            }
            if(cancel)throw new InterruptedException();
            Path tmp=Files.createTempFile(dir,"download-",".part");
            try{
                Files.write(tmp,data);
                if(!local.isEmpty()&&!local.equals(modId(tmp)))throw new IOException("Mod ID mismatch");
                Files.move(tmp,dir.resolve(name));
            }finally{Files.deleteIfExists(tmp);}
            saved++;
            projects.add(project);ids.add(str(chosen,"id"));
            rows.add((copy?"Kept ":"Updated ")+str(info,"title")+" | "+p.getFileName()+" -> "+name);
            if(chosen.has("dependencies"))for(var e:chosen.getAsJsonArray("dependencies"))
                if(str(e.getAsJsonObject(),"dependency_type").equals("required"))required.add(e.getAsJsonObject());
        }
    }
}
