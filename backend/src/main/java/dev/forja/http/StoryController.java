package dev.forja.http;

import dev.forja.story.StoryProgress;
import dev.forja.story.StoryService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/story")
public class StoryController {
    public record Checkpoint(String expectedPilot, String chapter) {}

    private final StoryService story;
    private final SessionCookies cookies;

    public StoryController(StoryService story, SessionCookies cookies) {
        this.story = story;
        this.cookies = cookies;
    }

    @GetMapping
    public StoryProgress get(HttpServletRequest request) {
        return story.get(cookies.read(request));
    }

    @PostMapping
    public StoryProgress record(@RequestBody Checkpoint checkpoint, HttpServletRequest request) {
        return story.record(cookies.read(request), checkpoint.expectedPilot(), checkpoint.chapter());
    }
}
