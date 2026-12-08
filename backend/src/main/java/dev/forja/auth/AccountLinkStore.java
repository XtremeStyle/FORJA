package dev.forja.auth;

import dev.forja.auth.JdbcAuthStore.Connections;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

public final class AccountLinkStore {
    private final Connections connections;

    public AccountLinkStore(Connections connections) {
        this.connections = connections;
    }

    public void issue(String pilot, String purpose, String hash, long expiresAt) {
        transaction(db -> {
            if (!lockPilot(db, pilot)) return;
            try (PreparedStatement remove = db.prepareStatement("DELETE FROM account_links WHERE pilot_id=? AND purpose=?")) {
                remove.setString(1, pilot);
                remove.setString(2, purpose);
                remove.executeUpdate();
            }
            try (PreparedStatement insert = db.prepareStatement("INSERT INTO account_links(token_hash,pilot_id,purpose,expires_at) VALUES(?,?,?,?)")) {
                insert.setString(1, hash);
                insert.setString(2, pilot);
                insert.setString(3, purpose);
                insert.setLong(4, expiresAt);
                insert.executeUpdate();
            }
        });
    }

    public void apply(String hash, String purpose, long now, String passwordHash) {
        transaction(db -> {
            String pilot = pilotFor(db, hash, purpose, now);
            if (pilot == null || !lockPilot(db, pilot)) throw invalid();
            try (PreparedStatement remove = db.prepareStatement("DELETE FROM account_links WHERE token_hash=? AND purpose=? AND expires_at>?")) {
                remove.setString(1, hash);
                remove.setString(2, purpose);
                remove.setLong(3, now);
                if (remove.executeUpdate() != 1) throw invalid();
            }
            if (passwordHash != null) {
                try (PreparedStatement update = db.prepareStatement("UPDATE pilots SET password_hash=? WHERE id=?")) {
                    update.setString(1, passwordHash);
                    update.setString(2, pilot);
                    update.executeUpdate();
                }
                try (PreparedStatement revoke = db.prepareStatement("DELETE FROM pilot_sessions WHERE pilot_id=?")) {
                    revoke.setString(1, pilot);
                    revoke.executeUpdate();
                }
            } else {
                try (PreparedStatement update = db.prepareStatement("UPDATE pilots SET email_verified_at=? WHERE id=?")) {
                    update.setLong(1, now);
                    update.setString(2, pilot);
                    update.executeUpdate();
                }
            }
        });
    }

    private static String pilotFor(Connection db, String hash, String purpose, long now) throws SQLException {
        try (PreparedStatement query = db.prepareStatement("SELECT pilot_id FROM account_links WHERE token_hash=? AND purpose=? AND expires_at>?")) {
            query.setString(1, hash);
            query.setString(2, purpose);
            query.setLong(3, now);
            try (ResultSet rows = query.executeQuery()) {
                return rows.next() ? rows.getString(1) : null;
            }
        }
    }

    private static boolean lockPilot(Connection db, String pilot) throws SQLException {
        try (PreparedStatement lock = db.prepareStatement("SELECT id FROM pilots WHERE id=? FOR UPDATE")) {
            lock.setString(1, pilot);
            try (ResultSet rows = lock.executeQuery()) {
                return rows.next();
            }
        }
    }

    @FunctionalInterface
    private interface Transaction {
        void run(Connection connection) throws SQLException;
    }

    private void transaction(Transaction operation) {
        try (Connection db = connections.open()) {
            db.setAutoCommit(false);
            try {
                operation.run(db);
                db.commit();
            } catch (SQLException | RuntimeException e) {
                try {
                    db.rollback();
                } catch (SQLException rollbackFailure) {
                    e.addSuppressed(rollbackFailure);
                }
                throw e;
            }
        } catch (SQLException e) {
            throw new IllegalStateException("Account link transaction failed", e);
        }
    }

    private static AuthException invalid() {
        return AuthException.invalid("El enlace venció, ya se usó o no es válido.");
    }
}
