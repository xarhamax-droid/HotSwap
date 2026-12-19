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
        int cat,loader;int[] platforms=new int[3];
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
    boolean completionPlayed;
    String page="files",notice="";
    record Hit(int x,int y,int w,int h,Runnable action){}
    final List<Hit> hits=new ArrayList<>();
    SwapScreen(Screen previous){super(Component.literal("Hotswap"));this.previous=previous;}
    protected void init(){
        search=addRenderableWidget(new EditBox(font,10,59,width-20,16,Component.literal("Filter")));
        search.setBordered(false);search.setResponder(s->offset=0);
        refresh();
        scanFiles();
        show(tab.run==null?"files":"run");
    }
    void scanFiles(){
        try{files=scan(GAME.resolve(folders[tab.cat]),tab.cat==0?".jar":".zip");notice="";}
        catch(IOException e){files=List.of();notice=e.getMessage();}
    }
    void show(String next){
        entered=System.currentTimeMillis();page=next;offset=0;search.visible=!next.equals("options");search.setValue("");search.setHint(Component.literal(next.equals("run")?"Search results":next.equals("rename")?"Instance name":"Search "+next));
        if(next.equals("history")){
            history=List.of();
            if(Files.isDirectory(ROOT))try(var paths=Files.walk(ROOT,3)){
                history=paths.filter(p->p.endsWith("report.txt")&&p.toFile().lastModified()>PREF.getLong("historySince",0)&&Files.isRegularFile(p,LinkOption.NOFOLLOW_LINKS))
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
        completionPlayed=false;tab.run=new Run(new Target(folders[tab.cat],tab.game,tab.platform(),config.alpha?2:config.beta?1:0),inputs);
        tab.run.start(ROOT);show("run");
    }
    boolean busy(){return tab.run!=null&&!tab.run.done;}
    static final net.minecraft.network.chat.FontDescription FACE=new net.minecraft.network.chat.FontDescription.Resource(net.minecraft.resources.Identifier.fromNamespaceAndPath("hotswap","ui"));
    int mouseX,mouseY,muted,border,rail,left,space;
    long entered;
    final Map<Integer,Long> hovered=new HashMap<>();
    String[] symbols={"blocks","layers","sun","refresh","settings"};
    void label(GuiGraphicsExtractor g,String text,int x,int y,int w,int color){
        if(w<4)return;
        var styled=Component.literal(text).withStyle(s->s.withFont(FACE));
        int length=font.width(styled);
        if(length>w&&length<=w*1.45){
            float scale=(float)w/length;
            g.pose().pushMatrix();g.pose().translate(x,y+1).scale(scale);
            g.text(font,styled,0,0,color,false);
            g.pose().popMatrix();
        }else if(length>w){
            var cut=font.substrByWidth(styled,w-7);
            g.text(font,net.minecraft.locale.Language.getInstance().getVisualOrder(cut),x,y,color,false);
            if(w>12)g.text(font,"…",x+w-7,y,color,false);
        }else g.text(font,styled,x,y,color,false);
    }
    void icon(GuiGraphicsExtractor g,String key,int x,int y,int size,int color){
        g.blit(net.minecraft.client.renderer.RenderPipelines.GUI_TEXTURED,net.minecraft.resources.Identifier.fromNamespaceAndPath("hotswap","textures/"+key+".png"),x,y,0f,0f,size,size,size,size,color);
    }
    boolean over(int x,int y,int w,int h){return mouseX>=x&&mouseX<x+w&&mouseY>=y&&mouseY<y+h;}
    void tile(GuiGraphicsExtractor g,int x,int y,int w,int h,boolean on){
        boolean focus=over(x,y,w,h);
        int key=x*65536+y;
        if(!focus)hovered.remove(key);
        long age=focus?System.currentTimeMillis()-hovered.computeIfAbsent(key,k->System.currentTimeMillis()):0;
        g.fillGradient(x,y,x+w,y+h,on||focus?accent:border,on||focus?pink:border);
        g.fill(x+1,y+1,x+w-1,y+h-1,on?(Hotswap.settings.light?0xffe6d7f2:0xff47304f):panel);
        if(focus)g.fill(x+1,y+1,x+w-1,y+h-1,((Hotswap.settings.motion?(int)Math.min(32,age/4):32)<<24)|0xbf8ade);
    }
    void button(GuiGraphicsExtractor g,int x,int y,int w,String text,boolean on,Runnable action){
        tile(g,x,y,w,17,on);
        if(text.equals("...")){for(int i=0;i<3;i++)g.fill(x+4+i*4,y+8,x+6+i*4,y+10,ink);text="";}
        int split=text.indexOf('|');if(split>=0&&!Set.of("blocks","plus","sun","moon","settings","refresh","folder","edit","trash","arrow","sound","shield","check").contains(text.substring(0,split)))split=-1;
        if(split>=0){icon(g,text.substring(0,split),x+4,y+3,10,ink);text=text.substring(split+1);}
        int pad=split>=0?17:5;
        label(g,text,x+pad,y+4,w-pad-2,ink);
        hits.add(new Hit(x,y,w,17,action));
    }
    void section(GuiGraphicsExtractor g,int x,int y,int w,String glyph,String title){
        g.fill(x,y,x+w,y+19,panel);
        g.fill(x,y,x+20,y+19,glyph.equals("folder")?0x55e06dac:0x55a979db);
        icon(g,glyph,x+5,y+4,11,ink);
        label(g,title,x+25,y+5,w-28,ink);
    }
    void category(int n){
        if(busy()){show("run");return;}
        if(tab.cat!=n){tab.platforms[tab.cat]=tab.loader;tab.cat=n;tab.loader=tab.platforms[n];tab.run=null;}
        scanFiles();show("files");
    }
    void railItem(GuiGraphicsExtractor g,int n,String text,int y,boolean active,Runnable action){
        if(active||over(0,y,rail,29))g.fill(0,y,rail,y+29,Hotswap.settings.light?0xffe6d7f2:0xff181223);
        if(active)g.fill(0,y,2,y+29,pink);
        icon(g,symbols[n],rail/2-5,y+3,10,active?ink:muted);
        label(g,text,Math.max(2,(rail-text.length()*6)/2),y+16,rail-2,active?ink:muted);
        hits.add(new Hit(0,y,rail,29,action));
    }
    void options(GuiGraphicsExtractor g,int y){
        var s=Hotswap.settings;
        int w=(space-5)/2;
        button(g,left,y,w,"refresh|Animations",s.motion,()->s.motion=!s.motion);
        button(g,left+w+5,y,w,"sound|Sounds",s.sounds,()->s.sounds=!s.sounds);
        button(g,left,y+21,w,"sun|Light mode",s.light,()->s.light=!s.light);
        button(g,left+w+5,y+21,w,"sound|Volume "+(int)s.volume+"%",false,()->s.volume=s.volume>=100?0:Math.min(100,s.volume+5));
        button(g,left,y+42,space,"shield|"+(s.alpha?"Stable + beta + alpha":s.beta?"Stable + beta":"Stable only"),false,()->{
            if(s.alpha){s.alpha=false;s.beta=false;}else if(s.beta)s.alpha=true;else s.beta=true;
        });
        button(g,left,y+63,w,"refresh|Reset settings",false,()->{s.light=s.beta=s.alpha=false;s.motion=s.sounds=true;s.volume=35;});
        button(g,left+w+5,y+63,w,"check|Done",true,()->show(busy()?"run":"files"));
    }
    @Override public void extractRenderState(GuiGraphicsExtractor g,int mx,int my,float delta){
        hits.clear();mouseX=mx;mouseY=my;
        boolean light=Hotswap.settings.light;
        bg=light?0xfff7f1fc:0xff080509;panel=light?0xfff9f5fc:0xff221c27;
        ink=light?0xff20112e:0xffebe6f6;pink=light?0xffaa3577:0xffe06dac;accent=light?0xff8955bb:0xffb08be6;
        muted=light?0xff665477:0xffa198bc;border=light?0xffd5c7de:0xff382b40;
        rail=Math.clamp(width/18,48,62);left=rail+9;space=width-left-9;
        long now=System.currentTimeMillis();
        g.fillGradient(0,0,width,height,bg,light?0xffefe6fa:0xff160e17);
        g.fill(0,0,rail,height,light?0xffede6f4:0xff231e2a);
        int ry=(height-151)/2;
        for(int i=0;i<3;i++){int n=i;railItem(g,i,labels[i],ry+29*i,tab.cat==i&&page.equals("files"),()->category(n));}
        g.fill(10,ry+89,rail-10,ry+90,bg);
        railItem(g,3,"History",ry+93,page.equals("history"),()->show("history"));
        railItem(g,4,"Options",ry+122,page.equals("options"),()->show("options"));
        boolean narrow=width<510;
        icon(g,"logo",left,9,19,-1);
        g.pose().pushMatrix();g.pose().translate(left+22,6).scale(1.65f);
        label(g,"Hotswap",1,1,59,pink);label(g,"Hotswap",0,0,59,ink);g.pose().popMatrix();
        g.pose().pushMatrix();g.pose().translate(left+23,23).scale(.55f);
        if(width>=370)label(g,"Switch versions. Keep playing.",0,0,184,muted);g.pose().popMatrix();
        int end=width-53,tx=left+(width<370?101:132);
        int plus=width<430?18:90;
        int room=Math.max(1,(end-tx-plus-20)/75);
        int start=Math.max(0,current-room+1);
        for(int i=start;i<tabs.size()&&i<start+room;i++){
            int n=i;Session t=tabs.get(i);
            int tw=Math.min(72,Math.max(35,end-tx-plus-23));
            button(g,tx,10,tw,"blocks|"+(t.name.isEmpty()?(n==0?"My Mods":"Instance "+(n+1)):t.name),n==current,()->switchTo(n));
            tx+=tw+2;
        }
        button(g,tx,10,19,"...",false,()->show("instances"));
        button(g,tx+22,10,plus,plus==18?"plus|":"plus|New instance",false,()->{tabs.add(new Session());switchTo(tabs.size()-1);});
        button(g,end+3,10,18,light?"moon|":"sun|",false,()->Hotswap.settings.light=!light);
        button(g,end+24,10,18,"settings|",false,()->show("options"));
        boolean home=page.equals("files");
        int top=36;
        if(home){
            int half=(space-5)/2,right=left+half+5;
            section(g,left,top,half,"settings",narrow?"Target version":"Target version & compatibility");
            section(g,right,top,half,"folder","Installed files");
            g.fill(left,56,left+half,93,panel);g.fill(right,56,right+half,93,panel);
            int field=(half-12)/2;
            label(g,narrow?"Version":"Minecraft version",left+4,59,field,muted);
            label(g,tab.cat==2?"Platform":"Mod loader",left+8+field,59,field,muted);
            button(g,left+4,72,field,tab.game,false,()->{refresh();show("versions");});
            button(g,left+field+8,72,field,tab.platform(),false,()->show("loaders"));
            for(int n=0;n<2;n++)icon(g,"chevron",left+field-7+(field+4)*n,77,7,pink);
            label(g,"./"+folders[tab.cat]+"    "+files.size()+" files",right+5,59,half-8,muted);
            button(g,right+4,72,field,"refresh|Scan",true,this::scanFiles);
            button(g,right+field+8,72,field,"folder|Open",false,()->open(GAME.resolve(folders[tab.cat])));
            top=98;
        }
        if(page.equals("options")){options(g,top+6);return;}
        if(page.equals("history")){
            button(g,left,top,space,"trash|Clear history (keep saved folders)",false,()->{PREF.putLong("historySince",System.currentTimeMillis());show("history");});
            top+=21;
        }
        if(page.equals("instances")){
            button(g,left,top,space/2-2,"edit|Rename",false,()->{show("rename");search.setValue(tab.name);setFocused(search);});
            button(g,left+space/2+2,top,space/2-2,"trash|Close instance",false,()->{if(tabs.size()>1&&!busy()){tabs.remove(current);switchTo(0);}});
            top+=21;
        }
        int sw=home?Math.max(59,space-210):space;
        g.fill(left,top,left+space,top+19,panel);
        if(home){
            icon(g,"folder",left+4,top+4,11,pink);
            label(g,"Selected files",left+18,top+5,83,ink);
            button(g,width-107,top+1,54,"Clear all",false,()->{tab.undo=new HashSet<>(tab.excluded);tab.excluded.addAll(files);});
            button(g,width-50,top+1,41,"Undo",false,()->tab.excluded=new HashSet<>(tab.undo));
        }
        int sx=home?left+103:left;
        g.fill(sx,top+1,sx+sw,top+18,bg);
        search.setX(sx+4);search.setY(top+5);search.setWidth(sw-8);search.setTextColor(ink);
        top+=22;
        if(Hotswap.settings.motion)top+=(int)(5*Math.exp(-(now-entered)/75.0));

        List<Path> visibleFiles=new ArrayList<>();List<String> names=new ArrayList<>();
        List<Runnable> actions=new ArrayList<>();
        String query=search.getValue().toLowerCase(Locale.ROOT);
        List<?> items=switch(page){
            case "instances"->tabs;case "loaders"->List.of(loaders[tab.cat]);case "rename"->List.of();case "versions"->versions;case "history"->history;case "report"->report;
            case "run"->tab.run.rows;default->files;
        };
        int cols=page.equals("files")&&width>=460?2:1;
        int cell=space/cols;
        for(Object item:items){
            String text=item.toString();Runnable action=()->{};
            if(item instanceof Session session){
                int idx=tabs.indexOf(session);
                text=session.name.isEmpty()?"Instance "+(idx+1):session.name;
                action=()->switchTo(idx);
            }else if(page.equals("loaders")){
                action=()->{tab.loader=List.of(loaders[tab.cat]).indexOf(item);tab.run=null;show("files");};
            }else if(page.equals("files")){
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
                while(text.length()>Math.max(1,(cell-28)/7)){
                    String part=text.substring(0,Math.min(text.length(),Math.max(1,(cell-28)/7)));
                    if(part.isEmpty())break;
                    names.add(part);actions.add(action);text=text.substring(part.length());
                }
            }
            names.add(text);actions.add(action);
        }
        int step=home?Math.clamp(height/12,26,38):19;int visible=Math.max(1,(height-top-38)/step);
        max=Math.max(0,(names.size()+cols-1)/cols-visible);offset=Math.min(offset,max);
        for(int i=0;i<visible*cols&&i+offset*cols<names.size();i++){
            int k=i+offset*cols;
            int x=left+i%cols*cell,y=top+i/cols*step;
            if(page.equals("files")){
                Path f=visibleFiles.get(k);var a=Artwork.get(f);
                boolean active=!tab.excluded.contains(f);
                int size=step-4;
                tile(g,x,y,cell-3,step-2,false);
                if(a.icon()!=null)g.blit(net.minecraft.client.renderer.RenderPipelines.GUI_TEXTURED,a.icon(),x+1,y+1,0f,0f,size,size,size,size);
                else icon(g,"blocks",x+5,y+5,size-8,muted);
                label(g,a.title()+"  "+a.version(),x+step,y+step/2-11,cell-step-6,active?ink:muted);
                label(g,f.getFileName().toString(),x+step,y+step/2,cell-step-6,muted);
                if(!active)g.fill(x,y,x+cell-3,y+step-2,0x77000000);
                hits.add(new Hit(x,y,cell-3,step-2,actions.get(k)));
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
        if(!page.equals("rename")&&names.isEmpty())label(g,"No matches in "+page,left,top+4,space,pink);
        if(max>0){int y=top+(visible*step-10)*offset/max;g.fill(width-8,y,width-6,y+10,pink);}
        int bottom=height-24;
        String status=notice;
        if(page.equals("files")){
            var selection=selected();
            if(status.isBlank())status=selection.size()+" / "+files.size()+" selected  •  "+folders[tab.cat];
            button(g,width-114,bottom,104,"arrow|Convert files",true,()->convert(selection));
        }else{
            button(g,left,bottom,54,"Back",false,()->show(busy()?"run":"files"));
            if(page.equals("rename")){
                status="Type an instance name above";
                button(g,width-85,bottom,75,"Save",true,this::rename);
            }else if(page.equals("run")){
                Run r=tab.run;
                if(r.done&&!completionPlayed){
                    completionPlayed=true;
                    if(Hotswap.settings.sounds)minecraft.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.UI_BUTTON_CLICK.value(),1.45f,Hotswap.settings.volume/100f));
                }
                status=r.status;
                if(busy()){
                    int progress=(width-20)*Math.max(0,r.rows.size()-1)/Math.max(1,r.inputs.size());
                    g.fill(left,bottom-3,left+Math.min(space,progress),bottom-2,accent);
                }
                if(busy())button(g,width-80,bottom,70,"Cancel",false,r::stop);
                else if(!r.retry.isEmpty())button(g,width-98,bottom,88,"Retry failed",true,()->convert(r.retry));
                if(r.dir!=null)button(g,left+57,bottom,78,"Open folder",false,()->open(r.dir));
            }else if(tab.run!=null)button(g,width-90,bottom,80,"Results",false,()->show("run"));
        }
        label(g,status,left,bottom-11,space,pink);
        if(home){icon(g,"modrinth",left,bottom+3,11,pink);label(g,"Powered by Modrinth",left+14,bottom+5,space-126,muted);}
        if(Hotswap.settings.motion){
            for(int i=0;i<width/4;i++){
                int px=(int)((i*103L+Math.sin(now/2200.0+i)*9+width)%width);
                int py=(int)((i*47L+now/(65+i%49))%height);
                int alpha=(int)(32+30*Math.sin(now/840.0+i));
                g.fill(px,py,px+1,py+1,(alpha<<24)|(ink&0xffffff));
            }
        }
        if(busy()&&page.equals("run")){
            var r=tab.run;
            int n=Hotswap.settings.motion?(int)((now-entered)/1600%r.inputs.size()):0;
            var a=Artwork.get(r.inputs.get(n));
            int cy=height/2+(Hotswap.settings.motion?(int)(Math.sin(now/280.0)*3):0);
            g.fill(left,top,width,bottom-14,bg);
            if(a.icon()!=null)g.blit(net.minecraft.client.renderer.RenderPipelines.GUI_TEXTURED,a.icon(),left+space/2-15,cy-36,0f,0f,30,30,30,30);
            int tw2=Math.min(space-20,a.title().length()*6);label(g,a.title(),left+(space-tw2)/2,cy,tw2,ink);
            label(g,a.version()+"  ->  MC "+r.target.game(),left+space/2-45,cy+15,space/2,pink);
        }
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
        if(e.key()==256&&!page.equals("files")&&!busy()){show("files");return true;}
        if(e.hasControlDown()&&(e.key()==44||e.key()==188)){show("options");return true;}
        if(e.key()==13||e.key()==257){
            if(page.equals("rename")){rename();return true;}
            if(page.equals("files")&&(e.hasControlDown()||!search.isFocused())){convert(selected());return true;}
        }
        if(e.hasControlDown()&&page.equals("files")&&(e.key()==90||e.key()==122)){
            tab.excluded=new HashSet<>(tab.undo);return true;
        }
        return super.keyPressed(e);
    }
    public void onClose(){minecraft.gui.setScreen(previous);}
}
