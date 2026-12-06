package dev.forja.career;
import dev.forja.auth.AuthException;
/** Stable IDs; rewards are cosmetic titles, never competitive advantages. */
public enum Mission {
    FIRST("first_signal", "Primera señal", "Supera Primer circuito en Academy", "Cadete de la Forja", "first"),
    ROUTE("navigator", "Navegante", "Supera Ruta de servicio en Academy", "Navegante de Neón", "route"),
    PRECISION("precision", "Precisión", "Supera Precisión en Academy", "Maestro de Circuitos", "precision"),
    GRADUATE("graduate", "Ingeniería de élite", "Completa los tres circuitos iniciales verificados", "Ingeniero de Élite", "");
    public final String id,title,description,reward,challenge;
    Mission(String id,String title,String description,String reward,String challenge){this.id=id;this.title=title;this.description=description;this.reward=reward;this.challenge=challenge;}
    public static Mission of(String id){for(Mission m:values())if(m.id.equals(id))return m;throw AuthException.invalid("Misión inválida.");}
    public boolean eligible(java.util.List<String> completed){return challenge.isEmpty()?completed.containsAll(java.util.List.of("first","route","precision")):completed.contains(challenge);}
}
