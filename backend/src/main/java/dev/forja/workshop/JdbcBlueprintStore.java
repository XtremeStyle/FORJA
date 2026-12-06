package dev.forja.workshop;
import dev.forja.auth.JdbcAuthStore;
import java.sql.*;
import java.util.*;

public final class JdbcBlueprintStore implements BlueprintStore {
    private final JdbcAuthStore.Connections connections;
    public JdbcBlueprintStore(JdbcAuthStore.Connections connections){this.connections=connections;}
    public List<Blueprint> list(String owner){
        try(Connection db=connections.open();PreparedStatement s=db.prepareStatement("SELECT slot_id,display_name,chassis,paint FROM robot_blueprints WHERE pilot_id=? ORDER BY slot_id")){
            s.setString(1,owner);try(ResultSet r=s.executeQuery()){List<Blueprint> result=new ArrayList<>();while(r.next())result.add(new Blueprint(r.getString(1),r.getString(2),r.getString(3),r.getString(4)));return List.copyOf(result);}
        }catch(SQLException e){throw new IllegalStateException("Blueprint read failed",e);}
    }
    private void bind(PreparedStatement s,String owner,Blueprint b)throws SQLException{s.setString(1,b.name());s.setString(2,b.chassis());s.setString(3,b.paint());s.setString(4,owner);s.setString(5,b.slot());}
    private int update(String owner,Blueprint b)throws SQLException{try(Connection db=connections.open();PreparedStatement s=db.prepareStatement("UPDATE robot_blueprints SET display_name=?,chassis=?,paint=? WHERE pilot_id=? AND slot_id=?")){bind(s,owner,b);return s.executeUpdate();}}
    public void save(String owner,Blueprint b){
        try{if(update(owner,b)>0)return;try(Connection db=connections.open();PreparedStatement s=db.prepareStatement("INSERT INTO robot_blueprints(display_name,chassis,paint,pilot_id,slot_id) VALUES(?,?,?,?,?)")){bind(s,owner,b);s.executeUpdate();}catch(SQLException e){if(!("23505".equals(e.getSQLState())||"23000".equals(e.getSQLState()))||update(owner,b)==0)throw e;}}
        catch(SQLException e){throw new IllegalStateException("Blueprint write failed",e);}
    }
    public boolean delete(String owner,String slot){try(Connection db=connections.open();PreparedStatement s=db.prepareStatement("DELETE FROM robot_blueprints WHERE pilot_id=? AND slot_id=?")){s.setString(1,owner);s.setString(2,slot);return s.executeUpdate()>0;}catch(SQLException e){throw new IllegalStateException("Blueprint delete failed",e);}}
}
