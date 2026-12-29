package app.resolutions;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Lets you try the app without a Google client. Exists only in the "demo" profile. */
@RestController
@Profile("demo")
class DemoLoginController {

    @PostMapping("/api/demo-login")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void login(HttpServletRequest request, HttpServletResponse response) {
        var token = new OidcIdToken("demo", Instant.now(), Instant.now().plusSeconds(3600),
                Map.of("sub", "demo", "name", "Demo user", "email", "demo@example.com"));
        var authorities = AuthorityUtils.createAuthorityList("ROLE_USER");
        var user = new DefaultOidcUser(List.copyOf(authorities), token);

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(new OAuth2AuthenticationToken(user, authorities, "demo"));
        request.getSession(true);
        request.changeSessionId();
        new HttpSessionSecurityContextRepository().saveContext(context, request, response);
    }
}
