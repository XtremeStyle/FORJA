package dev.forja.workshop;

import dev.forja.auth.AuthException;
import dev.forja.auth.JdbcAuthStore;
import java.sql.*;
import java.util.*;

public final class JdbcModuleStore implements ModuleStore {
    private final JdbcAuthStore.Connections connections;
    public JdbcModuleStore(JdbcAuthStore.Connections connections){this.connections=connections;}
    public List<ModuleSelection> list(String owner){
        try(Connection db=connections.open();PreparedStatement s=db.prepareStatement("SELECT slot_id,mobility,endurance FROM blueprint_modules WHERE pilot_id=? ORDER BY slot_id")){
            s.setString(1,owner);
            try(ResultSet r=s.executeQuery()){
                List<ModuleSelection> result=new ArrayList<>();
                while(r.next()) result.add(new ModuleSelection(r.getString(1),r.getString(2),r.getString(3)));
                return List.copyOf(result);
            }
        }catch(SQLException e){throw new IllegalStateException("Module read failed",e);}
    }
    private void bind(PreparedStatement s,String owner,ModuleSelection value)throws SQLException{
        s.setString(1,value.mobility());s.setString(2,value.endurance());s.setString(3,owner);s.setString(4,value.slot());
    }
    private int update(String owner,ModuleSelection value)throws SQLException{
        try(Connection db=connections.open();PreparedStatement s=db.prepareStatement("UPDATE blueprint_modules SET mobility=?,endurance=? WHERE pilot_id=? AND slot_id=?")){
            bind(s,owner,value);return s.executeUpdate();
        }
    }
    private boolean blueprintExists(String owner,String slot)throws SQLException{
        try(Connection db=connections.open();PreparedStatement s=db.prepareStatement("SELECT 1 FROM robot_blueprints WHERE pilot_id=? AND slot_id=?")){
            s.setString(1,owner);s.setString(2,slot);try(ResultSet r=s.executeQuery()){return r.next();}
        }
    }
    public void save(String owner,ModuleSelection value){
        try{
            if(update(owner,value)>0)return;
            try(Connection db=connections.open();PreparedStatement s=db.prepareStatement("INSERT INTO blueprint_modules(mobility,endurance,pilot_id,slot_id) VALUES(?,?,?,?)")){
                bind(s,owner,value);s.executeUpdate();
            }catch(SQLException e){
                if(Set.of("23505","23000").contains(String.valueOf(e.getSQLState()))&&update(owner,value)>0)return;
                if(Set.of("23503","23506","23000").contains(String.valueOf(e.getSQLState()))&&!blueprintExists(owner,value.slot()))throw new AuthException(404,"BLUEPRINT_NOT_FOUND","Guarda primero un diseño en este espacio.");
                throw e;
            }
        }catch(SQLException e){throw new IllegalStateException("Module write failed",e);}
    }
}
