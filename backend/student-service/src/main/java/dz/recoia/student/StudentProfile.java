package dz.recoia.student;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.HashSet;
import java.util.Set;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "student_profiles")
@Getter @Setter @NoArgsConstructor
public class StudentProfile {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true)
    private Long userId;               // simple id : pas de FK vers recoia_auth
    @Column(nullable = false, length = 120)
    private String fullName;
    private String university;
    private String fieldOfStudy;
    private String level;
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "student_interests", joinColumns = @JoinColumn(name = "profile_id"))
    @Column(name = "interest", length = 60)
    private Set<String> interests = new HashSet<>();
    @Column(name = "is_demo", nullable = false)
    private boolean demo = false;
    private Instant updatedAt = Instant.now();
}
