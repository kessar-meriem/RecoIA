package dz.recoia.notification;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(NotificationController.class)
@Import(GlobalExceptionHandler.class)
@TestPropertySource(properties = "app.internal-token=secret-interne")
class NotificationControllerTest {
    @Autowired MockMvc mvc;
    @MockBean NotificationRepository repo;
    static final String BODY = "{\"userId\":1,\"type\":\"RECO\",\"message\":\"Nouvelles recommandations\"}";

    @Test void internalEndpointWithoutTokenIsForbidden() throws Exception {
        mvc.perform(post("/internal/notifications").contentType(MediaType.APPLICATION_JSON).content(BODY))
           .andExpect(status().isForbidden());
    }

    @Test void internalEndpointWithWrongTokenIsForbidden() throws Exception {
        mvc.perform(post("/internal/notifications").header("X-Internal-Token", "nope")
                .contentType(MediaType.APPLICATION_JSON).content(BODY)).andExpect(status().isForbidden());
    }
}
