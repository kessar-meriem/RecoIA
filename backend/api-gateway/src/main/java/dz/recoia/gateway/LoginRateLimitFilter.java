package dz.recoia.gateway;

import java.net.InetSocketAddress;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.LongSupplier;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

/** Limitation basique des tentatives POST /api/auth/login par adresse IP (fenetre glissante, en memoire). */
@Component
public class LoginRateLimitFilter implements GlobalFilter, Ordered {
    private final int maxAttempts;
    private final long windowMs;
    private final LongSupplier clock;
    private final ConcurrentHashMap<String, Deque<Long>> attempts = new ConcurrentHashMap<>();

    @Autowired
    public LoginRateLimitFilter(@Value("${app.login-rate.max:10}") int max, @Value("${app.login-rate.window-seconds:60}") long window) {
        this(max, window * 1000, System::currentTimeMillis);
    }
    LoginRateLimitFilter(int max, long windowMs, LongSupplier clock) {
        this.maxAttempts = max; this.windowMs = windowMs; this.clock = clock;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        var req = exchange.getRequest();
        if (req.getMethod() != HttpMethod.POST || !"/api/auth/login".equals(req.getURI().getPath())) {
            return chain.filter(exchange);
        }
        if (!allow(clientKey(exchange))) {
            exchange.getResponse().setStatusCode(HttpStatus.TOO_MANY_REQUESTS);
            exchange.getResponse().getHeaders().set("Retry-After", String.valueOf(windowMs / 1000));
            return exchange.getResponse().setComplete();
        }
        return chain.filter(exchange);
    }

    boolean allow(String key) {
        long now = clock.getAsLong();
        Deque<Long> q = attempts.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (q) {
            while (!q.isEmpty() && now - q.peekFirst() >= windowMs) q.pollFirst();
            if (q.size() >= maxAttempts) return false;
            q.addLast(now);
            return true;
        }
    }

    private String clientKey(ServerWebExchange ex) {
        InetSocketAddress a = ex.getRequest().getRemoteAddress();
        return a == null ? "unknown" : a.getAddress().getHostAddress();     // la gateway est le point d'entree : pas d'en-tete forge
    }

    @Override public int getOrder() { return -2; }
}
