package dz.recoia.recommendation;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

@Service
public class DashboardService {
    public record BookCount(int bookId, String title, int count) {}
    public record DayCount(String day, int recommendations) {}
    public record Dashboard(int totalStudents, int totalBooks, int pending, int accepted, int rejected,
                            List<BookCount> topConsulted, List<BookCount> topRecommended, List<DayCount> activityByDay) {}

    private static final int TOP = 5, DAYS = 30;
    private final RecommendationRepository repo;
    private final StatsClient stats;
    private final BookClient books;

    public DashboardService(RecommendationRepository repo, StatsClient stats, BookClient books) {
        this.repo = repo; this.stats = stats; this.books = books;
    }

    public Dashboard dashboard() {
        var consulted = stats.topConsulted(TOP);
        var recommended = repo.topRecommended(PageRequest.of(0, TOP));
        Set<Long> ids = new LinkedHashSet<>();
        consulted.forEach(m -> ids.add(m.get("bookId").longValue()));
        recommended.forEach(v -> ids.add(v.getBookId()));
        Map<Long, String> titles = books.titles(ids);

        return new Dashboard((int) stats.studentCount(), (int) books.count(),
                (int) repo.countByStatus(Recommendation.Status.PENDING),
                (int) repo.countByStatus(Recommendation.Status.ACCEPTED),
                (int) repo.countByStatus(Recommendation.Status.REJECTED),
                consulted.stream().map(m -> bc(m.get("bookId").longValue(), m.get("count").longValue(), titles)).toList(),
                recommended.stream().map(v -> bc(v.getBookId(), v.getCnt(), titles)).toList(),
                activity());
    }

    private static BookCount bc(long id, long count, Map<Long, String> titles) {
        return new BookCount((int) id, titles.getOrDefault(id, "Livre #" + id), (int) count);
    }

    /** Recommandations par jour (UTC) sur les 30 derniers jours, jours sans activite inclus pour un graphique continu. */
    private List<DayCount> activity() {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        Instant since = today.minusDays(DAYS - 1L).atStartOfDay().toInstant(ZoneOffset.UTC);
        Map<LocalDate, Long> perDay = repo.findByCreatedAtAfter(since).stream()
                .collect(Collectors.groupingBy(r -> r.getCreatedAt().atZone(ZoneOffset.UTC).toLocalDate(), Collectors.counting()));
        List<DayCount> out = new ArrayList<>();
        for (int i = DAYS - 1; i >= 0; i--) {
            LocalDate d = today.minus(i, ChronoUnit.DAYS);
            out.add(new DayCount(d.toString(), perDay.getOrDefault(d, 0L).intValue()));
        }
        return out;
    }
}
