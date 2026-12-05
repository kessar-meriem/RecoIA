package dz.recoia.book;

import jakarta.persistence.*;
import java.util.HashSet;
import java.util.Set;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "books", indexes = {@Index(name = "idx_books_title", columnList = "title")})
@Getter @Setter @NoArgsConstructor
public class Book {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(unique = true)
    private Long externalId;           // identifiant Goodreads : cle de jointure avec ai-service
    @Column(nullable = false, length = 300)
    private String title;
    @Column(nullable = false, length = 500)
    private String authors;
    @Column(unique = true, length = 20)
    private String isbn;
    @Column(columnDefinition = "TEXT")
    private String description;
    @Column(length = 500)
    private String imageUrl;
    private Integer publicationYear;
    private Double averageRating;
    private Integer ratingsCount;
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "book_genres", joinColumns = @JoinColumn(name = "book_id"))
    @Column(name = "genre", length = 60)
    private Set<String> genres = new HashSet<>();
}
