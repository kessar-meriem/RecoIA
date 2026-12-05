package dz.recoia.book;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

public interface BookRepository extends JpaRepository<Book, Long>, JpaSpecificationExecutor<Book> {
    boolean existsByIsbn(String isbn);
    boolean existsByExternalId(Long externalId);
    List<Book> findByExternalIdIn(java.util.Collection<Long> externalIds);
    boolean existsByTitleIgnoreCaseAndAuthorsIgnoreCase(String title, String authors);

    @Query("select distinct g from Book b join b.genres g order by g")
    List<String> findAllGenres();
}
