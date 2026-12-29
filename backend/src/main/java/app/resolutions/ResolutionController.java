package app.resolutions;

import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** {@code principal.getName()} is the Google subject identifier of the signed-in user. */
@RestController
@RequestMapping("/api/resolutions")
class ResolutionController {

    private final ResolutionService service;

    ResolutionController(ResolutionService service) {
        this.service = service;
    }

    @GetMapping
    List<ResolutionView> list(Principal principal) {
        return service.list(principal.getName());
    }

    @GetMapping("/{id}")
    ResolutionView get(Principal principal, @PathVariable long id) {
        return service.get(principal.getName(), id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    ResolutionView create(Principal principal, @Valid @RequestBody ResolutionRequest request) {
        return service.create(principal.getName(), request);
    }

    @PutMapping("/{id}")
    ResolutionView update(Principal principal, @PathVariable long id, @Valid @RequestBody ResolutionRequest request) {
        return service.update(principal.getName(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(Principal principal, @PathVariable long id) {
        service.delete(principal.getName(), id);
    }

    @PostMapping("/{id}/entries")
    @ResponseStatus(HttpStatus.CREATED)
    ResolutionView addEntry(Principal principal, @PathVariable long id, @Valid @RequestBody EntryRequest request) {
        return service.addEntry(principal.getName(), id, request);
    }

    @DeleteMapping("/{id}/entries/{entryId}")
    ResolutionView deleteEntry(Principal principal, @PathVariable long id, @PathVariable long entryId) {
        return service.deleteEntry(principal.getName(), id, entryId);
    }
}
