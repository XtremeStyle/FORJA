package dev.forja.preview;
import java.nio.file.*;
import java.sql.*;
import dev.forja.auth.JdbcAuthStore;
import dev.forja.pilot.JdbcLoadoutStore;
import dev.forja.workshop.JdbcBlueprintStore;
import dev.forja.workshop.JdbcModuleStore;
import dev.forja.academy.JdbcCompletionStore;
import dev.forja.career.JdbcCareerStore;
import dev.forja.equipment.JdbcEquipmentStore;
import dev.forja.championship.JdbcChampionshipStore;
import dev.forja.story.JdbcStoryStore;

final class LocalDatabase implements AutoCloseable {
    final Connection anchor; final String url; final JdbcAuthStore store; final JdbcLoadoutStore loadouts; final JdbcBlueprintStore blueprints; final JdbcCompletionStore completions; final JdbcCareerStore career; final JdbcEquipmentStore equipment; final JdbcModuleStore modules; final JdbcChampionshipStore championship; final JdbcStoryStore story;
    LocalDatabase(Path path,Path schema)throws Exception {
        Class.forName("org.hsqldb.jdbcDriver");Files.createDirectories(path.toAbsolutePath().getParent());url="jdbc:hsqldb:file:"+path.toAbsolutePath()+";hsqldb.write_delay=false";
        anchor=DriverManager.getConnection(url,"sa","");
        try(ResultSet result=anchor.getMetaData().getTables(null,null,"PILOTS",new String[]{"TABLE"})){
            if(!result.next())try(Statement stmt=anchor.createStatement()){for(String sql:Files.readString(schema).split(";")){if(!sql.isBlank())stmt.execute(sql);}}
        }
        try(ResultSet result=anchor.getMetaData().getTables(null,null,"PILOT_LOADOUTS",new String[]{"TABLE"})){
            if(!result.next())try(Statement stmt=anchor.createStatement()){for(String sql:Files.readString(schema.resolveSibling("V2__pilot_loadouts.sql")).split(";")){if(!sql.isBlank())stmt.execute(sql);}}
        }
        try(ResultSet result=anchor.getMetaData().getTables(null,null,"ROBOT_BLUEPRINTS",new String[]{"TABLE"})){
            if(!result.next())try(Statement stmt=anchor.createStatement()){for(String sql:Files.readString(schema.resolveSibling("V3__robot_blueprints.sql")).split(";")){if(!sql.isBlank())stmt.execute(sql);}}
        }
        try(ResultSet result=anchor.getMetaData().getTables(null,null,"ACADEMY_COMPLETIONS",new String[]{"TABLE"})){
            if(!result.next())try(Statement stmt=anchor.createStatement()){for(String sql:Files.readString(schema.resolveSibling("V4__academy_completions.sql")).split(";")){if(!sql.isBlank())stmt.execute(sql);}}
        }
        try(ResultSet result=anchor.getMetaData().getTables(null,null,"CAREER_CLAIMS",new String[]{"TABLE"})){
            if(!result.next())try(Statement stmt=anchor.createStatement()){for(String sql:Files.readString(schema.resolveSibling("V5__career_claims.sql")).split(";")){if(!sql.isBlank())stmt.execute(sql);}}
        }
        try(ResultSet result=anchor.getMetaData().getTables(null,null,"PILOT_EQUIPMENT",new String[]{"TABLE"})){
            if(!result.next())try(Statement stmt=anchor.createStatement()){for(String sql:Files.readString(schema.resolveSibling("V6__pilot_equipment.sql")).split(";")){if(!sql.isBlank())stmt.execute(sql);}}
        }
        try(ResultSet result=anchor.getMetaData().getTables(null,null,"BLUEPRINT_MODULES",new String[]{"TABLE"})){
            if(!result.next())try(Statement stmt=anchor.createStatement()){for(String sql:Files.readString(schema.resolveSibling("V7__blueprint_modules.sql")).split(";")){if(!sql.isBlank())stmt.execute(sql);}}
        }
        boolean intelligenceMigrated;
        try(PreparedStatement stmt=anchor.prepareStatement("SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.SYSTEM_TABLE_CONSTRAINTS WHERE CONSTRAINT_NAME IN ('CHK_ACADEMY_CHALLENGE_V2','CHK_ACADEMY_CHALLENGE_V3')" );ResultSet result=stmt.executeQuery()) {intelligenceMigrated=result.next();}
        if(!intelligenceMigrated)try(Statement stmt=anchor.createStatement()) {for(String sql:Files.readString(schema.resolveSibling("V8__academy_intelligence.sql")).split(";")){if(!sql.isBlank())stmt.execute(sql);}}
        try(ResultSet result=anchor.getMetaData().getTables(null,null,"CHAMPIONSHIP_BEST",new String[]{"TABLE"})){
            if(!result.next())try(Statement stmt=anchor.createStatement()){for(String sql:Files.readString(schema.resolveSibling("V9__championship.sql")).split(";")){if(!sql.isBlank())stmt.execute(sql);}}
        }
        boolean relayMigrated;
        try(PreparedStatement stmt=anchor.prepareStatement("SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.SYSTEM_TABLE_CONSTRAINTS WHERE CONSTRAINT_NAME='CHK_ACADEMY_CHALLENGE_V3'" );ResultSet result=stmt.executeQuery()) {relayMigrated=result.next();}
        if(!relayMigrated)try(Statement stmt=anchor.createStatement()) {for(String sql:Files.readString(schema.resolveSibling("V10__academy_relay.sql")).split(";")){if(!sql.isBlank())stmt.execute(sql);}}
        try (ResultSet table = anchor.getMetaData().getTables(null, null, "CAMPAIGN_CHECKPOINTS", new String[]{"TABLE"})) {
            if (!table.next()) try (Statement stmt = anchor.createStatement()) {
                for (String sql : Files.readString(schema.resolveSibling("V11__campaign_checkpoints.sql")).split(";")) {
                    if (!sql.isBlank()) stmt.execute(sql);
                }
            }
        }
        boolean garageMigrated;
        try (PreparedStatement stmt = anchor.prepareStatement("SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.SYSTEM_TABLE_CONSTRAINTS WHERE CONSTRAINT_NAME IN ('CHK_BLUEPRINT_CHASSIS_V2','CHK_BLUEPRINT_CHASSIS_V3')");
                ResultSet result = stmt.executeQuery()) {
            garageMigrated = result.next();
        }
        if (!garageMigrated) try (Statement stmt = anchor.createStatement()) {
            for (String sql : Files.readString(schema.resolveSibling("V12__expand_garage_chassis.sql")).split(";")) {
                if (!sql.isBlank()) stmt.execute(sql);
            }
        }
        boolean extendedGarage;
        try (PreparedStatement stmt = anchor.prepareStatement("SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.SYSTEM_TABLE_CONSTRAINTS WHERE CONSTRAINT_NAME='CHK_BLUEPRINT_CHASSIS_V3'");
                ResultSet result = stmt.executeQuery()) {
            extendedGarage = result.next();
        }
        if (!extendedGarage) try (Statement stmt = anchor.createStatement()) {
            for (String sql : Files.readString(schema.resolveSibling("V13__brasa_cefiro.sql")).split(";")) {
                if (!sql.isBlank()) stmt.execute(sql);
            }
        }
        story = new JdbcStoryStore(() -> DriverManager.getConnection(url, "sa", ""));
        championship=new JdbcChampionshipStore(()->DriverManager.getConnection(url,"sa",""));
        modules=new JdbcModuleStore(()->DriverManager.getConnection(url,"sa",""));
        equipment=new JdbcEquipmentStore(()->DriverManager.getConnection(url,"sa",""));
        career=new JdbcCareerStore(()->DriverManager.getConnection(url,"sa",""));
        completions=new JdbcCompletionStore(()->DriverManager.getConnection(url,"sa",""));
        blueprints=new JdbcBlueprintStore(()->DriverManager.getConnection(url,"sa",""));
        loadouts=new JdbcLoadoutStore(()->DriverManager.getConnection(url,"sa",""));
        store=new JdbcAuthStore(()->DriverManager.getConnection(url,"sa",""));
    }
    @Override public void close(){try(Statement s=anchor.createStatement()){s.execute("SHUTDOWN");}catch(Exception ignored){}try{anchor.close();}catch(Exception ignored){}}
}
