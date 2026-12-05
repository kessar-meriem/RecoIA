package dz.recoia.student;

import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

/** Non route par la gateway : appele uniquement par les autres services (jeton interne). */
@RestController
public class StudentInternalController {
    private final StudentProfileRepository repo;
    private final String token;

    public StudentInternalController(StudentProfileRepository repo, @Value("${app.internal-token:}") String token) {
        this.repo = repo; this.token = token;
    }

    @GetMapping("/internal/stats")
    public Map<String, Long> stats(@RequestHeader(value = "X-Internal-Token", required = false) String t) {
        InternalAuth.check(token, t);
        return Map.of("students", repo.count());
    }
}
