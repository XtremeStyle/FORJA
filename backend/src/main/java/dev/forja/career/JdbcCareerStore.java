package dev.forja.career;
import dev.forja.auth.JdbcAuthStore;
import java.sql.*;
import java.util.*;
public final class JdbcCareerStore implements CareerStore {
    private final JdbcAuthStore.Connections connections;
    public JdbcCareerStore(JdbcAuthStore.Connections connections){this.connections=connections;}
    public List<String> claims(String pilot){try(Connection db=connections.open();PreparedStatement s=db.prepareStatement("SELECT mission_id FROM career_claims WHERE pilot_id=? ORDER BY mission_id")){s.setString(1,pilot);try(ResultSet r=s.executeQuery()){List<String> ids=new ArrayList<>();while(r.next())ids.add(r.getString(1));return List.copyOf(ids);}}catch(SQLException e){throw new IllegalStateException("Career read failed",e);}}
    public boolean claim(String pilot,String mission){try(Connection db=connections.open();PreparedStatement s=db.prepareStatement("INSERT INTO career_claims(pilot_id,mission_id) VALUES(?,?)")){s.setString(1,pilot);s.setString(2,mission);s.executeUpdate();return true;}catch(SQLException e){if(("23505".equals(e.getSQLState())||"23000".equals(e.getSQLState()))&&claims(pilot).contains(mission))return false;throw new IllegalStateException("Career claim failed",e);}}
}
