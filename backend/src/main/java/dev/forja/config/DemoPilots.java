package dev.forja.config;

import dev.forja.academy.Challenge;
import dev.forja.academy.CompletionStore;
import dev.forja.career.CareerStore;
import dev.forja.career.Mission;
import dev.forja.auth.AuthService;
import dev.forja.auth.AuthStore;
import dev.forja.auth.Rules;
import java.util.HashSet;
import java.util.List;
import dev.forja.story.JdbcStoryStore;
import javax.sql.DataSource;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;

@Configuration
@ConditionalOnProperty(name = "forja.demo.enabled", havingValue = "true")
class DemoPilots {
    @Bean
    ApplicationRunner createReviewPilots(AuthService auth, AuthStore store, DataSource database, Environment environment, CompletionStore courses, CareerStore career) {
        return arguments -> {
            var story = new JdbcStoryStore(database::getConnection);
            var passwords = new String[4];
            for (int index = 0; index < passwords.length; index++) {
                passwords[index] = Rules.password(
                        environment.getRequiredProperty("FORJA_DEMO_PASSWORD_" + (index + 1)));
            }
            if (new HashSet<>(List.of(passwords)).size() != 4) throw new IllegalStateException("Use four distinct demo passwords.");
            for (int index = 0; index < passwords.length; index++) {
                String handle = "forja-demo-" + (index + 1);
                var existing = store.byIdentifier(handle + AuthService.DEMO_DOMAIN);
                var pilot = existing.isPresent() ? existing.get().pilot() : auth.registerDemo(handle, passwords[index]);
                if (index == 3) {
                    for (int chapter = story.completed(pilot.id()) + 1; chapter <= 6; chapter++) {
                        story.record(pilot.id(), chapter);
                    }
                    for (String challenge : Challenge.ids()) courses.record(pilot.id(), challenge);
                    for (Mission mission : Mission.values()) career.claim(pilot.id(), mission.id);
                }
            }
        };
    }
}
