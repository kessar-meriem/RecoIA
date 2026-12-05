package dz.recoia.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

import io.jsonwebtoken.JwtException;
import org.junit.jupiter.api.Test;

class JwtServiceTest {
    private static final String SECRET = "0123456789012345678901234567890123456789";

    private User user() {
        User u = new User(); u.setId(42L); u.setEmail("a@b.dz"); u.setRole(Role.ADMIN); return u;
    }

    @Test void roundTripKeepsSubjectAndRole() {
        JwtService s = new JwtService(SECRET, 5);
        var claims = s.parse(s.generate(user()));
        assertThat(claims.getSubject()).isEqualTo("42");
        assertThat(claims.get("role", String.class)).isEqualTo("ADMIN");
    }

    @Test void tokenSignedWithOtherSecretIsRejected() {
        String token = new JwtService(SECRET, 5).generate(user());
        JwtService other = new JwtService("9999999999999999999999999999999999999999", 5);
        assertThrows(JwtException.class, () -> other.parse(token));
    }

    @Test void expiredTokenIsRejected() {
        JwtService s = new JwtService(SECRET, -1);
        assertThrows(JwtException.class, () -> s.parse(s.generate(user())));
    }

    @Test void shortSecretIsRefused() {
        assertThrows(IllegalStateException.class, () -> new JwtService("trop-court", 5));
    }
}
