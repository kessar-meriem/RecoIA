package dz.recoia.auth;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import dz.recoia.auth.AuthDtos.AuthResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(AuthController.class)
@Import({SecurityConfig.class, GlobalExceptionHandler.class})
class AuthControllerTest {
    @Autowired MockMvc mvc;
    @MockBean AuthService service;

    @Test void registerWithInvalidEmailReturns400() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"pas-un-email\",\"password\":\"motdepasse1\"}"))
           .andExpect(status().isBadRequest())
           .andExpect(jsonPath("$.details.email").exists());
    }

    @Test void registerWithShortPasswordReturns400() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"a@b.dz\",\"password\":\"123\"}"))
           .andExpect(status().isBadRequest());
    }

    @Test void validRegisterReturns201WithToken() throws Exception {
        when(service.register(any())).thenReturn(new AuthResponse("tok", "STUDENT", 1L));
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"a@b.dz\",\"password\":\"motdepasse1\"}"))
           .andExpect(status().isCreated())
           .andExpect(jsonPath("$.token").value("tok"))
           .andExpect(jsonPath("$.role").value("STUDENT"));
    }
}
