package dev.forja.preview;

import java.util.*;
import dev.forja.auth.AuthException;

/** Strict parser for the preview adapter's small, flat string-only JSON requests. */
final class FlatJson {
    private final String text; private int pos;
    private FlatJson(String text){this.text=text;}
    static Map<String,String> read(String text,Set<String> allowed){return new FlatJson(text).object(allowed);}
    private AuthException invalid(){return AuthException.invalid("JSON inválido.");}
    private void whitespace(){while(pos<text.length()&&" \t\r\n".indexOf(text.charAt(pos))>=0)pos++;}
    private boolean take(char c){whitespace();if(pos<text.length()&&text.charAt(pos)==c){pos++;return true;}return false;}
    private void need(char c){if(!take(c))throw invalid();}
    private Map<String,String> object(Set<String> allowed){Map<String,String> result=new HashMap<>();need('{');if(!take('}')){do{String key=string();need(':');String value=string();if(!allowed.contains(key)||result.putIfAbsent(key,value)!=null)throw invalid();}while(take(','));need('}');}whitespace();if(pos!=text.length()||!result.keySet().equals(allowed))throw invalid();return result;}
    private String string(){need('"');StringBuilder out=new StringBuilder();while(pos<text.length()){char c=text.charAt(pos++);if(c=='"')return out.toString();if(c<32)throw invalid();if(c!='\\'){out.append(c);continue;}if(pos>=text.length())throw invalid();char e=text.charAt(pos++);switch(e){case '"','\\','/'->out.append(e);case 'b'->out.append('\b');case 'f'->out.append('\f');case 'n'->out.append('\n');case 'r'->out.append('\r');case 't'->out.append('\t');case 'u'->{if(pos+4>text.length())throw invalid();try{out.append((char)Integer.parseInt(text.substring(pos,pos+4),16));}catch(NumberFormatException ex){throw invalid();}pos+=4;}default->throw invalid();}}throw invalid();}
    static String quote(String s){StringBuilder out=new StringBuilder("\"");for(char c:s.toCharArray()){if(c=='"'||c=='\\')out.append('\\').append(c);else if(c<32)out.append(String.format("\\u%04x",(int)c));else out.append(c);}return out.append('"').toString();}
}
