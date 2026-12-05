package dz.recoia.recommendation;

import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Component
public class BookClient {
    public record LookupItem(Long id, Long externalId, String title) {}
    private record LookupRequest(Collection<Long> ids, Collection<Long> externalIds) {}

    private final RestClient http;
    private final String token;

    @Autowired
    public BookClient(RestClient.Builder builder, @Value("${app.book-url}") String url,
                      @Value("${app.internal-token:}") String token) {
        this(builder.baseUrl(url).build(), token);
    }
    BookClient(RestClient http, String token) { this.http = http; this.token = token; }

    private List<LookupItem> lookup(Collection<Long> ids, Collection<Long> externalIds) {
        try {
            LookupItem[] r = http.post().uri("/internal/books/lookup").header("X-Internal-Token", token)
                    .body(new LookupRequest(ids, externalIds)).retrieve().body(LookupItem[].class);
            return r == null ? List.of() : List.of(r);
        } catch (RestClientException e) {
            throw new UpstreamException("book-service indisponible", e);
        }
    }

    /** id interne -> id Goodreads (les livres sans external_id sont absents du resultat). */
    public Map<Long, Long> externalIds(Collection<Long> ids) {
        Map<Long, Long> out = new HashMap<>();
        if (ids.isEmpty()) return out;
        lookup(ids, List.of()).forEach(i -> { if (i.externalId() != null) out.put(i.id(), i.externalId()); });
        return out;
    }

    /** id Goodreads -> id interne. */
    public Map<Long, Long> internalIds(Collection<Long> externalIds) {
        Map<Long, Long> out = new HashMap<>();
        if (externalIds.isEmpty()) return out;
        lookup(List.of(), externalIds).forEach(i -> { if (i.externalId() != null) out.put(i.externalId(), i.id()); });
        return out;
    }

    public Map<Long, String> titles(Collection<Long> ids) {
        Map<Long, String> out = new HashMap<>();
        if (ids.isEmpty()) return out;
        lookup(ids, List.of()).forEach(i -> out.put(i.id(), i.title()));
        return out;
    }

    public long count() {
        try {
            Map<?, ?> m = http.get().uri("/internal/stats").header("X-Internal-Token", token).retrieve().body(Map.class);
            return m == null ? 0 : ((Number) m.get("books")).longValue();
        } catch (RestClientException e) {
            throw new UpstreamException("book-service indisponible", e);
        }
    }
}
