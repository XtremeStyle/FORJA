package dev.forja.auth;

public final class AuthException extends RuntimeException {
    private final int status;
    private final String code;
    public AuthException(int status, String code, String message) {
        super(message); this.status = status; this.code = code;
    }
    public int status() { return status; }
    public String code() { return code; }
    public static AuthException invalid(String message) { return new AuthException(400,"INVALID_INPUT",message); }
    public static AuthException unauthorized() { return new AuthException(401,"UNAUTHORIZED","Identificador o contraseña incorrectos, o sesión expirada."); }
    public static AuthException duplicate() { return new AuthException(409,"ACCOUNT_EXISTS","No se pudo crear la cuenta con esos datos. El identificador o correo ya está registrado."); }
}
