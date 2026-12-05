package dz.recoia.recommendation;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** Generation (gRPC + ai-service), consultation, feedback accepter/rejeter et statistiques admin. */
@RestController
public class RecommendationController {
    public record FeedbackRequest(@NotNull Recommendation.Status decision) {}

    private final RecommendationRepository repo;
    private final RecommendationService service;
    public RecommendationController(RecommendationRepository repo, RecommendationService service) {
        this.repo = repo; this.service = service;
    }

    @GetMapping("/api/recommendations/me")
    public List<Recommendation> mine(@RequestHeader("X-User-Id") Long userId) {
        return repo.findByUserIdOrderByScoreDesc(userId);
    }

    @PostMapping("/api/recommendations/generate")
    public List<Recommendation> generate(@RequestHeader("X-User-Id") Long userId,
                                         @RequestParam(defaultValue = "10") int topN) {
        return service.generate(userId, topN);
    }

    @PostMapping("/api/recommendations/{id}/feedback")
    public Recommendation feedback(@RequestHeader("X-User-Id") Long userId, @PathVariable Long id,
                                   @Valid @RequestBody FeedbackRequest req) {
        if (req.decision() == Recommendation.Status.PENDING)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "decision doit etre ACCEPTED ou REJECTED");
        Recommendation r = repo.findByIdAndUserId(id, userId)   // un etudiant ne peut agir que sur SES recommandations
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Recommandation introuvable"));
        r.setStatus(req.decision());
        return repo.save(r);
    }

    @GetMapping("/api/admin/recommendations/stats")
    public Map<String, Long> stats() {
        return Map.of("total", repo.count(),
                "accepted", repo.countByStatus(Recommendation.Status.ACCEPTED),
                "rejected", repo.countByStatus(Recommendation.Status.REJECTED));
    }
}
