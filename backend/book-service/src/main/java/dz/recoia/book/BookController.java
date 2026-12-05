package dz.recoia.book;

import dz.recoia.book.BookDtos.*;
import jakarta.validation.Valid;
import java.io.IOException;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class BookController {
    private final BookService service;
    private final CsvImportService csv;
    private final BookRepository repo;

    public BookController(BookService service, CsvImportService csv, BookRepository repo) {
        this.service = service; this.csv = csv; this.repo = repo;
    }

    @GetMapping("/api/books")
    public Page<Book> search(@RequestParam(required = false) String q,
                             @RequestParam(required = false) String genre,
                             @RequestParam(defaultValue = "0") int page,
                             @RequestParam(defaultValue = "20") int size) {
        return service.search(q, genre,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by("title")));
    }

    @GetMapping("/api/books/genres")
    public List<String> genres() { return repo.findAllGenres(); }

    /** Plusieurs livres en un appel (favoris, historique, recommandations). 100 ids maximum. */
    @GetMapping("/api/books/batch")
    public List<Book> batch(@RequestParam String ids) {
        List<Long> parsed;
        try {
            parsed = java.util.Arrays.stream(ids.split(",")).map(String::trim).filter(s -> !s.isEmpty())
                    .map(Long::valueOf).distinct().toList();
        } catch (NumberFormatException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ids doit etre une liste d'entiers separes par des virgules");
        }
        if (parsed.size() > 100) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "100 ids maximum");
        return repo.findAllById(parsed);
    }

    @GetMapping("/api/books/{id}")
    public Book get(@PathVariable Long id) { return service.get(id); }

    @PostMapping("/api/admin/books") @ResponseStatus(HttpStatus.CREATED)
    public Book create(@Valid @RequestBody BookRequest r) { return service.create(r); }

    @PutMapping("/api/admin/books/{id}")
    public Book update(@PathVariable Long id, @Valid @RequestBody BookRequest r) { return service.update(id, r); }

    @DeleteMapping("/api/admin/books/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) { service.delete(id); }

    @PostMapping("/api/admin/books/import")
    public ImportResult importCsv(@RequestParam("file") MultipartFile file) throws IOException {
        String name = file.getOriginalFilename();
        if (file.isEmpty() || name == null || !name.toLowerCase().endsWith(".csv"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Un fichier .csv non vide est requis");
        return csv.importCsv(file.getInputStream());
    }
}
