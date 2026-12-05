package dz.recoia.notification;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class NotificationController {
    public record CreateRequest(@NotNull Long userId, @NotBlank @Size(max = 40) String type,
                                @NotBlank @Size(max = 500) String message) {}

    private final NotificationRepository repo;
    private final String internalToken;

    public NotificationController(NotificationRepository repo,
                                  @Value("${app.internal-token:}") String internalToken) {
        this.repo = repo; this.internalToken = internalToken;
    }

    /** Appel interne service -> service (non route par la gateway). Protege par un jeton partage. */
    @PostMapping("/internal/notifications") @ResponseStatus(HttpStatus.CREATED)
    public Notification create(@RequestHeader(value = "X-Internal-Token", required = false) String token,
                               @Valid @RequestBody CreateRequest req) {
        if (internalToken.isBlank() || !internalToken.equals(token))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Jeton interne invalide");
        Notification n = new Notification();
        n.setUserId(req.userId()); n.setType(req.type()); n.setMessage(req.message());
        return repo.save(n);
    }

    @GetMapping("/api/notifications/me")
    public List<Notification> mine(@RequestHeader("X-User-Id") Long userId) {
        return repo.findTop100ByUserIdOrderByCreatedAtDesc(userId);
    }

    @PatchMapping("/api/notifications/{id}/read")
    public Notification markRead(@RequestHeader("X-User-Id") Long userId, @PathVariable Long id) {
        Notification n = repo.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification introuvable"));
        n.setRead(true);
        return repo.save(n);
    }
}
