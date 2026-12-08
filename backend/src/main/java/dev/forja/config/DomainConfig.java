package dev.forja.config;
import dev.forja.auth.*;
import dev.forja.pilot.*;
import dev.forja.workshop.*;
import dev.forja.academy.*;
import dev.forja.career.*;
import dev.forja.equipment.*;
import dev.forja.championship.*;
import dev.forja.story.JdbcStoryStore;
import dev.forja.online.DuelService;
import dev.forja.story.StoryService;
import java.time.Clock;
import javax.sql.DataSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
@Configuration
public class DomainConfig {
    @Bean Clock clock(){return Clock.systemUTC();}
    @Bean AuthStore authStore(DataSource ds){return new JdbcAuthStore(ds::getConnection);}
    @Bean AuthService authService(AuthStore store,Clock clock){return new AuthService(store,new PasswordHasher(),clock);}
    @Bean LoadoutStore loadoutStore(DataSource ds){return new JdbcLoadoutStore(ds::getConnection);}
    @Bean LoadoutService loadoutService(AuthService auth,LoadoutStore store){return new LoadoutService(auth,store);}
    @Bean BlueprintStore blueprintStore(DataSource ds){return new JdbcBlueprintStore(ds::getConnection);}
    @Bean WorkshopService workshopService(AuthService auth, BlueprintStore store){return new WorkshopService(auth,store);}
    @Bean CompletionStore completionStore(DataSource ds){return new JdbcCompletionStore(ds::getConnection);}
    @Bean AcademyService academyService(AuthService auth,CompletionStore store){return new AcademyService(auth,store);}
    @Bean CareerStore careerStore(DataSource ds){return new JdbcCareerStore(ds::getConnection);}
    @Bean CareerService careerService(AuthService auth,CompletionStore completions,CareerStore store){return new CareerService(auth,completions,store);}
    @Bean EquipmentStore equipmentStore(DataSource ds){return new JdbcEquipmentStore(ds::getConnection);}
    @Bean EquipmentService equipmentService(AuthService auth,CareerStore career,EquipmentStore store){return new EquipmentService(auth,career,store);}
    @Bean ModuleStore moduleStore(DataSource ds){return new JdbcModuleStore(ds::getConnection);}
    @Bean ModuleService moduleService(AuthService auth,BlueprintStore blueprints,CareerStore career,ModuleStore store){return new ModuleService(auth,blueprints,career,store);}
    @Bean ChampionshipStore championshipStore(DataSource ds){return new JdbcChampionshipStore(ds::getConnection);}
    @Bean ChampionshipService championshipService(AuthService auth,ChampionshipStore store,Clock clock){return new ChampionshipService(auth,store,clock);}
    @Bean StoryService storyService(AuthService auth,DataSource ds){return new StoryService(auth,new JdbcStoryStore(ds::getConnection));}
    @Bean DuelService duelService(Clock clock){return new DuelService(clock);}
    @Bean AccountLinkService accountLinkService(AuthStore store,AuthService auth,DataSource ds,AccountMailDelivery delivery,Clock clock){
        return new AccountLinkService(store,auth,new AccountLinkStore(ds::getConnection),delivery,clock);
    }
    @Bean AttemptLimiter attemptLimiter(Clock clock){return new AttemptLimiter(clock,12,60_000);}
}
