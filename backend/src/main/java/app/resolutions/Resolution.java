package app.resolutions;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
public class Resolution {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** The Google account's stable subject identifier. */
    @Column(name = "owner_id", updatable = false)
    private String ownerId;

    private String title;

    private String unit;

    @Enumerated(EnumType.STRING)
    @Column(columnDefinition = "varchar(20)")
    private Kind kind;

    private BigDecimal startValue;

    @Column(name = "resolution_year")
    private int year;

    @Embedded
    private Targets targets;

    @OneToMany(mappedBy = "resolution", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("date, id")
    private List<ProgressEntry> entries = new ArrayList<>();

    protected Resolution() {
    }

    Resolution(String ownerId, ResolutionRequest request) {
        this.ownerId = ownerId;
        update(request);
    }

    void update(ResolutionRequest request) {
        title = request.title().strip();
        unit = request.unit().strip();
        kind = request.kind();
        startValue = request.kind() == Kind.DECREASE ? request.startValue() : null;
        year = request.year();
        targets = request.targets();
    }

    void addEntry(LocalDate date, BigDecimal amount, String note) {
        entries.add(new ProgressEntry(this, date, amount, note));
    }

    boolean removeEntry(long entryId) {
        return entries.removeIf(entry -> entry.getId() == entryId);
    }

    Long getId() {
        return id;
    }

    String getTitle() {
        return title;
    }

    String getUnit() {
        return unit;
    }

    Kind getKind() {
        return kind;
    }

    BigDecimal getStartValue() {
        return startValue;
    }

    int getYear() {
        return year;
    }

    Targets getTargets() {
        return targets;
    }

    List<ProgressEntry> getEntries() {
        return entries;
    }
}
