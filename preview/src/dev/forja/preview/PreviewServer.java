package dev.forja.preview;

import com.sun.net.httpserver.*;
import dev.forja.auth.*;
import dev.forja.pilot.*;
import dev.forja.workshop.*;
import dev.forja.academy.*;
import dev.forja.career.*;
import dev.forja.equipment.*;
import dev.forja.championship.*;
import dev.forja.story.StoryProgress;
import dev.forja.story.StoryService;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.Clock;
import java.util.*;
import java.util.concurrent.*;

/** Loopback-only review adapter, not a public deployment server. */
public final class PreviewServer {
    private final Path root;private final AuthService auth;private final LoadoutService loadouts;private final WorkshopService workshop;private final AcademyService academy;private final CareerService career; private final EquipmentService equipment;private final ModuleService modules;private final ChampionshipService championship;private final StoryService story;private final AttemptLimiter limiter;private final String origin;
    private PreviewServer(Path root,AuthService auth,LoadoutService loadouts,WorkshopService workshop,AcademyService academy,CareerService career,EquipmentService equipment,ModuleService modules,ChampionshipService championship,StoryService story,int port){this.root=root.toAbsolutePath().normalize();this.auth=auth;this.loadouts=loadouts;this.workshop=workshop;this.academy=academy;this.career=career;this.equipment=equipment;this.modules=modules;this.championship=championship;this.story=story;this.origin="http://127.0.0.1:"+port;this.limiter=new AttemptLimiter(Clock.systemUTC(),12,60_000);}
    public static void main(String[] args)throws Exception{
        Path project=Path.of(args.length>0?args[0]:".").toAbsolutePath();int port=args.length>1?Integer.parseInt(args[1]):8787;
        Path dbPath=args.length>2?Path.of(args[2]):project.resolve(".local/forja");
        LocalDatabase db=new LocalDatabase(dbPath,project.resolve("backend/src/main/resources/db/migration/V1__identity.sql"));
        AuthService auth=new AuthService(db.store,new PasswordHasher(),Clock.systemUTC());
        if(Arrays.asList(args).contains("--demo")){
            for(String robot:List.of("Atlas","Lynx","Volt","Specter")){String id=robot.toLowerCase(Locale.ROOT)+"_demo";if(db.store.byIdentifier(id).isEmpty())auth.register(id,id+"@demo.invalid","Forja-"+robot+"-26!");}
            // Same synthetic review identities documented in the README for the Spring stack.
            String[][] review={{"forja-demo-1","Forja-Demo-Acero-482!"},{"forja-demo-2","Forja-Demo-Pulso-619!"},{"forja-demo-3","Forja-Demo-Volt-753!"},{"forja-demo-4","Forja-Demo-Sello-914!"}};
            for(String[] account:review){String email=account[0]+AuthService.DEMO_DOMAIN;if(db.store.byIdentifier(email).isEmpty())auth.registerDemo(account[0],account[1]);}
            // Account four is the complete review profile: sealed contract, all courses and missions.
            var reviewPilot=db.store.byIdentifier("forja-demo-4"+AuthService.DEMO_DOMAIN).orElseThrow().pilot();
            for(int chapter=db.story.completed(reviewPilot.id())+1;chapter<=StoryService.CHAPTERS;chapter++)db.story.record(reviewPilot.id(),chapter);
            for(String challenge:dev.forja.academy.Challenge.ids())db.completions.record(reviewPilot.id(),challenge);
            for(dev.forja.career.Mission mission:dev.forja.career.Mission.values())db.career.claim(reviewPilot.id(),mission.id);
        }
        HttpServer server=HttpServer.create(new InetSocketAddress("127.0.0.1",port),64);PreviewServer adapter=new PreviewServer(project.resolve("preview/site"),auth,new LoadoutService(auth,db.loadouts),new WorkshopService(auth,db.blueprints),new AcademyService(auth,db.completions),new CareerService(auth,db.completions,db.career),new EquipmentService(auth,db.career,db.equipment),new ModuleService(auth,db.blueprints,db.career,db.modules),new ChampionshipService(auth,db.championship,Clock.systemUTC()),new StoryService(auth,db.story),port);
        var executor=Executors.newFixedThreadPool(6);server.setExecutor(executor);server.createContext("/",adapter::handle);server.start();
        Runtime.getRuntime().addShutdownHook(new Thread(()->{server.stop(0);executor.shutdown();db.close();}));System.out.println("FORJA preview: "+adapter.origin+" (local SQL; Ctrl+C to stop)");
    }
    private void handle(HttpExchange x)throws IOException {
        try {
            Headers h=x.getResponseHeaders();h.set("X-Content-Type-Options","nosniff");h.set("Referrer-Policy","same-origin");h.set("X-Frame-Options","SAMEORIGIN");h.set("Permissions-Policy","camera=(), microphone=(), geolocation=()");
            h.set("Content-Security-Policy","default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; media-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self'; form-action 'self'");
            if(!("127.0.0.1:"+x.getLocalAddress().getPort()).equals(x.getRequestHeaders().getFirst("Host"))){send(x,403,"text/plain","Use the loopback address shown in the terminal.");return;}
            String path=x.getRequestURI().getPath(),method=x.getRequestMethod();
            if(path.startsWith("/api/")) {h.set("Cache-Control","no-store");api(x,path,method);}else if(method.equals("GET")||method.equals("HEAD")) staticFile(x,path);else send(x,405,"text/plain","Method not allowed");
        }catch(AuthException e){send(x,e.status(),"application/json",error(e.code(),e.getMessage()));}catch(Exception e){System.err.println("Request failed: "+e);e.printStackTrace();send(x,500,"application/json",error("SERVER_ERROR","No se pudo completar la solicitud."));}finally{x.close();}
    }
    private void api(HttpExchange x,String path,String method)throws IOException{
        if(method.equals("POST")&&(!origin.equals(x.getRequestHeaders().getFirst("Origin"))||!"1".equals(x.getRequestHeaders().getFirst("X-Forja-Client"))))throw new AuthException(403,"CSRF_REJECTED","Origen de solicitud no permitido.");
        String token=token(x), ip=x.getRemoteAddress().getAddress().getHostAddress();
        if(method.equals("GET")&&path.equals("/api/health")){json(x,200,"{\"status\":\"up\",\"adapter\":\"java-jdbc-local\",\"version\":\"0.13.0\"}");return;}
        if(method.equals("POST")&&path.equals("/api/auth/register")){limiter.check("register:"+ip);var d=body(x,Set.of("handle","email","password"));json(x,201,pilot(auth.register(d.get("handle"),d.get("email"),d.get("password"))));return;}
        if(method.equals("POST")&&path.equals("/api/auth/login")){limiter.check("login:"+ip);var d=body(x,Set.of("identifier","password"));limiter.check("identity:"+Rules.normalized(d.get("identifier")));var login=auth.login(d.get("identifier"),d.get("password"),token);x.getResponseHeaders().set("Set-Cookie","forja_session="+login.token()+"; Path=/; HttpOnly; SameSite=Lax; Max-Age="+AuthService.SESSION_SECONDS);json(x,200,pilot(login.pilot()));return;}
        if(method.equals("GET")&&path.equals("/api/auth/me")){json(x,200,pilot(auth.me(token)));return;}
        if(method.equals("POST")&&path.equals("/api/auth/logout")){auth.logout(token);x.getResponseHeaders().set("Set-Cookie","forja_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0");x.sendResponseHeaders(204,-1);return;}
        if(path.equals("/api/pilot/loadout")){
            if(method.equals("GET")){json(x,200,loadout(loadouts.get(token)));return;}
            if(method.equals("POST")){var d=body(x,Set.of("chassis","arena","difficulty"));json(x,200,loadout(loadouts.save(token,new Loadout(d.get("chassis"),d.get("arena"),d.get("difficulty")))));return;}
        }
        if(path.equals("/api/story")){
            if(method.equals("GET")){json(x,200,storyProgress(story.get(token)));return;}
            if(method.equals("POST")){
                var checkpoint=body(x,Set.of("expectedPilot","chapter"));
                json(x,200,storyProgress(story.record(token,checkpoint.get("expectedPilot"),checkpoint.get("chapter"))));
                return;
            }
        }
        if(path.equals("/api/workshop/modules")){
            if(method.equals("GET")){json(x,200,moduleJson(modules.get(token)));return;}
            if(method.equals("POST")){var d=body(x,Set.of("slot","mobility","endurance"));json(x,200,moduleJson(modules.equip(token,new ModuleSelection(d.get("slot"),d.get("mobility"),d.get("endurance")))));return;}
        }
        if(method.equals("GET")&&path.equals("/api/workshop")){json(x,200,workshop.list(token).stream().map(PreviewServer::blueprint).collect(java.util.stream.Collectors.joining(",","[","]")));return;}
        if(method.equals("POST")&&path.equals("/api/workshop/save")){var d=body(x,Set.of("slot","name","chassis","paint"));json(x,200,blueprint(workshop.save(token,new Blueprint(d.get("slot"),d.get("name"),d.get("chassis"),d.get("paint")))));return;}
        if(method.equals("POST")&&path.equals("/api/workshop/delete")){var d=body(x,Set.of("slot"));workshop.delete(token,d.get("slot"));x.sendResponseHeaders(204,-1);return;}
        if(method.equals("GET")&&path.equals("/api/academy")){json(x,200,progress(academy.get(token)));return;}
        if(method.equals("POST")&&path.equals("/api/academy/complete")){var d=body(x,Set.of("challenge","program"));var result=academy.complete(token,d.get("challenge"),d.get("program"));json(x,200,"{\"newlyCompleted\":"+result.newlyCompleted()+",\"progress\":"+progress(result.progress())+"}");return;}
        if(method.equals("GET")&&path.equals("/api/career")){json(x,200,careerJson(career.get(token)));return;}
        if(method.equals("POST")&&path.equals("/api/career/claim")){var d=body(x,Set.of("mission"));var result=career.claim(token,d.get("mission"));json(x,200,"{\"newlyClaimed\":"+result.newlyClaimed()+",\"career\":"+careerJson(result.career())+"}");return;}
        if(path.equals("/api/equipment")){
            if(method.equals("GET")){json(x,200,equipmentJson(equipment.get(token)));return;}
            if(method.equals("POST")){var d=body(x,Set.of("plate","signature"));json(x,200,equipmentJson(equipment.equip(token,new EquipmentStore.Selection(d.get("plate"),d.get("signature")))));return;}
        }
        if(method.equals("GET")&&path.equals("/api/championship/leaderboard")){json(x,200,championshipBoard(championship.leaderboard()));return;}
        if(method.equals("GET")&&path.equals("/api/championship/me")){json(x,200,championshipProfile(championship.get(token)));return;}
        if(method.equals("POST")&&path.equals("/api/championship/visibility")){var d=body(x,Set.of("visible"));json(x,200,championshipProfile(championship.visibility(token,d.get("visible"))));return;}
        if(method.equals("POST")&&path.equals("/api/championship/submit")){var d=body(x,Set.of("challenge","program"));var r=championship.submit(token,d.get("challenge"),d.get("program"));json(x,200,"{\"improved\":"+r.improved()+",\"steps\":"+r.steps()+",\"profile\":"+championshipProfile(r.profile())+"}");return;}
        json(x,404,error("NOT_FOUND","Ruta no encontrada."));
    }
    private Map<String,String> body(HttpExchange x,Set<String> keys)throws IOException{String ct=x.getRequestHeaders().getFirst("Content-Type");if(ct==null||!ct.toLowerCase(Locale.ROOT).startsWith("application/json"))throw new AuthException(415,"CONTENT_TYPE","Se requiere JSON.");byte[] data=x.getRequestBody().readNBytes(8193);if(data.length>8192)throw new AuthException(413,"BODY_TOO_LARGE","Solicitud demasiado grande.");return FlatJson.read(new String(data,StandardCharsets.UTF_8),keys);}
    private String token(HttpExchange x){for(String raw:x.getRequestHeaders().getOrDefault("Cookie",List.of()))for(String part:raw.split(";")){String s=part.strip();if(s.startsWith("forja_session="))return s.substring(14);}return null;}
    private static String storyProgress(StoryProgress progress) {
        return "{\"pilot\":" + FlatJson.quote(progress.pilot()) + ",\"completed\":" + progress.completed() + ",\"fullReview\":" + progress.fullReview() + "}";
    }
    private static String championshipProfile(ChampionshipService.Profile p){
        return "{\"visible\":"+p.visible()+",\"solved\":"+p.solved()+",\"totalSteps\":"+p.totalSteps()+",\"bests\":"+p.bests().stream().map(b->"{\"challenge\":"+FlatJson.quote(b.challenge())+",\"steps\":"+b.steps()+"}").collect(java.util.stream.Collectors.joining(",","[","]"))+"}";
    }
    private static String championshipBoard(ChampionshipService.Leaderboard b){
        return "{\"limit\":"+b.limit()+",\"rows\":"+b.rows().stream().map(r->"{\"rank\":"+r.rank()+",\"handle\":"+FlatJson.quote(r.handle())+",\"solved\":"+r.solved()+",\"totalSteps\":"+r.totalSteps()+"}").collect(java.util.stream.Collectors.joining(",","[","]"))+"}";
    }
    private static String moduleJson(ModuleService.Profile p){
        var join=java.util.stream.Collectors.joining(",","[","]");
        return "{\"budget\":"+p.budget()+",\"designs\":"+p.designs().stream().map(PreviewServer::blueprint).collect(join)+",\"configurations\":"+p.configurations().stream().map(v->"{\"slot\":"+FlatJson.quote(v.slot())+",\"mobility\":"+FlatJson.quote(v.mobility())+",\"endurance\":"+FlatJson.quote(v.endurance())+"}").collect(join)+",\"catalog\":"+p.catalog().stream().map(m->"{\"id\":"+FlatJson.quote(m.id())+",\"category\":"+FlatJson.quote(m.category())+",\"name\":"+FlatJson.quote(m.name())+",\"cost\":"+m.cost()+",\"speedDelta\":"+m.speedDelta()+",\"hpDelta\":"+m.hpDelta()+",\"mission\":"+FlatJson.quote(m.mission())+",\"unlocked\":"+m.unlocked()+"}").collect(join)+"}";
    }
    private static String equipmentJson(EquipmentService.Profile p){
        return "{\"equipped\":{\"plate\":"+FlatJson.quote(p.equipped().plate())+",\"signature\":"+FlatJson.quote(p.equipped().signature())+"},\"catalog\":"+p.catalog().stream().map(e->"{\"id\":"+FlatJson.quote(e.id())+",\"slot\":"+FlatJson.quote(e.slot())+",\"label\":"+FlatJson.quote(e.label())+",\"mission\":"+FlatJson.quote(e.mission())+",\"color\":"+FlatJson.quote(e.color())+",\"unlocked\":"+e.unlocked()+"}").collect(java.util.stream.Collectors.joining(",","[","]"))+"}";
    }
    private static String careerJson(CareerService.Career c){return "{\"xp\":"+c.xp()+",\"level\":"+c.level()+",\"completed\":"+c.completed()+",\"total\":"+c.total()+",\"missions\":"+c.missions().stream().map(m->"{\"id\":"+FlatJson.quote(m.id())+",\"title\":"+FlatJson.quote(m.title())+",\"description\":"+FlatJson.quote(m.description())+",\"reward\":"+FlatJson.quote(m.reward())+",\"eligible\":"+m.eligible()+",\"claimed\":"+m.claimed()+"}").collect(java.util.stream.Collectors.joining(",","[","]"))+"}";}
    private static String progress(AcademyService.Progress p){return "{\"completed\":"+p.completed().stream().map(FlatJson::quote).collect(java.util.stream.Collectors.joining(",","[","]"))+",\"xp\":"+p.xp()+",\"level\":"+p.level()+"}";}
    private static String blueprint(Blueprint v){return "{\"slot\":"+FlatJson.quote(v.slot())+",\"name\":"+FlatJson.quote(v.name())+",\"chassis\":"+FlatJson.quote(v.chassis())+",\"paint\":"+FlatJson.quote(v.paint())+"}";}
    private static String loadout(Loadout v){return "{\"chassis\":"+FlatJson.quote(v.chassis())+",\"arena\":"+FlatJson.quote(v.arena())+",\"difficulty\":"+FlatJson.quote(v.difficulty())+"}";}
    private static String pilot(Pilot p){return "{\"id\":"+FlatJson.quote(p.id())+",\"handle\":"+FlatJson.quote(p.handle())+",\"email\":"+FlatJson.quote(p.email())+",\"createdAt\":"+p.createdAt()+"}";}
    private static String error(String c,String m){return "{\"code\":"+FlatJson.quote(c)+",\"message\":"+FlatJson.quote(m)+"}";}
    private void json(HttpExchange x,int status,String s)throws IOException{send(x,status,"application/json",s);}
    private void send(HttpExchange x,int status,String type,String s)throws IOException{byte[] b=s.getBytes(StandardCharsets.UTF_8);x.getResponseHeaders().set("Content-Type",type+"; charset=utf-8");x.sendResponseHeaders(status,b.length);x.getResponseBody().write(b);}
    private void staticFile(HttpExchange x,String p)throws IOException {
        if(p.equals("/"))p="/index.html";else if(Set.of("/login","/register","/hub","/about").contains(p))p=p+".html";
        Path f=root.resolve(p.substring(1)).normalize();if(!f.startsWith(root)||!Files.isRegularFile(f)){send(x,404,"text/plain","No encontrado");return;}
        String ext=f.getFileName().toString().replaceFirst("^.*\\.","");String type=switch(ext){case "html"->"text/html; charset=utf-8";case "js","mjs"->"text/javascript; charset=utf-8";case "css"->"text/css; charset=utf-8";case "svg"->"image/svg+xml";case "png"->"image/png";case "json"->"application/json";default->"application/octet-stream";};
        x.getResponseHeaders().set("Content-Type",type);x.getResponseHeaders().set("Cache-Control","no-cache");if(x.getRequestMethod().equals("HEAD")){x.sendResponseHeaders(200,-1);return;}x.sendResponseHeaders(200,Files.size(f));Files.copy(f,x.getResponseBody());
    }
}
