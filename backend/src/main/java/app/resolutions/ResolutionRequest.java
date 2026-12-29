package app.resolutions;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record ResolutionRequest(
        @NotBlank @Size(max = 120) String title,
        @NotBlank @Size(max = 20) String unit,
        @NotNull Kind kind,
        @Positive @Digits(integer = 10, fraction = 2) BigDecimal startValue,
        @NotNull @Min(2000) @Max(2100) Integer year,
        @NotNull @Valid Targets targets) {

    @AssertTrue(message = "a start value above the great target is required when the value should go down")
    boolean isStartValueConsistent() {
        if (kind != Kind.DECREASE || targets == null || targets.great() == null) return true;
        return startValue != null && startValue.compareTo(targets.great()) >= 0;
    }
}
