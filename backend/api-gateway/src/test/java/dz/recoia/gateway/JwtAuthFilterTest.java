package dz.recoia.gateway;

import static org.assertj.core.api.Assertions.assertThat;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

class JwtAuthFilterTest {
    static final String SECRET = "0123456789012345678901234567890123456789";
    final JwtAuthFilter filter = new JwtAuthFilter(SECRET);

    String token(String role, long ttlMs) {
        return Jwts.builder().subject("7").claim("role", role)
                .expiration(new Date(System.currentTimeMillis() + ttlMs))
                .signWith(Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8))).compact();
    }

    record Result(MockServerWebExchange ex, ServerWebExchange forwarded) {}

    Result call(String path, String bearer, String spoofedUserId) {
        MockServerHttpRequest.BaseBuilder<?> rb = MockServerHttpRequest.get(path);
        if (bearer != null) rb.header("Authorization", "Bearer " + bearer);
        if (spoofedUserId != null) rb.header("X-User-Id", spoofedUserId);
        MockServerWebExchange ex = MockServerWebExchange.from(rb);
        AtomicReference<ServerWebExchange> seen = new AtomicReference<>();
        filter.filter(ex, e -> { seen.set(e); return Mono.empty(); }).block();
        return new Result(ex, seen.get());
    }

    @Test void publicAuthRouteNeedsNoToken() {
        assertThat(call("/api/auth/login", null, null).forwarded()).isNotNull();
    }

    @Test void missingTokenGives401() {
        Result r = call("/api/books", null, null);
        assertThat(r.forwarded()).isNull();
        assertThat(r.ex().getResponse().getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test void expiredTokenGives401() {
        Result r = call("/api/books", token("STUDENT", -1000), null);
        assertThat(r.ex().getResponse().getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test void studentOnAdminRouteGives403() {
        Result r = call("/api/admin/books", token("STUDENT", 60000), null);
        assertThat(r.ex().getResponse().getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test void adminPassesAndIdentityIsForwarded() {
        Result r = call("/api/admin/books", token("ADMIN", 60000), null);
        var h = r.forwarded().getRequest().getHeaders();
        assertThat(h.getFirst("X-User-Id")).isEqualTo("7");
        assertThat(h.getFirst("X-User-Role")).isEqualTo("ADMIN");
    }

    @Test void spoofedHeaderIsOverwrittenByTokenIdentity() {
        Result r = call("/api/students/me", token("STUDENT", 60000), "999");
        assertThat(r.forwarded().getRequest().getHeaders().get("X-User-Id")).containsExactly("7");
    }
}
