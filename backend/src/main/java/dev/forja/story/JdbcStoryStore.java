package dev.forja.story;

import dev.forja.auth.AuthException;
import dev.forja.auth.JdbcAuthStore.Connections;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

public final class JdbcStoryStore {
    private final Connections connections;

    public JdbcStoryStore(Connections connections) {
        this.connections = connections;
    }

    public int completed(String pilot) {
        try (Connection db = connections.open()) {
            return completed(db, pilot);
        } catch (SQLException e) {
            throw new IllegalStateException("Could not read campaign checkpoint", e);
        }
    }

    public int record(String pilot, int chapter) {
        try (Connection db = connections.open()) {
            db.setAutoCommit(false);
            try {
                // Lock the existing pilot row even when no checkpoint has been saved.
                try (PreparedStatement lock = db.prepareStatement("UPDATE pilots SET created_at=created_at WHERE id=?")) {
                    lock.setString(1, pilot);
                    if (lock.executeUpdate() != 1) throw new AuthException(401, "UNAUTHORIZED", "Inicia sesión.");
                }
                int saved = completed(db, pilot);
                if (chapter > saved + 1) {
                    throw new AuthException(409, "STORY_OUT_OF_ORDER", "Completa el capítulo anterior primero.");
                }
                if (chapter == saved + 1) {
                    String sql = saved == 0 ? "INSERT INTO campaign_checkpoints(completed,pilot_id) VALUES(?,?)"
                        : "UPDATE campaign_checkpoints SET completed=? WHERE pilot_id=?";
                    try (PreparedStatement write = db.prepareStatement(sql)) {
                        write.setInt(1, chapter);
                        write.setString(2, pilot);
                        write.executeUpdate();
                    }
                    saved = chapter;
                }
                db.commit();
                return saved;
            } catch (SQLException | RuntimeException e) {
                try {
                    db.rollback();
                } catch (SQLException rollbackFailure) {
                    e.addSuppressed(rollbackFailure);
                }
                throw e;
            }
        } catch (SQLException e) {
            throw new IllegalStateException("Could not save campaign checkpoint", e);
        }
    }

    private static int completed(Connection db, String pilot) throws SQLException {
        try (PreparedStatement read = db.prepareStatement("SELECT completed FROM campaign_checkpoints WHERE pilot_id=?")) {
            read.setString(1, pilot);
            try (ResultSet rows = read.executeQuery()) {
                return rows.next() ? rows.getInt("completed") : 0;
            }
        }
    }
}
