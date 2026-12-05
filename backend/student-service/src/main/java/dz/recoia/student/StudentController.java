package dz.recoia.student;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.HashSet;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class StudentController {
    public record ProfileRequest(@NotBlank @Size(max = 120) String fullName,
                                 @Size(max = 190) String university,
                                 @Size(max = 190) String fieldOfStudy,
                                 @Size(max = 50) String level,
                                 @Size(max = 30) Set<@NotBlank @Size(max = 60) String> interests) {}

    private final StudentProfileRepository repo;
    public StudentController(StudentProfileRepository repo) { this.repo = repo; }

    @GetMapping("/api/students/me")
    public StudentProfile me(@RequestHeader("X-User-Id") Long userId) {
        return repo.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profil non cree"));
    }

    @PutMapping("/api/students/me")
    public StudentProfile upsert(@RequestHeader("X-User-Id") Long userId, @Valid @RequestBody ProfileRequest req) {
        StudentProfile p = repo.findByUserId(userId).orElseGet(() -> {
            StudentProfile n = new StudentProfile(); n.setUserId(userId); return n; });
        p.setFullName(req.fullName());
        p.setUniversity(req.university());
        p.setFieldOfStudy(req.fieldOfStudy());
        p.setLevel(req.level());
        p.setInterests(req.interests() == null ? new HashSet<>() : new HashSet<>(req.interests()));
        p.setUpdatedAt(Instant.now());
        return repo.save(p);
    }

    @GetMapping("/api/admin/students")
    public Page<StudentProfile> list(@RequestParam(defaultValue = "0") int page,
                                     @RequestParam(defaultValue = "20") int size) {
        return repo.findAll(PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by("id")));
    }
}
