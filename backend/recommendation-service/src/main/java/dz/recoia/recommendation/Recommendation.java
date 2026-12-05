package dz.recoia.recommendation;

import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "recommendations", indexes = @Index(name = "idx_reco_user", columnList = "userId"))
@Getter @Setter @NoArgsConstructor
public class Recommendation {
    public enum Status { PENDING, ACCEPTED, REJECTED }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private Long userId;
    @Column(nullable = false) private Long bookId;
    @Column(nullable = false) private double score;
    @Column(length = 500) private String reason;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20) private Status status = Status.PENDING;
    private Instant createdAt = Instant.now();
}
