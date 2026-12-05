package dz.recoia.interaction;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
public class InteractionController {
    public record RatingRequest(@NotNull Long bookId, @Min(1) @Max(5) int stars) {}

    private final RatingRepository ratings;
    private final FavoriteRepository favorites;
    private final ConsultationRepository consultations;

    public InteractionController(RatingRepository r, FavoriteRepository f, ConsultationRepository c) {
        this.ratings = r; this.favorites = f; this.consultations = c;
    }

    /** Cree ou remplace la note (une seule par couple etudiant/livre). */
    @PutMapping("/api/interactions/ratings")
    public Rating rate(@RequestHeader("X-User-Id") Long userId, @Valid @RequestBody RatingRequest req) {
        Rating r = ratings.findByUserIdAndBookId(userId, req.bookId()).orElseGet(() -> {
            Rating n = new Rating(); n.setUserId(userId); n.setBookId(req.bookId()); return n; });
        r.setStars(req.stars());
        r.setUpdatedAt(Instant.now());
        return ratings.save(r);
    }

    @GetMapping("/api/interactions/ratings/me")
    public List<Rating> myRatings(@RequestHeader("X-User-Id") Long userId) { return ratings.findByUserId(userId); }

    @PostMapping("/api/interactions/favorites/{bookId}") @ResponseStatus(HttpStatus.CREATED)
    public Favorite addFavorite(@RequestHeader("X-User-Id") Long userId, @PathVariable Long bookId) {
        return favorites.findByUserIdAndBookId(userId, bookId).orElseGet(() -> {   // idempotent
            Favorite f = new Favorite(); f.setUserId(userId); f.setBookId(bookId); return favorites.save(f); });
    }

    @DeleteMapping("/api/interactions/favorites/{bookId}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeFavorite(@RequestHeader("X-User-Id") Long userId, @PathVariable Long bookId) {
        favorites.findByUserIdAndBookId(userId, bookId).ifPresent(favorites::delete);
    }

    @GetMapping("/api/interactions/favorites/me")
    public List<Favorite> myFavorites(@RequestHeader("X-User-Id") Long userId) {
        return favorites.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @PostMapping("/api/interactions/consultations/{bookId}") @ResponseStatus(HttpStatus.CREATED)
    public Consultation consult(@RequestHeader("X-User-Id") Long userId, @PathVariable Long bookId) {
        Consultation c = new Consultation(); c.setUserId(userId); c.setBookId(bookId);
        return consultations.save(c);
    }

    @GetMapping("/api/interactions/consultations/me")
    public List<Consultation> history(@RequestHeader("X-User-Id") Long userId) {
        return consultations.findTop100ByUserIdOrderByViewedAtDesc(userId);
    }

    @GetMapping("/api/admin/interactions/stats")
    public Map<String, Long> stats() {
        return Map.of("ratings", ratings.count(), "favorites", favorites.count(), "consultations", consultations.count());
    }
}
