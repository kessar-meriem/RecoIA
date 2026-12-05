package dz.recoia.book;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;

import dz.recoia.book.BookDtos.ImportResult;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class CsvImportServiceTest {
    // le mock renvoie false pour existsBy... : aucun doublon en base
    final CsvImportService service = new CsvImportService(mock(BookRepository.class));

    ImportResult run(String csv) {
        return service.importCsv(new ByteArrayInputStream(csv.getBytes(StandardCharsets.UTF_8)));
    }

    @Test void importsValidRowsAndRejectsBadOnesWithReasons() {
        ImportResult r = run("title,authors,genres,isbn\n"
                + "Dune,Frank Herbert,SF|Adventure,111\n"      // ligne 2 : OK
                + ",Anonyme,SF,222\n"                           // ligne 3 : titre manquant
                + "Dune,Frank Herbert,SF,333\n");               // ligne 4 : doublon titre+auteurs dans le fichier
        assertThat(r.imported()).isEqualTo(1);
        assertThat(r.rejected()).isEqualTo(2);
        assertThat(r.rejections().get(0).line()).isEqualTo(3);
        assertThat(r.rejections().get(1).reason()).contains("doublon");
    }

    @Test void missingRequiredColumnReturns400() {
        assertThrows(ResponseStatusException.class, () -> run("title,authors\nDune,Herbert\n"));
    }

    @Test void invalidYearIsRejected() {
        ImportResult r = run("title,authors,genres,year\nA,B,SF,abcd\n");
        assertThat(r.rejected()).isEqualTo(1);
    }

    @Test void nonUtf8FileIsRefused() {
        byte[] latin1 = "title,authors,genres\nCaf\u00e9,X,SF\n".getBytes(StandardCharsets.ISO_8859_1);
        assertThrows(ResponseStatusException.class, () -> service.importCsv(new ByteArrayInputStream(latin1)));
    }
}
