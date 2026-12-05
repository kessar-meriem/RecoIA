package dz.recoia.gateway;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

/** Valide le JWT, applique les regles par role et transmet l'identite via X-User-Id / X-User-Role. */
@Component
public class JwtAuthFilter implements GlobalFilter, Ordered {
    private final SecretKey key;

    public JwtAuthFilter(@Value("${app.jwt.secret}") String secret) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest req = exchange.getRequest();
        String path = req.getURI().getPath();

        // anti-usurpation : le client ne peut jamais fournir ces en-tetes lui-meme
        ServerHttpRequest.Builder builder = req.mutate().headers(h -> {
            h.remove("X-User-Id");
            h.remove("X-User-Role");
        });

        if (req.getMethod() == HttpMethod.OPTIONS || isPublic(path)) {
            return chain.filter(exchange.mutate().request(builder.build()).build());
        }

        String auth = req.getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        if (auth == null || !auth.startsWith("Bearer ")) return reject(exchange, HttpStatus.UNAUTHORIZED);

        Claims claims;
        try {
            claims = Jwts.parser().verifyWith(key).build().parseSignedClaims(auth.substring(7)).getPayload();
        } catch (JwtException | IllegalArgumentException e) {
            return reject(exchange, HttpStatus.UNAUTHORIZED); // expire, signature invalide, mal forme
        }

        String role = claims.get("role", String.class);
        if (path.startsWith("/api/admin/") && !"ADMIN".equals(role)) {
            return reject(exchange, HttpStatus.FORBIDDEN);
        }
        builder.header("X-User-Id", claims.getSubject()).header("X-User-Role", role);
        return chain.filter(exchange.mutate().request(builder.build()).build());
    }

    private boolean isPublic(String path) {
        return path.startsWith("/api/auth/") || path.equals("/actuator/health");
    }

    private Mono<Void> reject(ServerWebExchange exchange, HttpStatus status) {
        exchange.getResponse().setStatusCode(status);
        return exchange.getResponse().setComplete();
    }

    @Override public int getOrder() { return -1; }
}
