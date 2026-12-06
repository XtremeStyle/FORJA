package dev.forja.academy;
import dev.forja.auth.AuthException;
import java.util.*;
/** Abstract navigation puzzle in a fictional simulator, not hardware instructions. */
public record Challenge(String id, int size, int startX, int startY, int heading, int goalX, int goalY, Set<String> blocked, int limit, int xp) {
    private static final Map<String,Challenge> ALL=Map.of(
        "first",new Challenge("first",5,0,4,0,2,1,Set.of("0,1","1,3"),12,100),
        "route",new Challenge("route",6,0,5,0,5,0,Set.of("0,2","1,2","2,2","3,2","3,3","3,4","4,0"),22,150),
        "precision",new Challenge("precision",6,1,5,1,4,0,Set.of("2,5","2,4","2,3","4,4","4,3","4,2","0,1","1,1","3,1"),28,200),
        "cycles",new Challenge("cycles",7,0,6,0,3,0,Set.of("1,2","2,2","3,2","4,2","5,2","5,4"),12,200),
        "sensor",new Challenge("sensor",6,0,5,0,3,3,Set.of("0,2","1,2","2,2","3,2","5,4"),16,250));
    public static Challenge of(String id){Challenge c=id==null?null:ALL.get(id);if(c==null)throw AuthException.invalid("Desafío no válido.");return c;}
    public static List<String> ids(){return List.of("first","route","precision","cycles","sensor");}
    public boolean advanced(){return id.equals("cycles")||id.equals("sensor");}
    public boolean completes(String program){return verifiedSteps(program).isPresent();}
    /** Steps are computed from the same simulation that validates the objective. */
    public OptionalInt verifiedSteps(String program){
        VirtualProgram.Compiled compiled=VirtualProgram.compile(program,limit,advanced());
        int x=startX,y=startY,d=heading;int[][] steps={{0,-1},{1,0},{0,1},{-1,0}};
        boolean sensedClear=false,sensedBlocked=false;
        for(String command:compiled.steps()){
            int nx=x+steps[d][0],ny=y+steps[d][1];
            boolean clear=nx>=0&&ny>=0&&nx<size&&ny<size&&!blocked.contains(nx+","+ny);
            switch(command){
                case "L" -> d=(d+3)%4;
                case "R" -> d=(d+1)%4;
                case "F" -> {if(!clear)return OptionalInt.empty();x=nx;y=ny;}
                case "C" -> {if(clear){sensedClear=true;x=nx;y=ny;}else{sensedBlocked=true;d=(d+1)%4;}}
                default -> throw new IllegalStateException("Compiled command not supported");
            }
        }
        boolean success=x==goalX&&y==goalY&&(!id.equals("cycles")||compiled.loop())&&(!id.equals("sensor")||(sensedClear&&sensedBlocked));
        return success?OptionalInt.of(compiled.steps().size()):OptionalInt.empty();
    }
}
