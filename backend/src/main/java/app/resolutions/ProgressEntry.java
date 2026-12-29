package app.resolutions;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
public class ProgressEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "resolution_id")
    private Resolution resolution;

    @Column(name = "entry_date")
    private LocalDate date;

    private BigDecimal amount;

    private String note;

    protected ProgressEntry() {
    }

    ProgressEntry(Resolution resolution, LocalDate date, BigDecimal amount, String note) {
        this.resolution = resolution;
        this.date = date;
        this.amount = amount;
        this.note = note;
    }

    Long getId() {
        return id;
    }

    LocalDate getDate() {
        return date;
    }

    BigDecimal getAmount() {
        return amount;
    }

    String getNote() {
        return note;
    }
}
