package app.resolutions;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record EntryRequest(
        @NotNull LocalDate date,
        @NotNull @Positive @Digits(integer = 10, fraction = 2) BigDecimal value,
        @Size(max = 255) String note) {
}
