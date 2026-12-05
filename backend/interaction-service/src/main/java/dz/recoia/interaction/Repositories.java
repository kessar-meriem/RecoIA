package dz.recoia.interaction;

import java.util.List;
import org.springframework.data.domain.Pageable;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface RatingRepository extends JpaRepository<Rating, Long> {
    Optional<Rating> findByUserIdAndBookId(Long userId, Long bookId);
    List<Rating> findByUserId(Long userId);
}
interface FavoriteRepository extends JpaRepository<Favorite, Long> {
    Optional<Favorite> findByUserIdAndBookId(Long userId, Long bookId);
    List<Favorite> findByUserIdOrderByCreatedAtDesc(Long userId);
}
interface ConsultationRepository extends JpaRepository<Consultation, Long> {
    List<Consultation> findTop100ByUserIdOrderByViewedAtDesc(Long userId);
    List<Consultation> findByUserId(Long userId);

    @Query("select c.bookId as bookId, count(c) as cnt from Consultation c group by c.bookId order by count(c) desc, c.bookId asc")
    List<BookCountView> topConsulted(Pageable pageable);
}

interface BookCountView {
    Long getBookId();
    Long getCnt();
}
