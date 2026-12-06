package dev.forja.auth;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

/** PBKDF2-HMAC-SHA256; fresh 128-bit salt per credential. */
public final class PasswordHasher {
    public static final int ITERATIONS = 600_000;
    private final SecureRandom random = new SecureRandom();
    private byte[] derive(String password, byte[] salt, int iterations) {
        PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, iterations, 256);
        try { return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded(); }
        catch (Exception e) { throw new IllegalStateException("Password hashing unavailable", e); }
        finally { spec.clearPassword(); }
    }
    public String hash(String password) {
        byte[] salt = new byte[16]; random.nextBytes(salt);
        return "pbkdf2-sha256$" + ITERATIONS + "$" + Base64.getEncoder().encodeToString(salt) + "$" + Base64.getEncoder().encodeToString(derive(password,salt,ITERATIONS));
    }
    public boolean matches(String password, String encoded) {
        if (password == null || password.length() > 128 || encoded == null) return false;
        try {
            String[] fields = encoded.split("\\$",-1);
            if (fields.length != 4 || !fields[0].equals("pbkdf2-sha256")) return false;
            int iterations = Integer.parseInt(fields[1]);
            if (iterations < ITERATIONS || iterations > 1_200_000) return false;
            byte[] salt = Base64.getDecoder().decode(fields[2]), expected = Base64.getDecoder().decode(fields[3]);
            return salt.length == 16 && expected.length == 32 && MessageDigest.isEqual(expected,derive(password,salt,iterations));
        } catch (IllegalArgumentException e) { return false; }
    }
}
