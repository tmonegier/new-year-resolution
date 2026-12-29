package app.resolutions;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/** A resolution as the web app sees it, with progress worked out after each entry. */
public record ResolutionView(
        Long id,
        String title,
        String unit,
        Kind kind,
        BigDecimal startValue,
        int year,
        Targets targets,
        BigDecimal progress,
        Level level,
        List<EntryView> entries) {

    public record EntryView(Long id, LocalDate date, BigDecimal value, String note, BigDecimal progress) {
    }

    static ResolutionView of(Resolution resolution) {
        BigDecimal progress = BigDecimal.ZERO;
        List<EntryView> entries = new ArrayList<>();
        List<ProgressEntry> chronological = resolution.getEntries().stream()
                .sorted(Comparator.comparing(ProgressEntry::getDate).thenComparing(ProgressEntry::getId))
                .toList();
        for (ProgressEntry entry : chronological) {
            progress = switch (resolution.getKind()) {
                case TOTAL -> progress.add(entry.getAmount());
                case DECREASE -> resolution.getStartValue().subtract(entry.getAmount());
            };
            entries.add(new EntryView(entry.getId(), entry.getDate(), entry.getAmount(), entry.getNote(), progress));
        }
        return new ResolutionView(resolution.getId(), resolution.getTitle(), resolution.getUnit(),
                resolution.getKind(), resolution.getStartValue(), resolution.getYear(), resolution.getTargets(),
                progress, resolution.getTargets().levelFor(progress), entries);
    }
}
