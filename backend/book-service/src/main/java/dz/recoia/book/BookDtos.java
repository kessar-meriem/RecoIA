package dz.recoia.book;

import jakarta.validation.constraints.*;
import java.util.List;
import java.util.Set;

public final class BookDtos {
    private BookDtos() {}
    public record BookRequest(@NotBlank @Size(max = 300) String title,
                              @NotBlank @Size(max = 500) String authors,
                              @NotEmpty @Size(max = 10) Set<@NotBlank @Size(max = 60) String> genres,
                              @Size(max = 20) String isbn,
                              @Size(max = 10000) String description,
                              @Size(max = 500) String imageUrl,
                              @Min(0) @Max(2100) Integer publicationYear) {}
    public record Rejection(long line, String reason) {}
    public record ImportResult(int imported, int rejected, List<Rejection> rejections) {}
}
