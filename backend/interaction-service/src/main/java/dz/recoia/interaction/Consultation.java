package dz.recoia.interaction;

import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "consultations", indexes = @Index(name = "idx_consult_user", columnList = "userId"))
@Getter @Setter @NoArgsConstructor
public class Consultation {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private Long userId;
    @Column(nullable = false) private Long bookId;
    private Instant viewedAt = Instant.now();
}
