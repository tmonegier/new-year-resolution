package app.resolutions;

import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse.BodyHandlers;
import java.time.Duration;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/**
 * Passes sign-in calls on to Neon Auth, so that its session cookie belongs to this site and works in
 * browsers that block third-party cookies. A plain Vercel rewrite can't do this: Neon Auth refuses it
 * with INVALID_HOSTNAME. So only the headers that matter are passed on, and only for these four calls.
 */
@RestController
class AuthRelayController {

    private static final List<String> REQUEST_HEADERS =
            List.of("Accept", "Content-Type", "Cookie", "Origin", "User-Agent");
    private static final List<String> RESPONSE_HEADERS =
            List.of("Content-Type", "Set-Cookie", "set-auth-jwt", "Retry-After");

    private final HttpClient client =
            HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final URI authUrl;

    AuthRelayController(@Value("${neon.auth.url}") URI authUrl) {
        this.authUrl = authUrl;
    }

    @GetMapping("/auth/get-session")
    ResponseEntity<byte[]> session(HttpServletRequest request) throws InterruptedException {
        return relay(request, "/get-session", null);
    }

    @PostMapping("/auth/sign-up/email")
    ResponseEntity<byte[]> signUp(HttpServletRequest request, @RequestBody byte[] body) throws InterruptedException {
        return relay(request, "/sign-up/email", body);
    }

    @PostMapping("/auth/sign-in/email")
    ResponseEntity<byte[]> signIn(HttpServletRequest request, @RequestBody byte[] body) throws InterruptedException {
        return relay(request, "/sign-in/email", body);
    }

    @PostMapping("/auth/sign-out")
    ResponseEntity<byte[]> signOut(HttpServletRequest request, @RequestBody byte[] body) throws InterruptedException {
        return relay(request, "/sign-out", body);
    }

    private ResponseEntity<byte[]> relay(HttpServletRequest request, String path, byte[] body)
            throws InterruptedException {
        var outgoing = HttpRequest.newBuilder(URI.create(authUrl + path)).timeout(Duration.ofSeconds(20));
        outgoing.method(request.getMethod(), body == null ? BodyPublishers.noBody() : BodyPublishers.ofByteArray(body));
        for (String name : REQUEST_HEADERS) {
            request.getHeaders(name).asIterator().forEachRemaining(value -> outgoing.header(name, value));
        }
        try {
            var answer = client.send(outgoing.build(), BodyHandlers.ofByteArray());
            // The answer can hold a token, so nothing on the way may keep it.
            var response = ResponseEntity.status(answer.statusCode()).header("Cache-Control", "no-store");
            for (String name : RESPONSE_HEADERS) {
                answer.headers().allValues(name).forEach(value -> response.header(name, value));
            }
            return response.body(answer.body());
        } catch (IOException e) {
            return ResponseEntity.status(502).build();
        }
    }
}
