package dz.recoia.book;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest({BookInternalController.class, BookController.class})
@Import(GlobalExceptionHandler.class)
@TestPropertySource(properties = "app.internal-token=secret-interne")
class BookInternalControllerTest {
    @Autowired MockMvc mvc;
    @MockBean BookRepository repo;
    @MockBean BookService service;
    @MockBean CsvImportService csv;

    @Test void lookupWithoutTokenIsForbidden() throws Exception {
        mvc.perform(post("/internal/books/lookup").contentType(MediaType.APPLICATION_JSON).content("{\"ids\":[1]}"))
           .andExpect(status().isForbidden());
    }

    @Test void lookupMapsInternalIdsToExternalIds() throws Exception {
        Book b = new Book(); b.setId(7L); b.setExternalId(2767052L); b.setTitle("The Hunger Games");
        when(repo.findAllById(List.of(7L))).thenReturn(List.of(b));
        mvc.perform(post("/internal/books/lookup").header("X-Internal-Token", "secret-interne")
                .contentType(MediaType.APPLICATION_JSON).content("{\"ids\":[7]}"))
           .andExpect(status().isOk())
           .andExpect(jsonPath("$[0].externalId").value(2767052))
           .andExpect(jsonPath("$[0].title").value("The Hunger Games"));
    }

    @Test void batchRejectsNonNumericIds() throws Exception {
        mvc.perform(get("/api/books/batch").param("ids", "1,abc")).andExpect(status().isBadRequest());
    }

    @Test void batchReturnsRequestedBooks() throws Exception {
        Book b = new Book(); b.setId(3L); b.setTitle("Dune");
        when(repo.findAllById(List.of(3L, 4L))).thenReturn(List.of(b));
        mvc.perform(get("/api/books/batch").param("ids", "3,4,3")).andExpect(status().isOk())
           .andExpect(jsonPath("$.length()").value(1));
    }
}
