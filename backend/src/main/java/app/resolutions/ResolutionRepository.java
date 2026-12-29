package app.resolutions;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

/** Every lookup takes the owner, so one account can never reach another's data. */
public interface ResolutionRepository extends JpaRepository<Resolution, Long> {

    @EntityGraph(attributePaths = "entries")
    List<Resolution> findByOwnerIdOrderByYearDescIdAsc(String ownerId);

    @EntityGraph(attributePaths = "entries")
    Optional<Resolution> findByIdAndOwnerId(Long id, String ownerId);
}
