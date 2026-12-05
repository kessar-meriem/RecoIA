package dz.recoia.interaction;

import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class InteractionInternalController {
    private final ConsultationRepository consultations;
    private final String token;

    public InteractionInternalController(ConsultationRepository c, @Value("${app.internal-token:}") String token) {
        this.consultations = c; this.token = token;
    }

    @GetMapping("/internal/stats/top-consulted")
    public List<Map<String, Long>> topConsulted(@RequestHeader(value = "X-Internal-Token", required = false) String t,
                                                @RequestParam(defaultValue = "5") int limit) {
        InternalAuth.check(token, t);
        return consultations.topConsulted(PageRequest.of(0, Math.min(Math.max(limit, 1), 50))).stream()
                .map(v -> Map.of("bookId", v.getBookId(), "count", v.getCnt())).toList();
    }
}
