package app.resolutions;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.net.URI;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

class AuthRelayTests {

    private final Map<String, String> received = new ConcurrentHashMap<>();
    private HttpServer neon;
    private MockMvc mvc;

    @BeforeEach
    void start() throws Exception {
        neon = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
        neon.createContext("/db/auth/", exchange -> {
            received.put("path", exchange.getRequestURI().getPath());
            received.put("body", new String(exchange.getRequestBody().readAllBytes()));
            exchange.getRequestHeaders().forEach((name, values) -> received.put(name.toLowerCase(), values.getFirst()));
            exchange.getResponseHeaders().add("Set-Cookie", "session=1; HttpOnly");
            exchange.getResponseHeaders().add("Set-Cookie", "other=2");
            exchange.getResponseHeaders().add("set-auth-jwt", "token");
            exchange.getResponseHeaders().add("X-Internal", "hidden");
            exchange.sendResponseHeaders(422, 2);
            exchange.getResponseBody().write("{}".getBytes());
            exchange.close();
        });
        neon.start();
        mvc = MockMvcBuilders.standaloneSetup(new AuthRelayController(url())).build();
    }

    @AfterEach
    void stop() {
        neon.stop(0);
    }

    @Test
    void passesOnOnlyWhatNeonNeeds() throws Exception {
        mvc.perform(post("/auth/sign-up/email")
                        .header("Origin", "https://app.example")
                        .header("Cookie", "a=b")
                        .header("X-Forwarded-Host", "app.example")
                        .contentType("application/json")
                        .content("{\"name\":\"Ada\"}"))
                .andExpect(status().is(422))
                .andExpect(content().string("{}"))
                .andExpect(header().stringValues("Set-Cookie", "session=1; HttpOnly", "other=2"))
                .andExpect(header().string("set-auth-jwt", "token"))
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(header().doesNotExist("X-Internal"));
        assertThat(received)
                .containsEntry("path", "/db/auth/sign-up/email")
                .containsEntry("body", "{\"name\":\"Ada\"}")
                .containsEntry("origin", "https://app.example")
                .containsEntry("cookie", "a=b")
                .doesNotContainKey("x-forwarded-host");
    }

    @Test
    void otherCallsAreNotRelayed() throws Exception {
        mvc.perform(get("/auth/list-sessions")).andExpect(status().isNotFound());
        assertThat(received).isEmpty();
    }

    @Test
    void answersWithBadGatewayWhenNeonIsUnreachable() throws Exception {
        neon.stop(0);
        mvc.perform(get("/auth/get-session")).andExpect(status().isBadGateway());
    }

    private URI url() {
        return URI.create("http://localhost:" + neon.getAddress().getPort() + "/db/auth");
    }
}
