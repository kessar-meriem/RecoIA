package dz.recoia.recommendation;

import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class NotificationClient {
    private static final Logger log = LoggerFactory.getLogger(NotificationClient.class);
    private final RestClient http;
    private final String token;

    public NotificationClient(RestClient.Builder b, @Value("${app.notification-url}") String url,
                              @Value("${app.internal-token:}") String token) {
        this.http = b.baseUrl(url).build(); this.token = token;
    }

    /** Une notification manquee ne doit jamais faire echouer la generation : on journalise seulement. */
    public void send(long userId, String type, String message) {
        try {
            http.post().uri("/internal/notifications").header("X-Internal-Token", token)
                    .body(Map.of("userId", userId, "type", type, "message", message)).retrieve().toBodilessEntity();
        } catch (Exception e) {
            log.warn("Notification non envoyee (user {}): {}", userId, e.getMessage());
        }
    }
}
