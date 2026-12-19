package hotswap;

import java.nio.file.*;
import java.util.*;
import java.io.IOException;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.components.EditBox;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.network.chat.Component;
import static hotswap.Converter.*;

final class SwapScreen extends Screen {
    static final Path GAME=FabricLoader.getInstance().getGameDir(), ROOT=GAME.resolve("HotSwap");
    static final String[] folders={"mods","resourcepacks","shaderpacks"};
    static final String[] labels={"Mods","Packs","Shaders"};
    static final String[][] loaders={{"fabric","neoforge","forge","quilt"},{"any"},{"iris","optifine","any"}};
    static class Session {
        String name="";
        String game=PREF.get("game","26.3");
        Session(){loader=Math.clamp(PREF.getInt("loader",0),0,loaders[0].length-1);}
        int cat,loader;
        Set<Path> excluded=new HashSet<>(),undo=new HashSet<>();
        Run run;
        String platform(){return loaders[cat][loader];}
    }
    static final java.util.prefs.Preferences PREF=java.util.prefs.Preferences.userRoot().node("hotswap/fabric");
    static final List<Session> tabs=new ArrayList<>(List.of(new Session()));
    static int current;
    Session tab=tabs.get(current);
    final Screen previous;
    EditBox search;
    List<Path> files=List.of(),history=List.of();
    List<String> report=List.of();
    int offset,max,ink,pink,panel,accent,bg;
    String page="files",notice="";
    record Hit(int x,int y,int w,int h,Runnable action){}
    final List<Hit> hits=new ArrayList<>();
    SwapScreen(Screen previous){super(Component.literal("Hotswap"));this.previous=previous;}
    protected void init(){
        search=addRenderableWidget(new EditBox(font,10,59,width-20,16,Component.literal("Filter")));
        search.setResponder(s->offset=0);
        refresh();
        scanFiles();
        show(tab.run==null?"files":"run");
    }
    void scanFiles(){
        try{files=scan(GAME.resolve(folders[tab.cat]),tab.cat==0?".jar":".zip");notice="";}
        catch(IOException e){files=List.of();notice=e.getMessage();}
    }
    void show(String next){
        page=next;offset=0;search.setValue("");search.setHint(Component.literal("Search "+next));
        if(next.equals("history")){
            history=List.of();
            if(Files.isDirectory(ROOT))try(var paths=Files.walk(ROOT,3)){
                history=paths.filter(p->p.endsWith("report.txt")&&Files.isRegularFile(p,LinkOption.NOFOLLOW_LINKS))
                    .sorted(Comparator.comparingLong((Path p)->p.toFile().lastModified()).reversed()).toList();
            }catch(IOException e){notice=e.getMessage();}
        }
    }
    void switchTo(int n){current=n;tab=tabs.get(n);scanFiles();show(tab.run==null?"files":"run");}
    List<Path> selected(){return files.stream().filter(p->!tab.excluded.contains(p)).toList();}
    void convert(List<Path> inputs){
        if(inputs.isEmpty()||busy())return;
        var config=Hotswap.settings;
        PREF.put("game",tab.game);if(tab.cat==0)PREF.putInt("loader",tab.loader);
        tab.run=new Run(new Target(folders[tab.cat],tab.game,tab.platform(),config.alpha?2:config.beta?1:0),inputs);
        tab.run.start(ROOT);show("run");
    }
    boolean busy(){return tab.run!=null&&!tab.run.done;}
    void label(GuiGraphicsExtractor g,String text,int x,int y,int w,int color){
        g.text(font,font.plainSubstrByWidth(text,Math.max(0,w)),x,y,color,false);
    }
    void button(GuiGraphicsExtractor g,int x,int y,int w,String text,boolean on,Runnable action){
        int mx=(int)minecraft.mouseHandler.getScaledXPos(minecraft.getWindow());
        int my=(int)minecraft.mouseHandler.getScaledYPos(minecraft.getWindow());
        boolean hover=mx>=x&&mx<x+w&&my>=y&&my<y+17;
        g.fill(x,y,x+w,y+17,on?pink:hover?accent:0xff54435d);
        g.fill(x+1,y+1,x+w-1,y+16,on?accent:panel);
        label(g,text,x+4,y+5,w-7,on?0xff201329:ink);
        hits.add(new Hit(x,y,w,17,action));
    }
    @Override public void extractRenderState(GuiGraphicsExtractor g,int mx,int my,float delta){
        hits.clear();
        boolean light=Hotswap.settings.light;
        bg=light?0xfff7f1fc:0xff100c15;panel=light?0xffefe6fa:0xff261e2d;
        ink=light?0xff20112e:0xfff6eaff;pink=light?0xff923363:0xffff91c8;accent=0xffc59af8;
        g.fill(0,0,width,height,bg);
        if(Hotswap.settings.motion)for(int i=0;i<width/6;i++){
            int x=(i*97)%width,y=(int)((i*51+System.currentTimeMillis()/130)%height);
            g.fill(x,y,x+1,y+1,0x559f75c0);
        }
        g.fill(0,0,width,2,pink);
        label(g,"HotSwap",10,13,55,pink);
        button(g,64,8,72,tab.name.isEmpty()?"Instance "+(current+1):tab.name,false,()->switchTo((current+1)%tabs.size()));
        button(g,139,8,18,"+",false,()->{tabs.add(new Session());switchTo(tabs.size()-1);});
        button(g,160,8,18,"-",false,()->{if(tabs.size()>1&&!busy()){tabs.remove(current);switchTo(0);}});
        button(g,181,8,23,"...",false,()->{show("rename");search.setValue(tab.name);setFocused(search);});
        button(g,width-103,8,60,"History",page.equals("history"),()->show("history"));
        button(g,width-40,8,30,"Esc",false,this::onClose);
        int w=(width-32)/5;
        for(int i=0;i<3;i++){
            int n=i;
            button(g,10+i*(w+3),33,w,labels[i],tab.cat==i,()->{
                if(busy()){show("run");return;}
                if(tab.cat!=n){tab.cat=n;tab.loader=0;tab.run=null;}
                scanFiles();show("files");
            });
        }
        button(g,10+3*(w+3),33,w,tab.game,page.equals("versions"),()->{if(!busy()){refresh();show("versions");}});
        button(g,10+4*(w+3),33,w,tab.platform(),false,()->{if(!busy()){
            tab.loader=(tab.loader+1)%loaders[tab.cat].length;tab.run=null;show("files");}});
        List<Path> visibleFiles=new ArrayList<>();List<String> names=new ArrayList<>();
        List<Runnable> actions=new ArrayList<>();
        String query=search.getValue().toLowerCase(Locale.ROOT);
        List<?> items=switch(page){
            case "rename"->List.of();case "versions"->versions;case "history"->history;case "report"->report;
            case "run"->tab.run.rows;default->files;
        };
        int cols=page.equals("files")&&width>=460?2:1;
        int cell=(width-20)/cols;
        for(Object item:items){
            String text=item.toString();Runnable action=()->{};
            if(page.equals("files")){
                Path file=(Path)item;
                text=(tab.excluded.contains(file)?"[ ] ":"[+] ")+file.getFileName();
                action=()->{if(!tab.excluded.add(file))tab.excluded.remove(file);};
            }else if(page.equals("versions")){
                action=()->{tab.game=item.toString();tab.run=null;show("files");};
            }else if(page.equals("history")){
                Path file=(Path)item;text=ROOT.relativize(file.getParent()).toString();
                action=()->{try{report=Files.readAllLines(file);show("report");}catch(IOException e){notice=e.getMessage();}};
            }
            if(item instanceof Path f&&page.equals("files")){
                var entry=Artwork.cache.get(f);
                if(!(text+" "+(entry==null?"":entry.title())).toLowerCase(Locale.ROOT).contains(query))continue;
                visibleFiles.add(f);
            }else if(!text.toLowerCase(Locale.ROOT).contains(query))continue;
            if(page.equals("report")||page.equals("run")){
                while(font.width(text)>cell-28){
                    String part=font.plainSubstrByWidth(text,cell-28);
                    if(part.isEmpty())break;
                    names.add(part);actions.add(action);text=text.substring(part.length());
                }
            }
            names.add(text);actions.add(action);
        }
        int step=page.equals("files")?26:19;int visible=Math.max(1,(height-126)/step);
        max=Math.max(0,(names.size()+cols-1)/cols-visible);offset=Math.min(offset,max);
        for(int i=0;i<visible*cols&&i+offset*cols<names.size();i++){
            int k=i+offset*cols;
            int x=10+i%cols*cell,y=81+i/cols*step;
            if(page.equals("files")){
                Path f=visibleFiles.get(k);var a=Artwork.get(f);
                boolean active=!tab.excluded.contains(f);
                g.fill(x,y,x+cell-3,y+24,panel);
                g.fill(x,y,x+2,y+24,active?pink:0xff514157);
                if(a.icon()!=null)g.blit(net.minecraft.client.renderer.RenderPipelines.GUI_TEXTURED,a.icon(),x+4,y+2,0f,0f,20,20,20,20);
                label(g,a.title()+"  "+a.version(),x+28,y+3,cell-34,active?ink:0xff98879d);
                label(g,f.getFileName().toString(),x+28,y+13,cell-34,active?pink:0xff98879d);
                hits.add(new Hit(x,y,cell-3,24,actions.get(k)));
            }else if(page.equals("run")||page.equals("report")){
                String line=names.get(k);
                Artwork.Entry icon=null;
                if(line.contains(" | "))for(var entry:Artwork.cache.entrySet()){
                    if(line.contains(entry.getKey().getFileName().toString())){icon=entry.getValue();break;}
                }
                g.fill(x,y,x+cell-2,y+17,panel);
                if(icon!=null&&icon.icon()!=null){
                    g.blit(net.minecraft.client.renderer.RenderPipelines.GUI_TEXTURED,icon.icon(),x+2,y+1,0f,0f,15,15,15,15);
                    x+=17;
                }
                label(g,line,x+3,y+5,cell-8,ink);
            }else button(g,x,y,cell-2,names.get(k),false,actions.get(k));
        }
        if(!page.equals("rename")&&names.isEmpty())label(g,"No matches in "+page,12,86,width-24,pink);
        if(max>0){int y=81+(visible*step-10)*offset/max;g.fill(width-8,y,width-6,y+10,pink);}
        int bottom=height-24;
        String status=notice;
        if(page.equals("files")){
            var selection=selected();
            if(status.isBlank())status=selection.size()+" / "+files.size()+" selected  •  "+folders[tab.cat];
            button(g,10,bottom,46,"Scan",false,this::scanFiles);
            button(g,59,bottom,50,"Clear",false,()->{tab.undo=new HashSet<>(tab.excluded);tab.excluded.addAll(files);});
            button(g,112,bottom,48,"Undo",false,()->tab.excluded=new HashSet<>(tab.undo));
            button(g,width-98,bottom,88,"Convert files",true,()->convert(selection));
        }else{
            button(g,10,bottom,65,"Back",false,()->show(busy()?"run":"files"));
            if(page.equals("rename")){
                status="Type an instance name above";
                button(g,width-85,bottom,75,"Save",true,this::rename);
            }else if(page.equals("run")){
                Run r=tab.run;
                status=r.status;
                if(busy()){
                    int progress=(width-20)*Math.max(0,r.rows.size()-1)/Math.max(1,r.inputs.size());
                    g.fill(10,bottom-3,10+Math.min(width-20,progress),bottom-2,accent);
                }
                if(busy())button(g,width-80,bottom,70,"Cancel",false,r::stop);
                else if(!r.retry.isEmpty())button(g,width-114,bottom,104,"Retry unresolved",true,()->convert(r.retry));
                if(r.dir!=null)button(g,79,bottom,96,"Open folder",false,()->open(r.dir));
            }else if(tab.run!=null)button(g,width-90,bottom,80,"Results",false,()->show("run"));
        }
        label(g,status,10,bottom-12,width-20,pink);
        super.extractRenderState(g,mx,my,delta);
    }
    void open(Path path){
        String os=System.getProperty("os.name");
        try{new ProcessBuilder(os.startsWith("Windows")?"explorer.exe":os.startsWith("Mac")?"open":"xdg-open",path.toAbsolutePath().toString()).start();}
        catch(IOException e){notice=path.toString();}
    }
    public boolean mouseClicked(MouseButtonEvent e,boolean twice){
        if(e.button()==0)for(Hit h:hits)if(e.x()>=h.x&&e.x()<h.x+h.w&&e.y()>=h.y&&e.y()<h.y+h.h){
            if(Hotswap.settings.sounds)minecraft.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.UI_BUTTON_CLICK.value(),1f,Hotswap.settings.volume/100f));
            setFocused(null);h.action.run();return true;
        }
        return super.mouseClicked(e,twice);
    }
    public boolean mouseScrolled(double x,double y,double dx,double dy){offset=Math.clamp(offset-(int)Math.signum(dy)*3,0,max);return true;}
    void rename(){tab.name=search.getValue().strip();show(busy()?"run":"files");}
    public boolean keyPressed(net.minecraft.client.input.KeyEvent e){
        if(e.key()==13||e.key()==257){
            if(page.equals("rename")){rename();return true;}
            if(page.equals("files")&&e.hasControlDown()){convert(selected());return true;}
        }
        if(e.hasControlDown()&&page.equals("files")&&(e.key()==90||e.key()==122)){
            tab.excluded=new HashSet<>(tab.undo);return true;
        }
        return super.keyPressed(e);
    }
    public void onClose(){minecraft.gui.setScreen(previous);}
}
