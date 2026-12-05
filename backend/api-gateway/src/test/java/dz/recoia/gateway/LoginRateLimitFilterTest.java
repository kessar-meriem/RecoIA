package dz.recoia.gateway;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import reactor.core.publisher.Mono;

class LoginRateLimitFilterTest {
    AtomicLong now = new AtomicLong(1_000_000);
    LoginRateLimitFilter filter = new LoginRateLimitFilter(3, 60_000, now::get);

    boolean passes(String method, String path) {
        MockServerHttpRequest.BaseBuilder<?> rb = "POST".equals(method) ? MockServerHttpRequest.post(path) : MockServerHttpRequest.get(path);
        MockServerWebExchange ex = MockServerWebExchange.from(rb);
        AtomicReference<Boolean> forwarded = new AtomicReference<>(false);
        filter.filter(ex, e -> { forwarded.set(true); return Mono.empty(); }).block();
        if (!forwarded.get()) assertThat(ex.getResponse().getStatusCode()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
        return forwarded.get();
    }

    @Test void blocksTheFourthLoginAttemptInTheWindow() {
        assertThat(passes("POST", "/api/auth/login")).isTrue();
        assertThat(passes("POST", "/api/auth/login")).isTrue();
        assertThat(passes("POST", "/api/auth/login")).isTrue();
        assertThat(passes("POST", "/api/auth/login")).isFalse();
    }

    @Test void windowSlidesAndAllowsAgain() {
        for (int i = 0; i < 3; i++) passes("POST", "/api/auth/login");
        assertThat(passes("POST", "/api/auth/login")).isFalse();
        now.addAndGet(61_000);
        assertThat(passes("POST", "/api/auth/login")).isTrue();
    }

    @Test void otherRoutesAreNeverLimited() {
        for (int i = 0; i < 20; i++) assertThat(passes("GET", "/api/books")).isTrue();
        for (int i = 0; i < 20; i++) assertThat(passes("POST", "/api/auth/register")).isTrue();
    }
}
