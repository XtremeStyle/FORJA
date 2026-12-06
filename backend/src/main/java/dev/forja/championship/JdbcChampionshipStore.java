package dev.forja.championship;

import dev.forja.auth.JdbcAuthStore;
import java.sql.*;
import java.util.*;

/** Fixed-size personal results and one bounded, explicit-opt-in public ranking. */
public final class JdbcChampionshipStore implements ChampionshipStore {
    private final JdbcAuthStore.Connections connections;
    public JdbcChampionshipStore(JdbcAuthStore.Connections connections){this.connections=connections;}
    @Override public List<Best> bests(String owner){
        try(Connection c=connections.open();PreparedStatement s=c.prepareStatement("SELECT challenge_id,steps FROM championship_best WHERE pilot_id=? ORDER BY challenge_id")){
            s.setString(1,owner);try(ResultSet r=s.executeQuery()){List<Best> result=new ArrayList<>();while(r.next())result.add(new Best(r.getString(1),r.getInt(2)));return List.copyOf(result);}
        }catch(SQLException e){throw failure(e);}
    }
    @Override public boolean visible(String owner){
        try(Connection c=connections.open();PreparedStatement s=c.prepareStatement("SELECT pilot_id FROM championship_public WHERE pilot_id=?")){
            s.setString(1,owner);try(ResultSet r=s.executeQuery()){return r.next();}
        }catch(SQLException e){throw failure(e);}
    }
    @Override public void setVisible(String owner,boolean visible){
        String sql=visible?"INSERT INTO championship_public(pilot_id) VALUES(?)":"DELETE FROM championship_public WHERE pilot_id=?";
        try(Connection c=connections.open();PreparedStatement s=c.prepareStatement(sql)){s.setString(1,owner);s.executeUpdate();}
        catch(SQLException e){if(visible&&unique(e)&&visible(owner))return;throw failure(e);}
    }
    /** Conditional update never replaces a best with a slower submission. The unique key resolves concurrent first inserts. */
    @Override public boolean recordBest(String owner,String challenge,int steps){
        if(improve(owner,challenge,steps))return true;
        try(Connection c=connections.open();PreparedStatement s=c.prepareStatement("INSERT INTO championship_best(pilot_id,challenge_id,steps) VALUES(?,?,?)")){
            s.setString(1,owner);s.setString(2,challenge);s.setInt(3,steps);s.executeUpdate();return true;
        }catch(SQLException e){if(unique(e))return improve(owner,challenge,steps);throw failure(e);}
    }
    private boolean improve(String owner,String challenge,int steps){
        try(Connection c=connections.open();PreparedStatement s=c.prepareStatement("UPDATE championship_best SET steps=? WHERE pilot_id=? AND challenge_id=? AND steps>?")){
            s.setInt(1,steps);s.setString(2,owner);s.setString(3,challenge);s.setInt(4,steps);return s.executeUpdate()==1;
        }catch(SQLException e){throw failure(e);}
    }
    @Override public List<Standing> top(){
        String sql="SELECT p.handle, COUNT(b.challenge_id) AS solved, SUM(b.steps) AS total_steps FROM championship_public v JOIN pilots p ON p.id=v.pilot_id JOIN championship_best b ON b.pilot_id=v.pilot_id GROUP BY p.handle,p.handle_key ORDER BY solved DESC,total_steps ASC,p.handle_key ASC LIMIT 20";
        try(Connection c=connections.open();PreparedStatement s=c.prepareStatement(sql);ResultSet r=s.executeQuery()){
            List<Standing> rows=new ArrayList<>();while(r.next())rows.add(new Standing(r.getString(1),r.getInt(2),r.getInt(3)));return List.copyOf(rows);
        }catch(SQLException e){throw failure(e);}
    }
    // HSQLDB/PostgreSQL use 23505 for duplicate keys; don't swallow foreign-key violations.
    private static boolean unique(SQLException e){return "23505".equals(e.getSQLState())||("23000".equals(e.getSQLState())&&e.getErrorCode()==-104);}
    private static IllegalStateException failure(SQLException e){return new IllegalStateException("Championship persistence failed",e);}
}
