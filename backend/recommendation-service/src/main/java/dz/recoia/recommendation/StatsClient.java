package dz.recoia.recommendation;

import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/** Statistiques appartenant a d'autres services, lues via leurs endpoints internes. */
@Component
public class StatsClient {
    private final RestClient students, interactions;
    private final String token;

    public StatsClient(RestClient.Builder b, @Value("${app.student-url}") String studentUrl,
                       @Value("${app.interaction-url}") String interactionUrl,
                       @Value("${app.internal-token:}") String token) {
        this.students = b.clone().baseUrl(studentUrl).build();
        this.interactions = b.clone().baseUrl(interactionUrl).build();
        this.token = token;
    }

    public long studentCount() {
        try {
            Map<?, ?> m = students.get().uri("/internal/stats").header("X-Internal-Token", token).retrieve().body(Map.class);
            return m == null ? 0 : ((Number) m.get("students")).longValue();
        } catch (RestClientException e) { throw new UpstreamException("student-service indisponible", e); }
    }

    public List<Map<String, Number>> topConsulted(int limit) {
        try {
            @SuppressWarnings("unchecked")
            List<Map<String, Number>> r = interactions.get().uri("/internal/stats/top-consulted?limit={l}", limit)
                    .header("X-Internal-Token", token).retrieve().body(List.class);
            return r == null ? List.of() : r;
        } catch (RestClientException e) { throw new UpstreamException("interaction-service indisponible", e); }
    }
}
