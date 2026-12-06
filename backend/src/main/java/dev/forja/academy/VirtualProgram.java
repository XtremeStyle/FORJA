package dev.forja.academy;

import dev.forja.auth.AuthException;
import java.util.*;

/** Small bounded DSL for the fictional grid simulator. No arbitrary code execution. */
final class VirtualProgram {
    static final int MAX_STEPS = 64, MAX_DEPTH = 2;
    record Compiled(List<String> steps, boolean loop) {}
    private final String[] tokens;
    private final boolean advanced;
    private int index;
    private boolean loop;
    private VirtualProgram(String[] tokens, boolean advanced) { this.tokens=tokens; this.advanced=advanced; }
    static Compiled compile(String program, int limit, boolean advanced) {
        if (program==null || program.isBlank() || program.length()>192) throw invalid();
        String[] tokens=program.split(",",-1);
        if (tokens.length>limit) throw invalid();
        VirtualProgram parser=new VirtualProgram(tokens,advanced);
        List<String> result=parser.block(0);
        if (result.isEmpty() || parser.index!=tokens.length) throw invalid();
        return new Compiled(List.copyOf(result),parser.loop);
    }
    private List<String> block(int depth) {
        List<String> result=new ArrayList<>();
        while(index<tokens.length) {
            String token=tokens[index++];
            if (token.equals("E")) {
                if (depth==0 || result.isEmpty()) throw invalid();
                return result;
            }
            switch(token) {
                case "F", "L", "R" -> result.add(token);
                case "C" -> { if(!advanced) throw invalid(); result.add(token); }
                case "B2", "B3" -> {
                    if(!advanced || depth>=MAX_DEPTH) throw invalid();
                    loop=true;
                    List<String> body=block(depth+1);
                    int repeats=token.equals("B2")?2:3;
                    if(result.size()+body.size()*repeats>MAX_STEPS) throw invalid();
                    for(int i=0;i<repeats;i++) result.addAll(body);
                }
                default -> throw invalid();
            }
            if(result.size()>MAX_STEPS) throw invalid();
        }
        if(depth!=0) throw invalid();
        return result;
    }
    private static AuthException invalid(){return AuthException.invalid("Programa inválido: revisa las instrucciones, los ciclos y el límite de pasos.");}
}
