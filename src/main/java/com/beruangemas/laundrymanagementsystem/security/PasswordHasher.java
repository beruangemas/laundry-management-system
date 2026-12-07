package com.beruangemas.laundrymanagementsystem.security;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

/** Creates salted PBKDF2 hashes for values stored in password_hash columns. */
public final class PasswordHasher {
    private static final String ALGORITHM = "PBKDF2WithHmacSHA256";
    private static final int ITERATIONS = 210_000;
    private static final int SALT_BYTES = 16;
    private static final int HASH_BITS = 256;
    private static final SecureRandom RANDOM = new SecureRandom();

    private PasswordHasher() {
    }

    public static String hash(String password) throws GeneralSecurityException {
        byte[] salt = new byte[SALT_BYTES];
        RANDOM.nextBytes(salt);

        char[] passwordChars = password.toCharArray();
        PBEKeySpec keySpec = new PBEKeySpec(passwordChars, salt, ITERATIONS, HASH_BITS);
        try {
            byte[] hash = SecretKeyFactory.getInstance(ALGORITHM).generateSecret(keySpec).getEncoded();
            Base64.Encoder encoder = Base64.getEncoder().withoutPadding();
            return "pbkdf2-sha256$" + ITERATIONS + "$"
                    + encoder.encodeToString(salt) + "$" + encoder.encodeToString(hash);
        } finally {
            keySpec.clearPassword();
            java.util.Arrays.fill(passwordChars, '\0');
        }
    }

    public static boolean matches(String password, String encodedHash) throws GeneralSecurityException {
        if (password == null || encodedHash == null) return false;

        String[] parts = encodedHash.split("\\$", -1);
        if (parts.length != 4 || !"pbkdf2-sha256".equals(parts[0])) return false;

        final int iterations;
        final byte[] salt;
        final byte[] expectedHash;
        try {
            iterations = Integer.parseInt(parts[1]);
            salt = Base64.getDecoder().decode(parts[2]);
            expectedHash = Base64.getDecoder().decode(parts[3]);
        } catch (IllegalArgumentException exception) {
            return false;
        }
        if (iterations < 100_000 || iterations > 1_000_000 || salt.length < 16
                || expectedHash.length < 32 || expectedHash.length > 64) return false;

        char[] passwordChars = password.toCharArray();
        PBEKeySpec keySpec = new PBEKeySpec(passwordChars, salt, iterations, expectedHash.length * 8);
        try {
            byte[] actualHash = SecretKeyFactory.getInstance(ALGORITHM).generateSecret(keySpec).getEncoded();
            return MessageDigest.isEqual(expectedHash, actualHash);
        } finally {
            keySpec.clearPassword();
            java.util.Arrays.fill(passwordChars, '\0');
        }
    }
}
