package app.resolutions;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.math.BigDecimal;

/** The three commitment levels, each more ambitious than the one before. */
@Embeddable
public record Targets(
        @Column(name = "target_ok") @NotNull @Positive @Digits(integer = 10, fraction = 2) BigDecimal ok,
        @Column(name = "target_good") @NotNull @Positive @Digits(integer = 10, fraction = 2) BigDecimal good,
        @Column(name = "target_great") @NotNull @Positive @Digits(integer = 10, fraction = 2) BigDecimal great) {

    @AssertTrue(message = "targets must increase from ok to great")
    boolean isIncreasing() {
        return ok == null || good == null || great == null
                || (ok.compareTo(good) < 0 && good.compareTo(great) < 0);
    }

    Level levelFor(BigDecimal progress) {
        if (progress.compareTo(great) >= 0) return Level.GREAT;
        if (progress.compareTo(good) >= 0) return Level.GOOD;
        if (progress.compareTo(ok) >= 0) return Level.OK;
        return Level.NONE;
    }
}
