package dz.recoia.recommendation;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** Appels service-a-service : jeton partage (INTERNAL_TOKEN). Refuse tout si aucun jeton n'est configure. */
final class InternalAuth {
    private InternalAuth() {}
    static void check(String expected, String provided) {
        boolean ok = expected != null && !expected.isBlank() && provided != null
                && MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8), provided.getBytes(StandardCharsets.UTF_8));
        if (!ok) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Jeton interne invalide");
    }
}
