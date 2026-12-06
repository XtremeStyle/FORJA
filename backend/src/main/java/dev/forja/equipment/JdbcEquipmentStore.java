package dev.forja.equipment;

import dev.forja.auth.JdbcAuthStore;
import java.sql.*;

public final class JdbcEquipmentStore implements EquipmentStore {
    private final JdbcAuthStore.Connections connections;
    public JdbcEquipmentStore(JdbcAuthStore.Connections connections) { this.connections=connections; }
    public Selection get(String owner) {
        try (Connection db=connections.open(); PreparedStatement s=db.prepareStatement(
                "SELECT plate,signature FROM pilot_equipment WHERE pilot_id=?")) {
            s.setString(1,owner);
            try(ResultSet r=s.executeQuery()) {return r.next()?new Selection(r.getString(1),r.getString(2)):Selection.defaults();}
        } catch(SQLException e) {throw new IllegalStateException("Equipment read failed",e);}
    }
    private int update(String owner, Selection value) throws SQLException {
        try(Connection db=connections.open(); PreparedStatement s=db.prepareStatement(
                "UPDATE pilot_equipment SET plate=?,signature=? WHERE pilot_id=?")) {
            bind(s,owner,value);return s.executeUpdate();
        }
    }
    private static void bind(PreparedStatement s,String owner,Selection value)throws SQLException {
        s.setString(1,value.plate());s.setString(2,value.signature());s.setString(3,owner);
    }
    public void save(String owner,Selection value) {
        try {
            if(update(owner,value)>0)return;
            try(Connection db=connections.open();PreparedStatement s=db.prepareStatement(
                    "INSERT INTO pilot_equipment(plate,signature,pilot_id) VALUES(?,?,?)")) {
                bind(s,owner,value);s.executeUpdate();
            } catch(SQLException e) {
                if(!("23505".equals(e.getSQLState())||"23000".equals(e.getSQLState()))||update(owner,value)==0)throw e;
            }
        } catch(SQLException e) {throw new IllegalStateException("Equipment save failed",e);}
    }
}
