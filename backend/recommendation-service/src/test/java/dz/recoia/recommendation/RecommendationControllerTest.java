package dz.recoia.recommendation;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(RecommendationController.class)
@Import(GlobalExceptionHandler.class)
class RecommendationControllerTest {
    @Autowired MockMvc mvc;
    @MockBean RecommendationRepository repo;
    @MockBean RecommendationService service;

    @Test void acceptUpdatesStatus() throws Exception {
        Recommendation r = new Recommendation(); r.setUserId(1L); r.setBookId(9L);
        when(repo.findByIdAndUserId(10L, 1L)).thenReturn(Optional.of(r));
        when(repo.save(any())).thenAnswer(i -> i.getArgument(0));
        mvc.perform(post("/api/recommendations/10/feedback").header("X-User-Id", 1)
                .contentType(MediaType.APPLICATION_JSON).content("{\"decision\":\"ACCEPTED\"}"))
           .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("ACCEPTED"));
    }

    @Test void otherUsersRecommendationIsNotFound() throws Exception {
        when(repo.findByIdAndUserId(10L, 2L)).thenReturn(Optional.empty());
        mvc.perform(post("/api/recommendations/10/feedback").header("X-User-Id", 2)
                .contentType(MediaType.APPLICATION_JSON).content("{\"decision\":\"REJECTED\"}"))
           .andExpect(status().isNotFound());
    }

    @Test void pendingIsNotAValidDecision() throws Exception {
        mvc.perform(post("/api/recommendations/10/feedback").header("X-User-Id", 1)
                .contentType(MediaType.APPLICATION_JSON).content("{\"decision\":\"PENDING\"}"))
           .andExpect(status().isBadRequest());
    }
}
