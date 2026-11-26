package sk.tuke.ais.security;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import sk.tuke.ais.domain.Student;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

@Service
public class JwtService {

    private static final Base64.Encoder URL_ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder URL_DECODER = Base64.getUrlDecoder();
    private static final ObjectMapper MAPPER = new ObjectMapper();

    private final byte[] signingKey;
    private final long expirationSeconds;

    public JwtService(
            @Value("${ais.security.jwt-secret:ais-tuke-2026-default-hmac-sha256-signing-secret-key-please-override}") String secret,
            @Value("${ais.security.jwt-expiration-seconds:43200}") long expirationSeconds) {
        this.signingKey = sha256(secret);
        this.expirationSeconds = expirationSeconds > 0 ? expirationSeconds : 43200L;
    }

    public String generateToken(Student student) {
        return generateToken(student.getId(), student.getPersonalNumber(), student.getRole().name());
    }

    public String generateToken(Long studentId, String personalNumber, String role) {
        Instant now = Instant.now();
        Instant exp = now.plusSeconds(expirationSeconds);

        Map<String, Object> header = Map.of("alg", "HS256", "typ", "JWT");
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("sub", personalNumber);
        payload.put("studentId", studentId);
        payload.put("role", role);
        payload.put("iat", now.getEpochSecond());
        payload.put("exp", exp.getEpochSecond());

        try {
            String headerB64 = URL_ENCODER.encodeToString(MAPPER.writeValueAsBytes(header));
            String payloadB64 = URL_ENCODER.encodeToString(MAPPER.writeValueAsBytes(payload));
            String signingInput = headerB64 + "." + payloadB64;
            String signatureB64 = URL_ENCODER.encodeToString(hmacSha256(signingInput));
            return signingInput + "." + signatureB64;
        } catch (Exception ex) {
            throw new IllegalStateException("Nepodarilo sa podpísať JWT token.", ex);
        }
    }

    public Optional<AisUserPrincipal> parseAndValidate(String token) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            return Optional.empty();
        }
        try {
            String signingInput = parts[0] + "." + parts[1];
            byte[] expectedSig = hmacSha256(signingInput);
            byte[] actualSig = URL_DECODER.decode(parts[2]);
            if (!MessageDigest.isEqual(expectedSig, actualSig)) {
                return Optional.empty();
            }

            Map<String, Object> claims = MAPPER.readValue(
                    URL_DECODER.decode(parts[1]),
                    new TypeReference<>() {});

            Object expObj = claims.get("exp");
            if (!(expObj instanceof Number expNum) || Instant.now().getEpochSecond() >= expNum.longValue()) {
                return Optional.empty();
            }

            Object subObj = claims.get("sub");
            Object idObj = claims.get("studentId");
            Object roleObj = claims.get("role");
            if (!(subObj instanceof String personalNumber)
                    || !(idObj instanceof Number studentIdNum)
                    || !(roleObj instanceof String role)
                    || personalNumber.isBlank()
                    || role.isBlank()) {
                return Optional.empty();
            }

            return Optional.of(new AisUserPrincipal(studentIdNum.longValue(), personalNumber, role));
        } catch (Exception ex) {
            return Optional.empty();
        }
    }

    private byte[] hmacSha256(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(signingKey, "HmacSHA256"));
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        } catch (Exception ex) {
            throw new IllegalStateException("Chyba HMAC-SHA256 pri práci s JWT.", ex);
        }
    }

    private static byte[] sha256(String secret) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return md.digest(secret.getBytes(StandardCharsets.UTF_8));
        } catch (Exception ex) {
            throw new IllegalStateException("Chyba SHA-256 inicializácie JWT kľúča.", ex);
        }
    }
}
