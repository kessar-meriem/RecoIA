package dz.recoia.interaction;

import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "ratings", uniqueConstraints = @UniqueConstraint(columnNames = {"userId", "bookId"}))
@Getter @Setter @NoArgsConstructor
public class Rating {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private Long userId;
    @Column(nullable = false) private Long bookId;
    @Column(nullable = false) private int stars;   // 1..5, valide au niveau API
    private Instant updatedAt = Instant.now();
}
