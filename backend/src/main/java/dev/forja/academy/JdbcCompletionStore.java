package dev.forja.academy;
import dev.forja.auth.JdbcAuthStore;
import java.sql.*;
import java.util.*;
public final class JdbcCompletionStore implements CompletionStore {
    private final JdbcAuthStore.Connections connections;
    public JdbcCompletionStore(JdbcAuthStore.Connections connections){this.connections=connections;}
    public List<String> list(String owner){try(Connection db=connections.open();PreparedStatement s=db.prepareStatement("SELECT challenge_id FROM academy_completions WHERE pilot_id=? ORDER BY challenge_id")){s.setString(1,owner);try(ResultSet r=s.executeQuery()){List<String> result=new ArrayList<>();while(r.next())result.add(r.getString(1));return List.copyOf(result);}}catch(SQLException e){throw new IllegalStateException("Completion read failed",e);}}
    public boolean record(String owner,String challengeId){try(Connection db=connections.open();PreparedStatement s=db.prepareStatement("INSERT INTO academy_completions(pilot_id,challenge_id) VALUES(?,?)")){s.setString(1,owner);s.setString(2,challengeId);s.executeUpdate();return true;}catch(SQLException e){if("23505".equals(e.getSQLState())||"23000".equals(e.getSQLState())){if(list(owner).contains(challengeId))return false;}throw new IllegalStateException("Completion write failed",e);}}
}
