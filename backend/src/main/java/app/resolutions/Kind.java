package app.resolutions;

/** How logged values turn into progress. */
public enum Kind {
    /** Entries add up: kilometres run, books read. */
    TOTAL,
    /** Entries are readings that should go down from a start value: body weight. */
    DECREASE
}
