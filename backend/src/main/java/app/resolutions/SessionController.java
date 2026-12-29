package app.resolutions;

import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
class SessionController {

    record User(String name, String email, String picture) {
    }

    record Config(boolean demo) {
    }

    private final boolean demo;

    SessionController(Environment environment) {
        this.demo = environment.acceptsProfiles(Profiles.of("demo"));
    }

    @GetMapping("/me")
    User me(@AuthenticationPrincipal OidcUser user) {
        return new User(user.getFullName(), user.getEmail(), user.getPicture());
    }

    /** Public: tells the sign-in page which button to show. */
    @GetMapping("/config")
    Config config() {
        return new Config(demo);
    }
}
