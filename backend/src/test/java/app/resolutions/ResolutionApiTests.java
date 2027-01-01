package app.resolutions;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(properties = "DATABASE_URL=${TEST_DATABASE_URL:jdbc:h2:mem:test}")
@AutoConfigureMockMvc
@Transactional
class ResolutionApiTests {

    private static final int YEAR = 2024;

    @Autowired
    MockMvc mvc;

    @Test
    void apiNeedsASignedInUser() throws Exception {
        mvc.perform(get("/api/resolutions")).andExpect(status().isUnauthorized());
    }

    @Test
    void totalAddsUpEntriesInDateOrder() throws Exception {
        long id = create(running(100, 200, 300));
        addEntry(id, YEAR + "-03-01", 120);
        mvc.perform(as("ada", post("/api/resolutions/{id}/entries", id))
                        .content(entry(YEAR + "-02-01", 90.5)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.progress").value(210.5))
                .andExpect(jsonPath("$.level").value("GOOD"))
                .andExpect(jsonPath("$.entries[0].date").value(YEAR + "-02-01"))
                .andExpect(jsonPath("$.entries[0].progress").value(90.5));
    }

    @Test
    void decreaseMeasuresTheDropFromTheStartValue() throws Exception {
        long id = create(weight("85"));
        addEntry(id, YEAR + "-01-10", 84);
        mvc.perform(as("ada", post("/api/resolutions/{id}/entries", id)).content(entry(YEAR + "-02-10", 81.5)))
                .andExpect(jsonPath("$.progress").value(3.5))
                .andExpect(jsonPath("$.level").value("OK"));
    }

    @Test
    void entriesCanBeDeleted() throws Exception {
        long id = create(running(100, 200, 300));
        int entryId = JsonPath.read(addEntry(id, YEAR + "-03-01", 120), "$.entries[0].id");
        mvc.perform(as("ada", delete("/api/resolutions/{id}/entries/{entryId}", id, entryId)))
                .andExpect(jsonPath("$.entries", hasSize(0)))
                .andExpect(jsonPath("$.level").value("NONE"));
    }

    @Test
    void rejectsInvalidResolutions() throws Exception {
        for (String body : new String[] {running(300, 200, 100), running(100, 100, 300), running(-1, 2, 3),
                weight("null"), weight("4")}) {
            mvc.perform(as("ada", post("/api/resolutions")).content(body)).andExpect(status().isBadRequest());
        }
    }

    @Test
    void rejectsEntriesOutsideTheYearOrInTheFuture() throws Exception {
        long id = create(running(100, 200, 300));
        mvc.perform(as("ada", post("/api/resolutions/{id}/entries", id)).content(entry("2023-12-31", 5)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("The date must be in 2024."));

        LocalDate future = LocalDate.now().plusDays(2);
        long current = create(running(100, 200, 300).replace("" + YEAR, "" + future.getYear()));
        mvc.perform(as("ada", post("/api/resolutions/{id}/entries", current)).content(entry(future.toString(), 5)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void targetsCanChangeButNotTheYearOnceProgressIsLogged() throws Exception {
        long id = create(running(100, 200, 300));
        addEntry(id, YEAR + "-03-01", 120);
        mvc.perform(as("ada", put("/api/resolutions/{id}", id)).content(running(120, 200, 300)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.level").value("OK"));
        mvc.perform(as("ada", put("/api/resolutions/{id}", id))
                        .content(running(100, 200, 300).replace("" + YEAR, "2025")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void usersOnlyReachTheirOwnResolutions() throws Exception {
        long id = create(running(100, 200, 300));
        String entry = entry(YEAR + "-03-01", 5);
        mvc.perform(as("bob", get("/api/resolutions"))).andExpect(jsonPath("$", hasSize(0)));
        mvc.perform(as("bob", get("/api/resolutions/{id}", id))).andExpect(status().isNotFound());
        mvc.perform(as("bob", put("/api/resolutions/{id}", id)).content(running(1, 2, 3)))
                .andExpect(status().isNotFound());
        mvc.perform(as("bob", post("/api/resolutions/{id}/entries", id)).content(entry))
                .andExpect(status().isNotFound());
        mvc.perform(as("bob", delete("/api/resolutions/{id}", id))).andExpect(status().isNotFound());
        mvc.perform(as("ada", get("/api/resolutions"))).andExpect(jsonPath("$", hasSize(1)));
        mvc.perform(as("ada", delete("/api/resolutions/{id}", id))).andExpect(status().isNoContent());
    }

    private long create(String body) throws Exception {
        String json = mvc.perform(as("ada", post("/api/resolutions")).content(body))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(json, "$.id")).longValue();
    }

    private String addEntry(long id, String date, double value) throws Exception {
        return mvc.perform(as("ada", post("/api/resolutions/{id}/entries", id)).content(entry(date, value)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
    }

    private static MockHttpServletRequestBuilder as(String subject, MockHttpServletRequestBuilder request) {
        return request.with(user(subject)).contentType(MediaType.APPLICATION_JSON);
    }

    private static RequestPostProcessor user(String subject) {
        return jwt().jwt(token -> token.subject(subject));
    }

    private static String running(double ok, double good, double great) {
        return """
                {"title":"Run","unit":"km","kind":"TOTAL","year":%d,"targets":{"ok":%s,"good":%s,"great":%s}}
                """.formatted(YEAR, ok, good, great);
    }

    private static String weight(String start) {
        return """
                {"title":"Lose weight","unit":"kg","kind":"DECREASE","startValue":%s,"year":%d,
                 "targets":{"ok":3,"good":5,"great":8}}
                """.formatted(start, YEAR);
    }

    private static String entry(String date, double value) {
        return """
                {"date":"%s","value":%s}
                """.formatted(date, value);
    }
}
