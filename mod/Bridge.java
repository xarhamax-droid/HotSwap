package hotswap;

import com.sun.net.httpserver.*;
import java.io.*;
import java.net.*;
import java.nio.file.*;
import java.util.*;
import java.util.stream.*;
import net.fabricmc.loader.api.FabricLoader;

final class Bridge {
    private static final String token = UUID.randomUUID().toString();
    private static HttpServer server;
    private static String host;
    static synchronized String start() throws IOException {
        if (server == null) {
            try { server = bind(48563); }
            catch (BindException busy) { server = bind(0); }
            host = "127.0.0.1:" + server.getAddress().getPort();
            server.createContext("/", Bridge::handle);
            server.start();
            Runtime.getRuntime().addShutdownHook(new Thread(() -> server.stop(0)));
        }
        return "http://" + host + "/#" + token;
    }
    private static HttpServer bind(int port) throws IOException {
        return HttpServer.create(new InetSocketAddress("127.0.0.1",port), 8);
    }
    private static void handle(HttpExchange e) throws IOException {
        try (e) {
            String path = e.getRequestURI().getPath();
            String origin = e.getRequestHeaders().getFirst("Origin");
            if (!host.equals(e.getRequestHeaders().getFirst("Host")) || !"GET".equals(e.getRequestMethod())
                    || (origin != null && !origin.equals("http://" + host))) {
                e.sendResponseHeaders(403,-1); return;
            }
            var headers=e.getResponseHeaders();
            headers.set("X-Content-Type-Options","nosniff");
            headers.set("Referrer-Policy","no-referrer");
            headers.set("X-Frame-Options","DENY");
            headers.set("Cache-Control","no-store");
            if (path.startsWith("/installed/")) {
                if (!token.equals(e.getRequestHeaders().getFirst("X-Hotswap"))) {
                    e.sendResponseHeaders(403,-1); return;
                }
                String[] args=path.split("/",-1);
                if (args.length < 3 || args.length > 4 || !Set.of("mods","resourcepacks","shaderpacks").contains(args[2])) {
                    e.sendResponseHeaders(404,-1); return;
                }
                Path dir=FabricLoader.getInstance().getGameDir().resolve(args[2]);
                String ext=args[2].equals("mods")?".jar":".zip";
                List<Path> files=List.of();
                if (Files.isDirectory(dir,LinkOption.NOFOLLOW_LINKS)) {
                    try(var entries=Files.list(dir)) {
                        files=entries.filter(p->Files.isRegularFile(p,LinkOption.NOFOLLOW_LINKS)
                            && p.getFileName().toString().toLowerCase(Locale.ROOT).endsWith(ext)).sorted().toList();
                    }
                }
                if(args.length==3) {
                    byte[] data=files.stream().map(p->URLEncoder.encode(p.getFileName().toString(),java.nio.charset.StandardCharsets.UTF_8))
                        .collect(Collectors.joining("\n")).getBytes(java.nio.charset.StandardCharsets.UTF_8);
                    headers.set("Content-Type","text/plain");
                    e.sendResponseHeaders(200,data.length);
                    e.getResponseBody().write(data); return;
                }
                for(Path file:files) if(file.getFileName().toString().equals(args[3])) {
                    headers.set("Content-Type","application/octet-stream");
                    try(var stream=Files.newInputStream(file,LinkOption.NOFOLLOW_LINKS)){
                        e.sendResponseHeaders(200,Files.size(file));
                        stream.transferTo(e.getResponseBody());
                    }
                    return;
                }
                e.sendResponseHeaders(404,-1); return;
            }
            if(path.equals("/")) path="/index.html";
            if(!(path.equals("/index.html") || path.startsWith("/web/")) || path.contains("..") || path.contains("\\")){
                e.sendResponseHeaders(404,-1);return;
            }
            try(var stream=Bridge.class.getResourceAsStream("/app"+path)) {
                if(stream==null){e.sendResponseHeaders(404,-1);return;}
                headers.set("Content-Type",switch(path.substring(path.lastIndexOf('.')+1)){
                    case "html" -> "text/html; charset=utf-8";
                    case "css" -> "text/css";
                    case "svg" -> "image/svg+xml";
                    case "ttf" -> "font/ttf";
                    case "js" -> "text/javascript";
                    default -> "application/octet-stream";
                });
                e.sendResponseHeaders(200,0);
                stream.transferTo(e.getResponseBody());
            }
        }
    }
}
