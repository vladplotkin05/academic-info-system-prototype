package sk.tuke.ais;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import sk.tuke.ais.modules.portal.MaisPortalController;
import sk.tuke.ais.modules.portal.MaisPortalController.ContactProfileRequest;
import sk.tuke.ais.modules.portal.MaisPortalController.ResidentUpdateRequest;

import java.math.BigDecimal;
import java.util.Set;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Validácia vstupov profilu (telefón, IBAN) a evidencie ubytovaného (funkcia, napomenutie, pokuta). */
class ProfileAndResidentValidationTest {

    private static ValidatorFactory factory;
    private static Validator validator;

    @BeforeAll
    static void setUpValidator() {
        factory = Validation.buildDefaultValidatorFactory();
        validator = factory.getValidator();
    }

    @AfterAll
    static void closeValidator() {
        factory.close();
    }

    private static final String VALID_IBAN = "SK8975000000004012345678";

    private static Set<String> invalidFields(Object request) {
        Set<? extends ConstraintViolation<?>> violations = validator.validate(request);
        return violations.stream().map(v -> v.getPropertyPath().toString()).collect(Collectors.toSet());
    }

    // --- regulárne výrazy -------------------------------------------------------------------

    @ParameterizedTest(name = "telefón \"{0}\" je platný")
    @ValueSource(strings = {
            "+421905123456", "+421 905 123 456", "+421-905-123-456", "+420 601 123 456", "+380 44 123 4567",
            "+1 202 555 0143", "+49 30 1234567", "+43 1 234567890", "+36 1 234 5678", "+421 2 1234 5678"
    })
    void phoneRegex_acceptsInternationalNumbers(String phone) {
        assertTrue(phone.matches(MaisPortalController.PHONE_REGEX));
    }

    @ParameterizedTest(name = "telefón \"{0}\" je neplatný")
    @ValueSource(strings = {
            "0905123456", "905 123 456", "+0 905 123 456", "+421 12", "+421  905 123 456", "+421--905123456",
            "+421 905 123 456 789 012", "+421 905 abc", "+421-", "volaj mi", "+421 905 123 456 ", "++421905123456"
    })
    void phoneRegex_rejectsInvalidNumbers(String phone) {
        assertFalse(phone.matches(MaisPortalController.PHONE_REGEX));
    }

    @ParameterizedTest(name = "IBAN {0} je platný")
    @ValueSource(strings = {
            VALID_IBAN, "SK3112000000198742637541", "DE89370400440532013000", "CZ6508000000192000145399",
            "AT611904300234573201", "GB29NWBK60161331926819", "FR1420041010050500013M02606", "HU42117730161111101800000000"
    })
    void ibanRegex_acceptsValidIbans(String iban) {
        assertTrue(iban.matches(MaisPortalController.IBAN_REGEX));
    }

    @ParameterizedTest(name = "IBAN \"{0}\" je neplatný")
    @ValueSource(strings = {
            "SK123", "SK89750000000040123456789", "SKAB75000000004012345678", "sk8975000000004012345678",
            "SK89 7500 0000 0040 1234 5678", "1234567890123456", "DE89", "de89370400440532013000", "NEJAKYTEXT", ""
    })
    void ibanRegex_rejectsInvalidIbans(String iban) {
        assertFalse(iban.matches(MaisPortalController.IBAN_REGEX));
    }

    // --- Bean Validation: profil -----------------------------------------------------------------

    @Test
    void contactProfile_validRequestHasNoViolations() {
        assertTrue(invalidFields(new ContactProfileRequest("+421 905 123 456", "jana@example.com", VALID_IBAN)).isEmpty());
    }

    @ParameterizedTest(name = "telefón \"{0}\", e-mail \"{1}\", IBAN \"{2}\" → chyba v {3}")
    @CsvSource(delimiter = '|', value = {
            "0905123456|jana@example.com|SK8975000000004012345678|phone",
            "|jana@example.com|SK8975000000004012345678|phone",
            "+421 905 123 456|nie-je-email|SK8975000000004012345678|email",
            "+421 905 123 456|jana@example.com|SK12 text|iban",
            "+421 905 123 456|jana@example.com||iban"
    })
    void contactProfile_invalidFieldIsReported(String phone, String email, String iban, String field) {
        assertTrue(invalidFields(new ContactProfileRequest(phone, email, iban)).contains(field));
    }

    // --- Bean Validation: evidencia ubytovaného ----------------------------------------------------

    @ParameterizedTest(name = "funkcia {0} je povolená")
    @ValueSource(strings = {"NONE", "STUD_RADA", "STUD_POLICIA", "PC_KLUB", "BEST_IAESTE"})
    void resident_acceptsKnownOrgRoles(String role) {
        assertTrue(invalidFields(new ResidentUpdateRequest(role, null, null, null, null)).isEmpty());
    }

    @ParameterizedTest(name = "funkcia \"{0}\" je zamietnutá")
    @ValueSource(strings = {"SEF", "stud_rada", "ADMIN", "PC_KLUB "})
    void resident_rejectsUnknownOrgRoles(String role) {
        assertEquals(Set.of("orgRole"), invalidFields(new ResidentUpdateRequest(role, null, null, null, null)));
    }

    @ParameterizedTest(name = "disciplinárny záznam {0} je povolený")
    @ValueSource(strings = {"CLEAN", "PRIPOMENUTIE", "NAPOMENUTIE_DOGANA", "PODMIENECNE_VYLUCENIE"})
    void resident_acceptsKnownDisciplinaryStatuses(String status) {
        assertTrue(invalidFields(new ResidentUpdateRequest(null, status, null, null, null)).isEmpty());
    }

    @ParameterizedTest(name = "disciplinárny záznam \"{0}\" je zamietnutý")
    @ValueSource(strings = {"VYHODIT", "clean", "NAPOMENUTIE"})
    void resident_rejectsUnknownDisciplinaryStatuses(String status) {
        assertEquals(Set.of("disciplinaryStatus"), invalidFields(new ResidentUpdateRequest(null, status, null, null, null)));
    }

    @ParameterizedTest(name = "pokuta {0} € je povolená")
    @ValueSource(strings = {"0.01", "20", "150.50", "500.00"})
    void resident_acceptsFineInRange(String amount) {
        assertTrue(invalidFields(new ResidentUpdateRequest(null, null, new BigDecimal(amount), null, null)).isEmpty());
    }

    @ParameterizedTest(name = "pokuta {0} € je zamietnutá")
    @ValueSource(strings = {"0", "-5", "500.01", "9999"})
    void resident_rejectsFineOutOfRange(String amount) {
        assertEquals(Set.of("addFineEur"), invalidFields(new ResidentUpdateRequest(null, null, new BigDecimal(amount), null, null)));
    }

    @Test
    void resident_rejectsTooLongFineReason() {
        assertEquals(Set.of("fineReason"), invalidFields(new ResidentUpdateRequest(null, null, null, null, "x".repeat(256))));
    }

    @Test
    void resident_emptyRequestIsValid() {
        assertTrue(invalidFields(new ResidentUpdateRequest(null, null, null, Boolean.TRUE, null)).isEmpty());
    }
}
