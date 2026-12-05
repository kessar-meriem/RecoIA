package dz.recoia.book;

import dz.recoia.book.BookDtos.ImportResult;
import dz.recoia.book.BookDtos.Rejection;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.stream.Collectors;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/**
 * Colonnes obligatoires : title, authors, genres (separes par '|').
 * Colonnes optionnelles : isbn, external_id (id Goodreads), description, image_url, year.
 * Doublon = meme ISBN, ou meme (titre, auteurs) ; un doublon est rejete avec son motif.
 */
@Service
public class CsvImportService {
    static final Set<String> REQUIRED = Set.of("title", "authors", "genres");
    private final BookRepository repo;
    public CsvImportService(BookRepository repo) { this.repo = repo; }

    public ImportResult importCsv(InputStream in) {
        String text = decodeUtf8(in);
        CSVFormat fmt = CSVFormat.DEFAULT.builder().setHeader().setSkipHeaderRecord(true)
                .setIgnoreHeaderCase(true).setTrim(true).setIgnoreEmptyLines(true).build();
        List<Book> toSave = new ArrayList<>();
        List<Rejection> rejections = new ArrayList<>();
        Set<String> seenIsbn = new HashSet<>(), seenTitleAuthor = new HashSet<>();
        Set<Long> seenExternal = new HashSet<>();

        try (CSVParser parser = CSVParser.parse(text, fmt)) {
            Set<String> headers = parser.getHeaderMap().keySet().stream()
                    .map(h -> h.toLowerCase(Locale.ROOT)).collect(Collectors.toSet());
            Set<String> missing = new TreeSet<>(REQUIRED); missing.removeAll(headers);
            if (!missing.isEmpty())
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Colonnes manquantes : " + missing);

            for (CSVRecord r : parser) {
                long line = r.getRecordNumber() + 1; // +1 : ligne d'en-tete
                String title = opt(r, "title"), authors = opt(r, "authors"), genresRaw = opt(r, "genres");
                String isbn = opt(r, "isbn");
                if (title == null || authors == null || genresRaw == null) {
                    rejections.add(new Rejection(line, "title, authors et genres sont obligatoires")); continue;
                }
                if (title.length() > 300 || authors.length() > 500) {
                    rejections.add(new Rejection(line, "titre ou auteurs trop longs")); continue;
                }
                Integer year = null;
                String y = opt(r, "year");
                if (y != null) {
                    try { year = Integer.valueOf(y); }
                    catch (NumberFormatException e) { rejections.add(new Rejection(line, "year invalide : " + y)); continue; }
                }
                Long externalId = null;
                String ext = opt(r, "external_id");
                if (ext != null) {
                    try { externalId = Long.valueOf(ext); }
                    catch (NumberFormatException e) { rejections.add(new Rejection(line, "external_id invalide : " + ext)); continue; }
                    if (seenExternal.contains(externalId) || repo.existsByExternalId(externalId)) {
                        rejections.add(new Rejection(line, "doublon external_id " + ext)); continue;
                    }
                }
                String key = title.toLowerCase(Locale.ROOT) + "||" + authors.toLowerCase(Locale.ROOT);
                if (isbn != null && (seenIsbn.contains(isbn) || repo.existsByIsbn(isbn))) {
                    rejections.add(new Rejection(line, "doublon ISBN " + isbn)); continue;
                }
                if (seenTitleAuthor.contains(key) || repo.existsByTitleIgnoreCaseAndAuthorsIgnoreCase(title, authors)) {
                    rejections.add(new Rejection(line, "doublon titre + auteurs")); continue;
                }
                Set<String> genres = Arrays.stream(genresRaw.split("\\|")).map(String::trim)
                        .filter(s -> !s.isEmpty()).collect(Collectors.toCollection(LinkedHashSet::new));
                if (genres.isEmpty()) { rejections.add(new Rejection(line, "aucun genre valide")); continue; }

                Book b = new Book();
                b.setExternalId(externalId); b.setTitle(title); b.setAuthors(authors); b.setIsbn(isbn); b.setGenres(genres);
                b.setDescription(opt(r, "description")); b.setImageUrl(opt(r, "image_url")); b.setPublicationYear(year);
                toSave.add(b);
                if (isbn != null) seenIsbn.add(isbn);
                if (externalId != null) seenExternal.add(externalId);
                seenTitleAuthor.add(key);
            }
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "CSV illisible : " + e.getMessage());
        }
        repo.saveAll(toSave);
        return new ImportResult(toSave.size(), rejections.size(), rejections);
    }

    private static String opt(CSVRecord r, String name) {
        if (!r.isMapped(name) || !r.isSet(name)) return null;
        String v = r.get(name);
        return v == null || v.isBlank() ? null : v.trim();
    }

    private static String decodeUtf8(InputStream in) {
        try {
            byte[] bytes = in.readAllBytes();
            String s = StandardCharsets.UTF_8.newDecoder()
                    .onMalformedInput(CodingErrorAction.REPORT).onUnmappableCharacter(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(bytes)).toString();
            return s.startsWith("\uFEFF") ? s.substring(1) : s;
        } catch (CharacterCodingException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le fichier doit etre encode en UTF-8");
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Lecture du fichier impossible");
        }
    }
}
