package dz.recoia.book;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** Correspondance id interne <-> id Goodreads (cle de ai-service) et statistiques. Jeton interne requis. */
@RestController
public class BookInternalController {
    public record LookupRequest(List<Long> ids, List<Long> externalIds) {}
    public record LookupItem(Long id, Long externalId, String title) {}

    private final BookRepository repo;
    private final String token;

    public BookInternalController(BookRepository repo, @Value("${app.internal-token:}") String token) {
        this.repo = repo; this.token = token;
    }

    @PostMapping("/internal/books/lookup")
    public List<LookupItem> lookup(@RequestHeader(value = "X-Internal-Token", required = false) String t,
                                   @RequestBody LookupRequest req) {
        InternalAuth.check(token, t);
        Set<Book> found = new LinkedHashSet<>();
        if (req.ids() != null && !req.ids().isEmpty()) found.addAll(repo.findAllById(limit(req.ids())));
        if (req.externalIds() != null && !req.externalIds().isEmpty()) found.addAll(repo.findByExternalIdIn(limit(req.externalIds())));
        List<LookupItem> out = new ArrayList<>();
        for (Book b : found) out.add(new LookupItem(b.getId(), b.getExternalId(), b.getTitle()));
        return out;
    }

    @GetMapping("/internal/stats")
    public Map<String, Long> stats(@RequestHeader(value = "X-Internal-Token", required = false) String t) {
        InternalAuth.check(token, t);
        return Map.of("books", repo.count());
    }

    private static List<Long> limit(List<Long> l) {
        if (l.size() > 5000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "5000 ids maximum");
        return l;
    }
}
