package dz.recoia.book;

import dz.recoia.book.BookDtos.BookRequest;
import java.util.HashSet;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class BookService {
    private final BookRepository repo;
    public BookService(BookRepository repo) { this.repo = repo; }

    public Page<Book> search(String q, String genre, Pageable pageable) {
        Specification<Book> spec = (r, cq, cb) -> cb.conjunction();
        if (q != null && !q.isBlank()) {
            String like = "%" + q.trim().toLowerCase() + "%";
            spec = spec.and((r, cq, cb) -> cb.or(cb.like(cb.lower(r.get("title")), like),
                                                 cb.like(cb.lower(r.get("authors")), like)));
        }
        if (genre != null && !genre.isBlank()) {
            String g = genre.trim();
            spec = spec.and((r, cq, cb) -> cb.isMember(g, r.<java.util.Set<String>>get("genres")));
        }
        return repo.findAll(spec, pageable);
    }

    public Book get(Long id) {
        return repo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Livre introuvable"));
    }

    public Book create(BookRequest r) {
        if (r.isbn() != null && !r.isbn().isBlank() && repo.existsByIsbn(r.isbn()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "ISBN deja present");
        return repo.save(apply(new Book(), r));
    }

    public Book update(Long id, BookRequest r) {
        Book b = get(id);
        return repo.save(apply(b, r));
    }

    public void delete(Long id) { repo.delete(get(id)); }

    private Book apply(Book b, BookRequest r) {
        b.setTitle(r.title().trim());
        b.setAuthors(r.authors().trim());
        b.setGenres(new HashSet<>(r.genres()));
        b.setIsbn(r.isbn() == null || r.isbn().isBlank() ? null : r.isbn().trim());
        b.setDescription(r.description());
        b.setImageUrl(r.imageUrl());
        b.setPublicationYear(r.publicationYear());
        return b;
    }
}
