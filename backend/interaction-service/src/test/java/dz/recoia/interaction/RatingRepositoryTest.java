package dz.recoia.interaction;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.dao.DataIntegrityViolationException;

@DataJpaTest
class RatingRepositoryTest {
    @Autowired RatingRepository repo;

    private Rating rating(long user, long book, int stars) {
        Rating r = new Rating(); r.setUserId(user); r.setBookId(book); r.setStars(stars); return r;
    }

    @Test void findsRatingByUserAndBook() {
        repo.saveAndFlush(rating(1, 2, 5));
        assertThat(repo.findByUserIdAndBookId(1L, 2L)).get().extracting(Rating::getStars).isEqualTo(5);
    }

    @Test void secondRatingForSamePairViolatesUniqueConstraint() {
        repo.saveAndFlush(rating(1, 2, 5));
        assertThrows(DataIntegrityViolationException.class, () -> repo.saveAndFlush(rating(1, 2, 3)));
    }
}
