package app.resolutions;

import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class ResolutionService {

    private final ResolutionRepository repository;

    ResolutionService(ResolutionRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<ResolutionView> list(String ownerId) {
        return repository.findByOwnerIdOrderByYearDescIdAsc(ownerId).stream().map(ResolutionView::of).toList();
    }

    @Transactional(readOnly = true)
    public ResolutionView get(String ownerId, long id) {
        return ResolutionView.of(find(ownerId, id));
    }

    public ResolutionView create(String ownerId, ResolutionRequest request) {
        return ResolutionView.of(repository.save(new Resolution(ownerId, request)));
    }

    public ResolutionView update(String ownerId, long id, ResolutionRequest request) {
        Resolution resolution = find(ownerId, id);
        boolean changesMeaningOfEntries =
                resolution.getYear() != request.year() || resolution.getKind() != request.kind();
        if (changesMeaningOfEntries && !resolution.getEntries().isEmpty()) {
            throw badRequest("The year and the type can't change once progress is logged.");
        }
        resolution.update(request);
        return ResolutionView.of(resolution);
    }

    public void delete(String ownerId, long id) {
        repository.delete(find(ownerId, id));
    }

    public ResolutionView addEntry(String ownerId, long id, EntryRequest request) {
        Resolution resolution = find(ownerId, id);
        if (request.date().getYear() != resolution.getYear()) {
            throw badRequest("The date must be in " + resolution.getYear() + ".");
        }
        // One day of slack, because the browser can be in a time zone ahead of the server.
        if (request.date().isAfter(LocalDate.now().plusDays(1))) {
            throw badRequest("The date can't be in the future.");
        }
        resolution.addEntry(request.date(), request.value(), request.note());
        repository.flush(); // assigns the new entry's id
        return ResolutionView.of(resolution);
    }

    public ResolutionView deleteEntry(String ownerId, long id, long entryId) {
        Resolution resolution = find(ownerId, id);
        if (!resolution.removeEntry(entryId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return ResolutionView.of(resolution);
    }

    private Resolution find(String ownerId, long id) {
        return repository.findByIdAndOwnerId(id, ownerId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
