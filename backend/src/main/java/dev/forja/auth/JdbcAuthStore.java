package dev.forja.auth;

import java.sql.*;
import java.util.Optional;

/** JDBC adapter shared by production PostgreSQL and loopback SQL preview. */
public final class JdbcAuthStore implements AuthStore {
    @FunctionalInterface public interface Connections { Connection open() throws SQLException; }
    private final Connections connections;
    public JdbcAuthStore(Connections connections) { this.connections = connections; }
    private static Pilot pilot(ResultSet r) throws SQLException {
        return new Pilot(r.getString("id"),r.getString("handle"),r.getString("email"),r.getLong("created_at"));
    }
    private RuntimeException databaseFailure(SQLException e) { return new IllegalStateException("Database operation failed",e); }
    @Override public void insert(Credential c) {
        String sql="INSERT INTO pilots(id,handle,handle_key,email,password_hash,created_at) VALUES(?,?,?,?,?,?)";
        try(Connection db=connections.open(); PreparedStatement s=db.prepareStatement(sql)) {
            Pilot p=c.pilot(); s.setString(1,p.id());s.setString(2,p.handle());s.setString(3,Rules.normalized(p.handle()));s.setString(4,p.email());s.setString(5,c.passwordHash());s.setLong(6,p.createdAt());s.executeUpdate();
        } catch(SQLException e) { if ("23505".equals(e.getSQLState()) || "23000".equals(e.getSQLState())) throw AuthException.duplicate(); throw databaseFailure(e); }
    }
    @Override public Optional<Credential> byIdentifier(String key) {
        String sql="SELECT id,handle,email,created_at,password_hash FROM pilots WHERE handle_key=? OR email=?";
        try(Connection db=connections.open();PreparedStatement s=db.prepareStatement(sql)) {s.setString(1,key);s.setString(2,key);try(ResultSet r=s.executeQuery()){return r.next()?Optional.of(new Credential(pilot(r),r.getString("password_hash"))):Optional.empty();}}
        catch(SQLException e){throw databaseFailure(e);}
    }
    @Override public boolean rotateSession(String previousHash,String hash,String pilotId,String expectedPasswordHash,long expiresAt,long now) {
        try(Connection db=connections.open()) {
            db.setAutoCommit(false);
            try(PreparedStatement current=db.prepareStatement("UPDATE pilots SET created_at=created_at WHERE id=? AND password_hash=?");
                PreparedStatement clean=db.prepareStatement("DELETE FROM pilot_sessions WHERE expires_at<=?");
                PreparedStatement revoke=db.prepareStatement("DELETE FROM pilot_sessions WHERE token_hash=?");
                PreparedStatement insert=db.prepareStatement("INSERT INTO pilot_sessions(token_hash,pilot_id,expires_at) VALUES(?,?,?)")) {
                current.setString(1,pilotId);current.setString(2,expectedPasswordHash);
                if(current.executeUpdate()!=1){db.rollback();return false;}
                clean.setLong(1,now);clean.executeUpdate();
                if(previousHash!=null){revoke.setString(1,previousHash);revoke.executeUpdate();}
                insert.setString(1,hash);insert.setString(2,pilotId);insert.setLong(3,expiresAt);insert.executeUpdate();
                db.commit();return true;
            }catch(SQLException e){db.rollback();throw e;}
        }catch(SQLException e){throw databaseFailure(e);}
    }
    @Override public Optional<Pilot> bySession(String hash,long now) {
        String sql="SELECT p.id,p.handle,p.email,p.created_at FROM pilots p JOIN pilot_sessions s ON p.id=s.pilot_id WHERE s.token_hash=? AND s.expires_at>?";
        try(Connection db=connections.open();PreparedStatement s=db.prepareStatement(sql)){s.setString(1,hash);s.setLong(2,now);try(ResultSet r=s.executeQuery()){return r.next()?Optional.of(pilot(r)):Optional.empty();}}
        catch(SQLException e){throw databaseFailure(e);}
    }
    @Override public void revokeSession(String hash) {
        try(Connection db=connections.open();PreparedStatement s=db.prepareStatement("DELETE FROM pilot_sessions WHERE token_hash=?")){s.setString(1,hash);s.executeUpdate();}
        catch(SQLException e){throw databaseFailure(e);}
    }
}
