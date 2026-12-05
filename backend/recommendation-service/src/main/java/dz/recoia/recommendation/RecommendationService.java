package dz.recoia.recommendation;

import dz.recoia.recommendation.AiClient.AiRating;
import dz.recoia.recommendation.AiClient.AiRequest;
import dz.recoia.recommendation.AiClient.AiResponse;
import dz.recoia.recommendation.InteractionClient.History;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

/**
 * Flux : profil (gRPC student) + historique (gRPC interaction) + feedback passe (base locale)
 *        -> ids internes traduits en ids Goodreads -> ai-service (REST) -> ids retraduits -> persistance -> notification.
 */
@Service
public class RecommendationService {
    private final StudentClient students;
    private final InteractionClient interactions;
    private final BookClient books;
    private final AiClient ai;
    private final NotificationClient notifications;
    private final RecommendationRepository repo;

    public RecommendationService(StudentClient s, InteractionClient i, BookClient b, AiClient ai,
                                 NotificationClient n, RecommendationRepository repo) {
        this.students = s; this.interactions = i; this.books = b; this.ai = ai; this.notifications = n; this.repo = repo;
    }

    public List<Recommendation> generate(long userId, int topN) {
        List<String> interests = students.interests(userId);
        History h = interactions.history(userId);

        // le feedback passe est relu en base : accepte = signal positif, rejete = penalite (pris en compte par l'IA)
        List<Recommendation> prior = repo.findByUserIdOrderByScoreDesc(userId);
        Set<Long> accepted = idsWithStatus(prior, Recommendation.Status.ACCEPTED);
        Set<Long> rejected = idsWithStatus(prior, Recommendation.Status.REJECTED);

        Set<Long> all = new LinkedHashSet<>(h.ratings().keySet());
        all.addAll(h.favorites()); all.addAll(h.consulted()); all.addAll(accepted); all.addAll(rejected);
        Map<Long, Long> toExt = books.externalIds(all);

        AiRequest req = new AiRequest(
                interests,
                h.ratings().entrySet().stream().filter(e -> toExt.containsKey(e.getKey()))
                        .map(e -> new AiRating(toExt.get(e.getKey()), e.getValue())).toList(),
                mapIds(h.favorites(), toExt), mapIds(h.consulted(), toExt), mapIds(rejected, toExt), mapIds(accepted, toExt),
                Math.max(1, Math.min(topN, 50)));
        AiResponse resp = ai.recommend(req);

        Map<Long, Long> toInt = books.internalIds(resp.recommendations().stream().map(AiClient.AiItem::bookId).toList());
        repo.deleteByUserIdAndStatus(userId, Recommendation.Status.PENDING);       // on remplace les suggestions non traitees
        List<Recommendation> saved = new ArrayList<>();
        for (AiClient.AiItem item : resp.recommendations()) {
            Long internal = toInt.get(item.bookId());
            if (internal == null) continue;                                         // livre inconnu du book-service
            Recommendation r = new Recommendation();
            r.setUserId(userId); r.setBookId(internal); r.setScore(item.score()); r.setReason(item.reason());
            r.setStatus(Recommendation.Status.PENDING); r.setCreatedAt(Instant.now());
            saved.add(repo.save(r));
        }
        notifications.send(userId, "RECOMMENDATIONS", saved.size() + " nouvelle(s) recommandation(s) disponible(s)");
        return saved;
    }

    private static Set<Long> idsWithStatus(List<Recommendation> l, Recommendation.Status s) {
        return l.stream().filter(r -> r.getStatus() == s).map(Recommendation::getBookId).collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private static List<Long> mapIds(Collection<Long> ids, Map<Long, Long> toExt) {
        return ids.stream().map(toExt::get).filter(Objects::nonNull).toList();
    }
}
