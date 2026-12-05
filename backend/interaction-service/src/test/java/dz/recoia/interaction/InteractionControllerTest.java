package dz.recoia.interaction;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(InteractionController.class)
@Import(GlobalExceptionHandler.class)
class InteractionControllerTest {
    @Autowired MockMvc mvc;
    @MockBean RatingRepository ratings;
    @MockBean FavoriteRepository favorites;
    @MockBean ConsultationRepository consultations;

    @Test void starsAboveFiveReturns400() throws Exception {
        mvc.perform(put("/api/interactions/ratings").header("X-User-Id", 1).contentType(MediaType.APPLICATION_JSON)
                .content("{\"bookId\":3,\"stars\":6}")).andExpect(status().isBadRequest());
    }

    @Test void starsBelowOneReturns400() throws Exception {
        mvc.perform(put("/api/interactions/ratings").header("X-User-Id", 1).contentType(MediaType.APPLICATION_JSON)
                .content("{\"bookId\":3,\"stars\":0}")).andExpect(status().isBadRequest());
    }
}
