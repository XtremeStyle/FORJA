package dev.forja.auth;

import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

public final class Rules {
    private static final Pattern HANDLE = Pattern.compile("[A-Za-z0-9_-]{3,24}");
    private static final Pattern EMAIL = Pattern.compile("[^\\s@]{1,64}@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+");
    private static final Set<String> WEAK_PASSWORDS = Set.of(
            "123456789012", "password1234", "contraseña1234", "qwerty123456", "abcdefghijkl", "1234567890123456");
    private Rules() {}
    public static String handle(String value) {
        String v = value == null ? "" : value.strip();
        if (!HANDLE.matcher(v).matches()) throw AuthException.invalid("Usa de 3 a 24 letras, números, guiones o guiones bajos.");
        return v;
    }
    public static String email(String value) {
        String v = normalized(value);
        if (v.length() > 254 || !EMAIL.matcher(v).matches()) throw AuthException.invalid("Introduce un correo válido.");
        return v;
    }
    public static String password(String value) {
        if (value == null || value.length() < 12 || value.length() > 128 || value.codePoints().anyMatch(Character::isISOControl))
            throw AuthException.invalid("La contraseña debe tener entre 12 y 128 caracteres, sin caracteres de control.");
        if (WEAK_PASSWORDS.contains(value.toLowerCase(Locale.ROOT)) || value.codePoints().distinct().count() < 4)
            throw AuthException.invalid("Escoge una frase de contraseña menos predecible.");
        return value;
    }
    public static String normalized(String value) { return value == null ? "" : value.strip().toLowerCase(Locale.ROOT); }
}
