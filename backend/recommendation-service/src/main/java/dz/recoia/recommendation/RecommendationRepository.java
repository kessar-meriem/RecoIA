package dz.recoia.recommendation;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

public interface RecommendationRepository extends JpaRepository<Recommendation, Long> {
    List<Recommendation> findByUserIdOrderByScoreDesc(Long userId);
    Optional<Recommendation> findByIdAndUserId(Long id, Long userId);
    long countByStatus(Recommendation.Status status);
    List<Recommendation> findByCreatedAtAfter(Instant since);

    @Transactional
    void deleteByUserIdAndStatus(Long userId, Recommendation.Status status);

    @Query("select r.bookId as bookId, count(r) as cnt from Recommendation r group by r.bookId order by count(r) desc, r.bookId asc")
    List<BookCountView> topRecommended(Pageable pageable);
}

interface BookCountView {
    Long getBookId();
    Long getCnt();
}
