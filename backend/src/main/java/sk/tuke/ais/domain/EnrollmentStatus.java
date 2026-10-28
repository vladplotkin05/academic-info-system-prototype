package sk.tuke.ais.domain;

public enum EnrollmentStatus {
    /** Aktuálne zapísaný. Jediný stav, ktorý zaberá kapacitu predmetu. */
    ENROLLED,
    /** Úspešne absolvovaný. Jediný stav, ktorý spĺňa prerekvizitu. */
    COMPLETED,
    /** Neúspešne ukončený. */
    FAILED,
    /** Zápis zrušený. */
    CANCELLED
}
