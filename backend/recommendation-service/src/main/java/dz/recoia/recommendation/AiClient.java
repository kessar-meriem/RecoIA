package dz.recoia.recommendation;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.Collection;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/** Contrat REST avec ai-service (voir ai-service/app/schemas.py : les noms JSON sont en snake_case). */
@Component
public class AiClient {
    public record AiRating(@JsonProperty("book_id") long bookId, int rating) {}

    public record AiRequest(List<String> interests, List<AiRating> ratings, Collection<Long> favorites,
                            Collection<Long> consulted, Collection<Long> rejected, Collection<Long> accepted,
                            @JsonProperty("top_n") int topN) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record AiItem(@JsonProperty("book_id") long bookId, String title, double score, String reason) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record AiResponse(String strategy, List<AiItem> recommendations,
                             @JsonProperty("ignored_book_ids") List<Long> ignoredBookIds) {}

    private final RestClient http;

    @Autowired
    public AiClient(RestClient.Builder builder, @Value("${app.ai-url}") String url) { this(builder.baseUrl(url).build()); }
    AiClient(RestClient http) { this.http = http; }

    public AiResponse recommend(AiRequest req) {
        try {
            AiResponse r = http.post().uri("/recommend").body(req).retrieve().body(AiResponse.class);
            if (r == null || r.recommendations() == null) throw new UpstreamException("Reponse vide de ai-service", null);
            return r;
        } catch (RestClientException e) {
            throw new UpstreamException("ai-service indisponible", e);
        }
    }
}
