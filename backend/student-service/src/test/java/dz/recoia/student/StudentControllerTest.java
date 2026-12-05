package dz.recoia.student;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(StudentController.class)
@Import(GlobalExceptionHandler.class)
class StudentControllerTest {
    @Autowired MockMvc mvc;
    @MockBean StudentProfileRepository repo;

    @Test void getMeReturns404WhenNoProfile() throws Exception {
        when(repo.findByUserId(5L)).thenReturn(Optional.empty());
        mvc.perform(get("/api/students/me").header("X-User-Id", 5)).andExpect(status().isNotFound());
    }

    @Test void putWithBlankNameReturns400() throws Exception {
        mvc.perform(put("/api/students/me").header("X-User-Id", 5).contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"\"}")).andExpect(status().isBadRequest());
    }

    @Test void putCreatesProfile() throws Exception {
        when(repo.findByUserId(5L)).thenReturn(Optional.empty());
        when(repo.save(any())).thenAnswer(i -> i.getArgument(0));
        mvc.perform(put("/api/students/me").header("X-User-Id", 5).contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"Meryem\",\"interests\":[\"Fantasy\",\"Science\"]}"))
           .andExpect(status().isOk())
           .andExpect(jsonPath("$.userId").value(5))
           .andExpect(jsonPath("$.interests.length()").value(2));
    }
}
