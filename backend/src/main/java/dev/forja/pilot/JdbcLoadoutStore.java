package dev.forja.pilot;
import dev.forja.auth.JdbcAuthStore;
import java.sql.*;
import java.util.Optional;
/** Full-row replacement. A concurrent first insert retries the update after the unique-key conflict. */
public final class JdbcLoadoutStore implements LoadoutStore {
    private final JdbcAuthStore.Connections connections;
    public JdbcLoadoutStore(JdbcAuthStore.Connections connections){this.connections=connections;}
    public Optional<Loadout> find(String pilotId){try(Connection db=connections.open();PreparedStatement s=db.prepareStatement("SELECT chassis,arena,difficulty FROM pilot_loadouts WHERE pilot_id=?")){s.setString(1,pilotId);try(ResultSet r=s.executeQuery()){return r.next()?Optional.of(new Loadout(r.getString(1),r.getString(2),r.getString(3))):Optional.empty();}}catch(SQLException e){throw new IllegalStateException("Loadout read failed",e);}}
    private int update(String owner,Loadout v)throws SQLException {try(Connection db=connections.open();PreparedStatement s=db.prepareStatement("UPDATE pilot_loadouts SET chassis=?,arena=?,difficulty=? WHERE pilot_id=?")){bind(s,owner,v);return s.executeUpdate();}}
    private static void bind(PreparedStatement s,String owner,Loadout v)throws SQLException{s.setString(1,v.chassis());s.setString(2,v.arena());s.setString(3,v.difficulty());s.setString(4,owner);}
    public void save(String owner,Loadout v){try{if(update(owner,v)>0)return;try(Connection db=connections.open();PreparedStatement s=db.prepareStatement("INSERT INTO pilot_loadouts(chassis,arena,difficulty,pilot_id) VALUES(?,?,?,?)")){bind(s,owner,v);s.executeUpdate();}catch(SQLException e){if(!("23505".equals(e.getSQLState())||"23000".equals(e.getSQLState()))||update(owner,v)==0)throw e;}}catch(SQLException e){throw new IllegalStateException("Loadout write failed",e);}}
}
